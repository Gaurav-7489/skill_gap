from fastapi import APIRouter, HTTPException, Request, Response, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import delete, select

from app.api.dependencies import CurrentUser, Db
from app.core.config import settings
from app.core.security import rate_limit
from app.ml.skills import Taxonomy
from app.models.entities import ExtractedSkill, JobMatch, Notification, Resume, Skill
from app.repositories.records import owned, serialize
from app.schemas.intelligence import ResumeSummary, ResumeView
from app.services.documents import analyze_resume, parse_resume

router = APIRouter(prefix="/resumes", tags=["resumes"])


class SkillCorrections(BaseModel):
    skill_ids: list[int] = Field(max_length=200)


def view(db: Db, row: Resume, *, full=False):
    result = serialize(row, "id", "filename", "media_type", "completeness", "created_at")
    if full:
        skills = db.execute(select(Skill, ExtractedSkill.confirmed).join(
            ExtractedSkill, ExtractedSkill.skill_id == Skill.id,
        ).where(ExtractedSkill.resume_id == row.id).order_by(Skill.name))
        result.update(text=row.text, analysis=row.analysis, skills=[{
            **serialize(skill, "id", "name", "category"), "confirmed": confirmed,
        } for skill, confirmed in skills])
    return result


@router.get("", response_model=list[ResumeSummary])
def list_resumes(db: Db, user: CurrentUser):
    return [view(db, row) for row in db.scalars(select(Resume).where(Resume.user_id == user.id).order_by(Resume.id.desc()))]


@router.post("", status_code=201, response_model=ResumeView)
def upload(file: UploadFile, request: Request, db: Db, user: CurrentUser):
    rate_limit(db, request, f"resume-{user.id}", 10, 60)
    raw = file.file.read(settings().upload_max_bytes + 1)
    if len(raw) > settings().upload_max_bytes:
        raise HTTPException(413, "This resume exceeds the permitted upload size.")
    filename, media_type, text = parse_resume(file.filename or "", raw)
    taxonomy = Taxonomy.load(db)
    detected = taxonomy.find(text)
    analysis = analyze_resume(text, len(detected))
    row = Resume(user_id=user.id, filename=filename, media_type=media_type, source=raw, text=text,
                 analysis=analysis, completeness=analysis["completeness"])
    db.add(row)
    db.flush()
    db.add_all(ExtractedSkill(resume_id=row.id, skill_id=skill_id) for skill_id in detected)
    db.add(Notification(user_id=user.id, message="Resume analysis is ready to review.", path="/resumes"))
    db.commit()
    return view(db, row, full=True)


@router.get("/{resume_id}", response_model=ResumeView)
def detail(resume_id: int, db: Db, user: CurrentUser):
    return view(db, owned(db, Resume, resume_id, user.id), full=True)


@router.get("/{resume_id}/source")
def source(resume_id: int, db: Db, user: CurrentUser):
    row = owned(db, Resume, resume_id, user.id)
    return Response(row.source, media_type=row.media_type, headers={"Content-Disposition": f'attachment; filename="{row.filename}"'})


@router.put("/{resume_id}/skills", response_model=ResumeView)
def correct_skills(resume_id: int, payload: SkillCorrections, db: Db, user: CurrentUser):
    row = owned(db, Resume, resume_id, user.id, lock=True)
    skills = set(payload.skill_ids)
    taxonomy = Taxonomy.load(db)
    if skills - taxonomy.skills.keys():
        raise HTTPException(422, "Choose skills from the catalogue.")
    db.execute(delete(ExtractedSkill).where(ExtractedSkill.resume_id == row.id))
    db.add_all(ExtractedSkill(resume_id=row.id, skill_id=skill_id, confirmed=True) for skill_id in skills)
    row.analysis = analyze_resume(row.text, len(skills))
    row.completeness = row.analysis["completeness"]
    db.execute(delete(JobMatch).where(JobMatch.resume_id == row.id))
    db.commit()
    return view(db, row, full=True)


@router.delete("/{resume_id}", status_code=204)
def delete_resume(resume_id: int, db: Db, user: CurrentUser):
    db.delete(owned(db, Resume, resume_id, user.id))
    db.commit()
