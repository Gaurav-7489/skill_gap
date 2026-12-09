import re
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, or_, select

from app.api.dependencies import CurrentUser, Db
from app.ml.scoring import coverage, score_match, tfidf_similarity
from app.ml.skills import Taxonomy
from app.models.entities import (
    CareerRole,
    CareerRoleSkill,
    Job,
    JobMatch,
    JobSkill,
    LearningResource,
    SavedJob,
    Skill,
    SkillGapReport,
    SkillQuizQuestion,
    User,
    UserSkill,
)
from app.repositories.records import exists, owned, serialize
from app.schemas.intelligence import (
    CareerView,
    GapReportView,
    GapView,
    JobPage,
    JobView,
    MatchHistoryView,
    MatchView,
    SkillView,
)
from app.services.intelligence import (
    evidence_for,
    gap_analysis,
    job_score,
    requirements_by,
    split_requirements,
)
from app.services.pdf_reports import render_pdf

careers = APIRouter(prefix="/careers", tags=["careers"])
jobs = APIRouter(prefix="/jobs", tags=["jobs"])
skills = APIRouter(prefix="/skills", tags=["skills"])
resources = APIRouter(prefix="/resources", tags=["resources"])


class Assessment(BaseModel):
    proficiency: int = Field(ge=0, le=5)


class MatchInput(BaseModel):
    resume_id: int | None = None


class CustomMatch(MatchInput):
    title: str = Field(min_length=2, max_length=140)
    description: str = Field(min_length=20, max_length=12000)


def page(query, db, model, page_number, limit, ordering):
    total = db.scalar(select(func.count()).select_from(query.order_by(None).subquery()))
    data = db.scalars(query.order_by(ordering, model.id).offset((page_number - 1) * limit).limit(limit)).all()
    return total, data


@skills.get("", response_model=list[SkillView])
def skill_list(db: Db, _user: CurrentUser, search: str = Query("", max_length=100)):
    query = select(Skill)
    if search:
        query = query.where(Skill.name.contains(search, autoescape=True) | func.lower(Skill.name).contains(search.casefold(), autoescape=True))
    return [serialize(item, "id", "name", "category", "difficulty") for item in db.scalars(query.order_by(Skill.name))]


@skills.get("/mine")
def my_skills(db: Db, user: CurrentUser):
    rows = db.execute(select(UserSkill, Skill).join(Skill, UserSkill.skill_id == Skill.id).where(
        UserSkill.user_id == user.id).order_by(Skill.name))
    return [{"id": skill.id, "name": skill.name, "category": skill.category, "proficiency": row.proficiency} for row, skill in rows]


@skills.put("/mine/{skill_id}")
def assess(skill_id: int, payload: Assessment, db: Db, user: CurrentUser):
    exists(db, Skill, skill_id)
    db.scalar(select(User.id).where(User.id == user.id).with_for_update())
    row = db.scalar(select(UserSkill).where(UserSkill.user_id == user.id, UserSkill.skill_id == skill_id))
    if row is None:
        row = UserSkill(user_id=user.id, skill_id=skill_id)
        db.add(row)
    row.proficiency = payload.proficiency
    db.commit()
    return {"id": skill_id, "proficiency": row.proficiency}


@skills.delete("/mine/{skill_id}", status_code=204)
def delete_assessment(skill_id: int, db: Db, user: CurrentUser):
    db.execute(delete(UserSkill).where(UserSkill.user_id == user.id, UserSkill.skill_id == skill_id))
    db.commit()


@resources.get("")
def resource_list(db: Db, _user: CurrentUser, skill_id: int | None = None):
    query = select(LearningResource)
    if skill_id is not None:
        query = query.where(LearningResource.skill_id == skill_id)
    return [serialize(row, "id", "skill_id", "title", "url") for row in db.scalars(query.order_by(LearningResource.title))]


def career_data(db, role, requirements, taxonomy):
    required, optional = split_requirements(requirements)
    return {**serialize(role, "id", "name", "category", "description"),
            "required": sorted(taxonomy.name(i) for i in required), "optional": sorted(taxonomy.name(i) for i in optional)}


@careers.get("", response_model=list[CareerView])
def list_careers(db: Db, user: CurrentUser, search: str = Query("", max_length=100)):
    taxonomy = Taxonomy.load(db)
    evidence = evidence_for(db, user.id, taxonomy)
    query = select(CareerRole)
    if search:
        query = query.where(func.lower(CareerRole.name).contains(search.casefold(), autoescape=True))
    roles = list(db.scalars(query.order_by(CareerRole.name)))
    requirements = requirements_by(db, CareerRoleSkill, CareerRoleSkill.role_id, [role.id for role in roles])
    result = []
    for role in roles:
        data = career_data(db, role, requirements[role.id], taxonomy)
        required, optional = split_requirements(requirements[role.id])
        match = coverage(evidence.known, required)
        data["coverage"] = round(match, 1) if evidence.known and match is not None else None
        data["recommendation"] = round(.8 * (match or 0) + .1 * (coverage(evidence.known, optional) or 0)
                                       + 10 * tfidf_similarity(evidence.text, role.description), 1) if evidence.known else None
        result.append(data)
    return sorted(result, key=lambda item: (-(item["recommendation"] or 0), item["name"]))


@careers.get("/{role_id}/gaps", response_model=GapView)
def get_gaps(role_id: int, db: Db, user: CurrentUser):
    role = exists(db, CareerRole, role_id)
    taxonomy = Taxonomy.load(db)
    return gap_analysis(db, role, taxonomy, evidence_for(db, user.id, taxonomy))


@careers.post("/{role_id}/gaps/reports", status_code=201, response_model=GapReportView)
def create_report(role_id: int, db: Db, user: CurrentUser):
    result = get_gaps(role_id, db, user)
    report = SkillGapReport(user_id=user.id, role_id=role_id, result=result)
    db.add(report)
    db.commit()
    return {"id": report.id, **result}


@careers.get("/gaps/reports/{report_id}/pdf")
def gap_pdf(report_id: int, db: Db, user: CurrentUser):
    report = owned(db, SkillGapReport, report_id, user.id)
    result = report.result
    sections = [("Assessment scale", "Proficiency is self-assessed on a 1–5 scale. An unassessed skill is listed without a level.")]
    sections.extend((item["name"], f'{item["status"]}. Current: {item["proficiency"] or "unassessed"}. Target: {item["target"]}/5.')
                    for item in result["skills"])
    return Response(render_pdf(result["role"] + " skill gap report", sections), media_type="application/pdf",
                    headers={"Content-Disposition": 'attachment; filename="skill-gap-report.pdf"'})


def job_data(job, requirements, taxonomy, saved=False):
    required, optional = split_requirements(requirements)
    return {**serialize(job, "id", "role_id", "title", "company", "location", "level", "description", "sample"),
            "required": sorted(taxonomy.name(i) for i in required), "optional": sorted(taxonomy.name(i) for i in optional), "saved": saved}


@jobs.get("", response_model=JobPage, response_model_exclude_unset=True)
def list_jobs(db: Db, user: CurrentUser, search: str = Query("", max_length=100), level: str = Query("", max_length=30),
              location: str = Query("", max_length=110), role_id: int | None = None, saved_only: bool = False,
              sort: Literal["title", "newest", "match"] = "title", page_number: int = Query(1, alias="page", ge=1),
              limit: int = Query(12, ge=1, le=50)):
    taxonomy = Taxonomy.load(db)
    saved = set(db.scalars(select(SavedJob.job_id).where(SavedJob.user_id == user.id)))
    query = select(Job)
    if search:
        query = query.where(or_(*(func.lower(column).contains(search.casefold(), autoescape=True)
                                  for column in (Job.title, Job.company, Job.description))))
    if level:
        query = query.where(Job.level == level)
    if location:
        query = query.where(func.lower(Job.location).contains(location.casefold(), autoescape=True))
    if role_id is not None:
        query = query.where(Job.role_id == role_id)
    if saved_only:
        query = query.where(Job.id.in_(saved))
    if sort == "match":
        evidence = evidence_for(db, user.id, taxonomy)
        job_rows = list(db.scalars(query.order_by(Job.title, Job.id)))
        associations = requirements_by(db, JobSkill, JobSkill.job_id, [job.id for job in job_rows])
        result = []
        for job in job_rows:
            data = job_data(job, associations[job.id], taxonomy, job.id in saved)
            data["match"] = score_match(evidence.known, *split_requirements(associations[job.id]), evidence.text,
                                        job.description, taxonomy.name)["overall"] if evidence.text else None
            result.append(data)
        result.sort(key=lambda item: -(item["match"] or 0))
        return {"total": len(result), "page": page_number, "limit": limit, "items": result[(page_number - 1) * limit:page_number * limit]}
    total, job_rows = page(query, db, Job, page_number, limit, Job.created_at.desc() if sort == "newest" else Job.title)
    associations = requirements_by(db, JobSkill, JobSkill.job_id, [job.id for job in job_rows])
    return {"total": total, "page": page_number, "limit": limit,
            "items": [job_data(job, associations[job.id], taxonomy, job.id in saved) for job in job_rows]}


@jobs.get("/matches", response_model=list[MatchHistoryView])
def match_history(db: Db, user: CurrentUser):
    return [{"id": row.id, "title": row.title, "job_id": row.job_id, "created_at": row.created_at, **row.result}
            for row in db.scalars(select(JobMatch).where(JobMatch.user_id == user.id).order_by(JobMatch.id.desc()).limit(30))]


def persist_match(db, user_id, evidence, title, description, result, job_id=None):
    if not evidence.text.strip():
        raise HTTPException(422, "Upload a resume or add profile skills before running a match.")
    row = JobMatch(user_id=user_id, job_id=job_id, resume_id=evidence.resume.id if evidence.resume else None, title=title,
                   description=description, overall=result["overall"], result=result)
    db.add(row)
    db.commit()
    return {"id": row.id, "title": title, "job_id": job_id, **result}


@jobs.post("/custom-match", status_code=201, response_model=MatchView)
def custom_match(payload: CustomMatch, db: Db, user: CurrentUser):
    taxonomy = Taxonomy.load(db)
    evidence = evidence_for(db, user.id, taxonomy, payload.resume_id)
    optional = set()
    required = set()
    optional_section = False
    for line in payload.description.splitlines():
        for part in re.split(r"(?i)(?=\b(?:nice to have|preferred(?: qualifications)?|optional(?: skills)?|required(?: skills| qualifications)?|requirements)\s*:)", line):
            if not part.strip():
                continue
            if re.match(r"(?i)^\s*(nice to have|preferred|optional)\b", part):
                optional_section = True
            elif re.match(r"(?i)^\s*(required|requirements)\b", part):
                optional_section = False
            (optional if optional_section else required).update(taxonomy.find(part))
    if not required and not optional:
        raise HTTPException(422, "Include at least one skill recognized in the catalogue.")
    result = score_match(evidence.known, required, optional - required, evidence.text, payload.description, taxonomy.name)
    return persist_match(db, user.id, evidence, payload.title, payload.description, result)


@jobs.get("/{job_id}", response_model=JobView)
def get_job(job_id: int, db: Db, user: CurrentUser):
    job = exists(db, Job, job_id)
    requirements = requirements_by(db, JobSkill, JobSkill.job_id, [job.id])
    saved = db.scalar(select(SavedJob.id).where(SavedJob.user_id == user.id, SavedJob.job_id == job_id))
    return job_data(job, requirements[job.id], Taxonomy.load(db), bool(saved))


@jobs.post("/{job_id}/match", status_code=201, response_model=MatchView)
def match(job_id: int, payload: MatchInput, db: Db, user: CurrentUser):
    job = exists(db, Job, job_id)
    taxonomy = Taxonomy.load(db)
    evidence = evidence_for(db, user.id, taxonomy, payload.resume_id)
    result = job_score(db, job, taxonomy, evidence)
    return persist_match(db, user.id, evidence, job.title, job.description, result, job.id)


@jobs.put("/{job_id}/saved", status_code=204)
def save_job(job_id: int, db: Db, user: CurrentUser):
    exists(db, Job, job_id)
    db.scalar(select(User.id).where(User.id == user.id).with_for_update())
    if not db.scalar(select(SavedJob.id).where(SavedJob.user_id == user.id, SavedJob.job_id == job_id)):
        db.add(SavedJob(user_id=user.id, job_id=job_id))
    db.commit()


@jobs.delete("/{job_id}/saved", status_code=204)
def unsave(job_id: int, db: Db, user: CurrentUser):
    db.execute(delete(SavedJob).where(SavedJob.user_id == user.id, SavedJob.job_id == job_id))
    db.commit()



class QuizSubmission(BaseModel):
    answers: dict[int, int] = Field(max_length=30)


@skills.get("/quizzes")
def quiz_catalogue(db: Db, _user: CurrentUser):
    items = db.execute(select(Skill.id, Skill.name, func.count(SkillQuizQuestion.id)).join(
        SkillQuizQuestion, SkillQuizQuestion.skill_id == Skill.id).group_by(Skill.id, Skill.name).order_by(Skill.name))
    return [{"id": skill_id, "name": name, "count": count} for skill_id, name, count in items]


def quiz_questions(db: Db, skill_id: int):
    exists(db, Skill, skill_id)
    questions = list(db.scalars(select(SkillQuizQuestion).where(SkillQuizQuestion.skill_id == skill_id).order_by(SkillQuizQuestion.id)))
    if not questions:
        raise HTTPException(404, "This skill does not have a practice quiz.")
    return questions


@skills.get("/{skill_id}/quiz")
def get_quiz(skill_id: int, db: Db, _user: CurrentUser):
    return [serialize(item, "id", "prompt", "options") for item in quiz_questions(db, skill_id)]


@skills.post("/{skill_id}/quiz")
def grade_quiz(skill_id: int, payload: QuizSubmission, db: Db, _user: CurrentUser):
    questions = quiz_questions(db, skill_id)
    if payload.answers.keys() != {item.id for item in questions} or any(choice not in range(4) for choice in payload.answers.values()):
        raise HTTPException(422, "Choose one answer for every quiz question.")
    feedback = [{"id": item.id, "correct": payload.answers[item.id] == item.answer, "answer": item.answer,
                 "explanation": item.explanation} for item in questions]
    return {"correct": sum(item["correct"] for item in feedback), "total": len(feedback), "feedback": feedback}
