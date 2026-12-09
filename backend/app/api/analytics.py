from collections import Counter
from datetime import timedelta

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from app.api.dependencies import CurrentUser, Db
from app.api.development import STATUSES
from app.api.intelligence import list_careers, list_jobs
from app.ml.scoring import combine
from app.ml.skills import Taxonomy
from app.models.entities import (
    CareerRole,
    InterviewResult,
    Job,
    JobApplication,
    LearningRoadmap,
    MockInterview,
    Notification,
    Project,
    ReadinessHistory,
    ReportedContent,
    RoadmapTask,
    Skill,
    utcnow,
)
from app.repositories.records import exists, get_profile, owned, serialize
from app.services.intelligence import evidence_for, gap_analysis

analytics = APIRouter(prefix="/analytics", tags=["analytics"])
dashboard = APIRouter(prefix="/dashboard", tags=["dashboard"])
notifications = APIRouter(prefix="/notifications", tags=["notifications"])
WEIGHTS = {"skills": 35, "learning": 25, "interviews": 20, "resume": 10, "projects": 10}


def assessment(db, user_id):
    profile = get_profile(db, user_id)
    role = db.get(CareerRole, profile.target_role_id) if profile.target_role_id else None
    taxonomy = Taxonomy.load(db)
    evidence = evidence_for(db, user_id, taxonomy)
    gap = gap_analysis(db, role, taxonomy, evidence) if role else None
    project_states = list(db.scalars(select(Project.completed).where(Project.user_id == user_id)))
    tasks = list(db.scalars(select(RoadmapTask.completed).join(LearningRoadmap).where(
        LearningRoadmap.user_id == user_id, LearningRoadmap.role_id == profile.target_role_id)))
    interview_scores = list(db.scalars(select(InterviewResult.overall).join(MockInterview).where(
        MockInterview.user_id == user_id, MockInterview.role_id == profile.target_role_id)))
    required_assessed = gap and any(item["required"] and item["proficiency"] for item in gap["skills"])
    components = {
        "skills": gap["coverage"] if required_assessed else None,
        "learning": round(sum(tasks) * 100 / len(tasks), 1) if tasks else None,
        "interviews": round(sum(interview_scores) / len(interview_scores), 1) if interview_scores else None,
        "resume": evidence.resume.completeness if evidence.resume else None,
        "projects": round(sum(project_states) * 100 / len(project_states), 1) if project_states else None,
    }
    overall, weights = combine(components, WEIGHTS)
    if role is None:
        overall, weights = None, {}
    steps = [
        {"label": "Edit profile and choose a target role", "path": "/profile", "done": role is not None},
        {"label": "Upload and review your resume", "path": "/resumes", "done": evidence.resume is not None},
        {"label": "Assess your target role skills", "path": "/gaps", "done": bool(required_assessed)},
        {"label": "Build a weekly learning roadmap", "path": "/roadmap", "done": bool(tasks) or bool(gap and gap["coverage"] == 100)},
        {"label": "Complete a mock interview", "path": "/interviews", "done": bool(interview_scores)},
        {"label": "Track your first application", "path": "/applications", "done": bool(db.scalar(
            select(JobApplication.id).where(JobApplication.user_id == user_id).limit(1)))},
    ]
    return {
        "overall": overall, "components": components, "weights": weights, "configured_weights": WEIGHTS,
        "role": role.name if role else None, "role_id": role.id if role else None,
        "strengths": [item["name"] for item in gap["skills"] if item["status"] == "Matched"] if gap else [],
        "priorities": [item for item in gap["skills"] if item["status"] in {"Missing", "Needs improvement"}][:5] if gap else [],
        "steps": steps, "next_action": next((step for step in steps if not step["done"]), None),
    }, evidence, taxonomy


@analytics.get("")
def analytics_view(db: Db, user: CurrentUser):
    result, _, _ = assessment(db, user.id)
    day = utcnow().date()
    if result["overall"] is not None:
        insert = pg_insert if db.bind.dialect.name == "postgresql" else sqlite_insert
        statement = insert(ReadinessHistory).values(user_id=user.id, day=day, overall=result["overall"], components=result["components"])
        db.execute(statement.on_conflict_do_update(index_elements=[ReadinessHistory.user_id, ReadinessHistory.day],
                                                  set_={"overall": statement.excluded.overall, "components": statement.excluded.components,
                                                        "updated_at": utcnow()}))
        db.commit()
    history = db.scalars(select(ReadinessHistory).where(
        ReadinessHistory.user_id == user.id, ReadinessHistory.day >= day - timedelta(days=89)).order_by(ReadinessHistory.day))
    return {**result, "history": [serialize(item, "day", "overall", "components") for item in history]}


@dashboard.get("")
def overview(db: Db, user: CurrentUser):
    readiness = analytics_view(db, user)
    _, evidence, taxonomy = assessment(db, user.id)
    roles = list_careers(db, user, "")
    jobs = list_jobs(db, user, "", "", "", None, False, "match", 1, 3)["items"] if evidence.text else []
    notifications_rows = list(db.scalars(select(Notification).where(Notification.user_id == user.id).order_by(Notification.id.desc()).limit(6)))
    statuses = Counter(db.scalars(select(JobApplication.status).where(JobApplication.user_id == user.id)))
    return {"readiness": readiness,
            "resume": serialize(evidence.resume, "id", "filename", "completeness") if evidence.resume else None,
            "skills": sorted(taxonomy.name(skill) for skill in evidence.known),
            "careers": [role for role in roles if role["recommendation"] is not None][:3],
            "jobs": jobs,
            "applications": {status: statuses[status] for status in STATUSES},
            "activity": [serialize(row, "id", "message", "path", "created_at", "read") for row in notifications_rows]}


@notifications.get("")
def list_notifications(db: Db, user: CurrentUser):
    rows = db.scalars(select(Notification).where(Notification.user_id == user.id).order_by(Notification.id.desc()).limit(50))
    return [serialize(item, "id", "message", "path", "created_at", "read") for item in rows]


@notifications.patch("/read-all", status_code=204)
def mark_all_read(db: Db, user: CurrentUser):
    db.execute(update(Notification).where(Notification.user_id == user.id, Notification.read.is_(False)).values(read=True))
    db.commit()


@notifications.patch("/{notification_id}/read", status_code=204)
def mark_read(notification_id: int, db: Db, user: CurrentUser):
    item = owned(db, Notification, notification_id, user.id)
    item.read = True
    db.commit()


class ContentReport(BaseModel):
    kind: str = Field(pattern="^(job|resource|skill|question)$")
    target_id: int
    reason: str = Field(min_length=5, max_length=2000)


@notifications.post("/reports", status_code=201)
def report_content(payload: ContentReport, db: Db, user: CurrentUser):
    from app.models.entities import InterviewAnswer, InterviewQuestion, LearningResource

    models = {"job": Job, "resource": LearningResource, "skill": Skill, "question": InterviewQuestion}
    exists(db, models[payload.kind], payload.target_id)
    if payload.kind == "question":
        allowed = db.scalar(select(func.count()).select_from(InterviewAnswer).join(MockInterview).where(
            MockInterview.user_id == user.id, InterviewAnswer.question_id == payload.target_id))
        if not allowed:
            raise HTTPException(404, "This interview question could not be found.")
    report = ReportedContent(user_id=user.id, **payload.model_dump())
    db.add(report)
    db.commit()
    return {"id": report.id, "status": report.status}
