from collections import Counter
from datetime import date
from typing import Literal

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select

from app.api.dependencies import CurrentUser, Db
from app.ml.interviews import evaluate_answer
from app.models.entities import (
    ApplicationActivity,
    CareerRole,
    InterviewAnswer,
    InterviewQuestion,
    InterviewResult,
    Job,
    JobApplication,
    JobMatch,
    MockInterview,
    Notification,
    Project,
    Resume,
    ResumeDraft,
    SavedJob,
    utcnow,
)
from app.repositories.records import exists, get_profile, owned, serialize
from app.services.pdf_reports import render_pdf

interviews = APIRouter(prefix="/interviews", tags=["interviews"])
applications = APIRouter(prefix="/applications", tags=["applications"])
builder = APIRouter(prefix="/resumes", tags=["resume builder"])
projects = APIRouter(prefix="/profile/projects", tags=["projects"])

Difficulty = Literal["Beginner", "Intermediate", "Advanced"]
Status = Literal["Saved", "Applied", "Assessment", "Interview", "Selected", "Rejected"]
STATUSES = ("Saved", "Applied", "Assessment", "Interview", "Selected", "Rejected")


class InterviewInput(BaseModel):
    role_id: int
    difficulty: Difficulty


class AnswerInput(BaseModel):
    answer: str = Field(min_length=1, max_length=6000)
    model_config = ConfigDict(str_strip_whitespace=True)


class ApplicationInput(BaseModel):
    company: str = Field(min_length=1, max_length=110)
    title: str = Field(min_length=1, max_length=140)
    status: Status = "Saved"
    job_id: int | None = None
    description: str = Field("", max_length=12000)
    notes: str = Field("", max_length=12000)
    application_date: date | None = None
    interview_date: date | None = None
    model_config = ConfigDict(str_strip_whitespace=True)


class StatusInput(BaseModel):
    status: Status


class ProjectInput(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    description: str = Field("", max_length=4000)
    completed: bool = False
    model_config = ConfigDict(str_strip_whitespace=True)


class DraftContent(BaseModel):
    name: str = Field("", max_length=120)
    contact: str = Field("", max_length=350)
    summary: str = Field("", max_length=2000)
    skills: str = Field("", max_length=3000)
    experience: str = Field("", max_length=6000)
    education: str = Field("", max_length=4000)
    projects: str = Field("", max_length=6000)
    certifications: str = Field("", max_length=3000)
    model_config = ConfigDict(str_strip_whitespace=True)


class DraftInput(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    template: Literal["classic", "modern"] = "classic"
    content: DraftContent
    model_config = ConfigDict(str_strip_whitespace=True)


def interview_view(db, row, full=False):
    role = db.get(CareerRole, row.role_id)
    result = db.scalar(select(InterviewResult).where(InterviewResult.interview_id == row.id))
    data = {**serialize(row, "id", "role_id", "difficulty", "created_at", "finished_at"), "role": role.name,
            "overall": result.overall if result else None}
    if full:
        answers = db.scalars(select(InterviewAnswer).where(InterviewAnswer.interview_id == row.id).order_by(InterviewAnswer.position))
        data["questions"] = [
            {**serialize(item, "id", "position", "answer", "feedback"), "prompt": item.question["prompt"],
             "category": item.question["category"], "example": item.question["exemplar"] if item.answer else None}
            for item in answers
        ]
        data["report"] = result.report if result else None
    return data


@interviews.get("")
def interview_history(db: Db, user: CurrentUser):
    sessions = db.scalars(select(MockInterview).where(MockInterview.user_id == user.id).order_by(MockInterview.id.desc()).limit(50))
    return [interview_view(db, row) for row in sessions]


@interviews.post("", status_code=201)
def start_interview(payload: InterviewInput, db: Db, user: CurrentUser):
    role = exists(db, CareerRole, payload.role_id)
    questions = list(db.scalars(select(InterviewQuestion).where(
        InterviewQuestion.role_id == role.id, InterviewQuestion.difficulty == payload.difficulty).order_by(InterviewQuestion.id).limit(8)))
    if not questions:
        raise HTTPException(422, "This role has no questions at the selected difficulty.")
    row = MockInterview(user_id=user.id, role_id=role.id, difficulty=payload.difficulty)
    db.add(row)
    db.flush()
    for position, question in enumerate(questions, 1):
        db.add(InterviewAnswer(interview_id=row.id, question_id=question.id, position=position,
                               question=serialize(question, "prompt", "category", "concepts", "exemplar")))
    db.commit()
    return interview_view(db, row, full=True)


@interviews.get("/{interview_id}")
def get_interview(interview_id: int, db: Db, user: CurrentUser):
    return interview_view(db, owned(db, MockInterview, interview_id, user.id), full=True)


@interviews.put("/{interview_id}/answers/{answer_id}")
def submit_answer(interview_id: int, answer_id: int, payload: AnswerInput, db: Db, user: CurrentUser):
    interview = owned(db, MockInterview, interview_id, user.id, lock=True)
    answers = list(db.scalars(select(InterviewAnswer).where(InterviewAnswer.interview_id == interview.id)))
    current = next((item for item in answers if item.id == answer_id), None)
    if current is None:
        raise HTTPException(404, "This interview question could not be found.")
    if current.answer is not None or interview.finished_at:
        raise HTTPException(409, "This answer has already been submitted.")
    current.answer = payload.answer
    question = current.question
    current.feedback = evaluate_answer(payload.answer, question["concepts"], question["exemplar"], question["category"])
    if all(item.answer is not None for item in answers):
        interview.finished_at = utcnow()
        overall = round(sum(item.feedback["overall"] for item in answers) / len(answers), 1)
        categories = {}
        for category in {item.question["category"] for item in answers}:
            scores = [item.feedback["overall"] for item in answers if item.question["category"] == category]
            categories[category] = round(sum(scores) / len(scores), 1)
        db.add(InterviewResult(interview_id=interview.id, overall=overall, report={
            "overall": overall, "categories": categories, "questions_answered": len(answers),
            "assessment": "These scores summarize automated rubric indicators. They are heuristic estimates.",
        }))
        db.add(Notification(user_id=user.id, message="Your mock interview report is ready.", path="/interviews"))
    db.commit()
    return interview_view(db, interview, full=True)


APP_FIELDS = ("id", "job_id", "company", "title", "description", "status", "notes", "application_date", "interview_date", "created_at", "updated_at")


def application_view(db, row, full=False):
    data = serialize(row, *APP_FIELDS)
    if full:
        history = db.scalars(select(ApplicationActivity).where(
            ApplicationActivity.application_id == row.id).order_by(ApplicationActivity.id.desc()))
        data["history"] = [serialize(item, "id", "status", "action", "created_at") for item in history]
    return data


@applications.get("")
def list_applications(db: Db, user: CurrentUser):
    rows = list(db.scalars(select(JobApplication).where(JobApplication.user_id == user.id).order_by(JobApplication.updated_at.desc(), JobApplication.id.desc())))
    counts = Counter(row.status for row in rows)
    saved = db.scalars(select(Job).join(SavedJob, SavedJob.job_id == Job.id).where(SavedJob.user_id == user.id).order_by(Job.title))
    return {"items": [application_view(db, row) for row in rows], "stats": {status: counts[status] for status in STATUSES},
            "saved": [serialize(job, "id", "title", "company", "description") for job in saved]}


def trace_application(db, row, action):
    db.add(ApplicationActivity(application_id=row.id, status=row.status, action=action))
    db.commit()
    return application_view(db, row, full=True)


@applications.post("", status_code=201)
def create_application(payload: ApplicationInput, db: Db, user: CurrentUser):
    if payload.job_id is not None:
        exists(db, Job, payload.job_id)
    row = JobApplication(user_id=user.id, **payload.model_dump())
    db.add(row)
    db.flush()
    return trace_application(db, row, "Created")


@applications.get("/{application_id}")
def get_application(application_id: int, db: Db, user: CurrentUser):
    return application_view(db, owned(db, JobApplication, application_id, user.id), full=True)


@applications.put("/{application_id}")
def edit_application(application_id: int, payload: ApplicationInput, db: Db, user: CurrentUser):
    row = owned(db, JobApplication, application_id, user.id, lock=True)
    if payload.job_id is not None:
        exists(db, Job, payload.job_id)
    for name, value in payload.model_dump().items():
        setattr(row, name, value)
    return trace_application(db, row, "Edited")


@applications.patch("/{application_id}/status")
def update_status(application_id: int, payload: StatusInput, db: Db, user: CurrentUser):
    row = owned(db, JobApplication, application_id, user.id, lock=True)
    if row.status == payload.status:
        return application_view(db, row, full=True)
    row.status = payload.status
    return trace_application(db, row, "Status changed")


@applications.delete("/{application_id}", status_code=204)
def delete_application(application_id: int, db: Db, user: CurrentUser):
    db.delete(owned(db, JobApplication, application_id, user.id))
    db.commit()


DRAFT_FIELDS = ("id", "title", "template", "content", "updated_at")


@builder.get("/builder/drafts")
def drafts(db: Db, user: CurrentUser):
    return [serialize(row, *DRAFT_FIELDS) for row in db.scalars(select(ResumeDraft).where(
        ResumeDraft.user_id == user.id).order_by(ResumeDraft.updated_at.desc()))]


@builder.get("/builder/suggestions")
def suggestions(db: Db, user: CurrentUser, match_id: int | None = None, resume_id: int | None = None):
    match = owned(db, JobMatch, match_id, user.id) if match_id is not None else None
    resume = owned(db, Resume, resume_id, user.id) if resume_id is not None else db.get(Resume, match.resume_id) if match and match.resume_id else db.scalar(
        select(Resume).where(Resume.user_id == user.id).order_by(Resume.id.desc()).limit(1))
    profile = get_profile(db, user.id)
    analysis = resume.analysis if resume else {}
    sections = analysis.get("sections", {})
    data = {key: "\n".join(sections.get(key, []))[:(6000 if key in {"projects", "experience"} else 3000)]
            for key in ("summary", "skills", "experience", "education", "projects", "certifications")}
    data["summary"] = data["summary"][:2000]
    data.update(name=analysis.get("name") or profile.name, contact=" · ".join(part for part in (analysis.get("email") or user.email, analysis.get("phone")) if part))
    if not data["education"]:
        data["education"] = profile.education
    if not data["experience"]:
        data["experience"] = profile.experience
    return {"draft": data, "suggestions": analysis.get("suggestions", []), "weak_bullets": analysis.get("weak_bullets", []),
            "project_guidance": "For each real project, explain the problem, what you built, how you checked it and what you learned.",
            "missing_keywords": match.result.get("missing_required", []) + match.result.get("missing_optional", []) if match else [],
            "resume": resume.filename if resume else None}


@builder.post("/builder/drafts", status_code=201)
def create_draft(payload: DraftInput, db: Db, user: CurrentUser):
    row = ResumeDraft(user_id=user.id, **payload.model_dump())
    db.add(row)
    db.commit()
    return serialize(row, *DRAFT_FIELDS)


@builder.put("/builder/drafts/{draft_id}")
def edit_draft(draft_id: int, payload: DraftInput, db: Db, user: CurrentUser):
    row = owned(db, ResumeDraft, draft_id, user.id)
    for key, value in payload.model_dump().items():
        setattr(row, key, value)
    db.commit()
    return serialize(row, *DRAFT_FIELDS)


@builder.delete("/builder/drafts/{draft_id}", status_code=204)
def delete_draft(draft_id: int, db: Db, user: CurrentUser):
    db.delete(owned(db, ResumeDraft, draft_id, user.id))
    db.commit()


@builder.get("/builder/drafts/{draft_id}/pdf")
def export_draft(draft_id: int, db: Db, user: CurrentUser):
    row = owned(db, ResumeDraft, draft_id, user.id)
    sections = [("", row.content.get("contact", ""))]
    sections.extend((heading.title(), row.content.get(heading, "")) for heading in ("summary", "skills", "experience", "education", "projects", "certifications"))
    title = row.content.get("name") or row.title
    return Response(render_pdf(title, sections, row.template), media_type="application/pdf",
                    headers={"Content-Disposition": 'attachment; filename="resume.pdf"'})


PROJECT_FIELDS = ("id", "name", "description", "completed", "updated_at")


@projects.get("")
def list_projects(db: Db, user: CurrentUser):
    return [serialize(row, *PROJECT_FIELDS) for row in db.scalars(select(Project).where(Project.user_id == user.id).order_by(Project.id.desc()))]


@projects.post("", status_code=201)
def create_project(payload: ProjectInput, db: Db, user: CurrentUser):
    row = Project(user_id=user.id, **payload.model_dump())
    db.add(row)
    db.commit()
    return serialize(row, *PROJECT_FIELDS)


@projects.put("/{project_id}")
def update_project(project_id: int, payload: ProjectInput, db: Db, user: CurrentUser):
    row = owned(db, Project, project_id, user.id)
    for key, value in payload.model_dump().items():
        setattr(row, key, value)
    db.commit()
    return serialize(row, *PROJECT_FIELDS)


@projects.delete("/{project_id}", status_code=204)
def delete_project(project_id: int, db: Db, user: CurrentUser):
    db.delete(owned(db, Project, project_id, user.id))
    db.commit()
