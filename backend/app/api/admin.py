from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field, HttpUrl, ValidationError
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError

from app.api.dependencies import AdminUser, Db
from app.core.security import revoke_refresh
from app.models.entities import (
    AdminActivity,
    CareerRole,
    InterviewQuestion,
    Job,
    JobApplication,
    JobSkill,
    LearningResource,
    MockInterview,
    ReportedContent,
    Resume,
    Skill,
    SkillAlias,
    StudentProfile,
    User,
)
from app.repositories.records import exists, serialize

router = APIRouter(prefix="/admin", tags=["admin"])
Entity = Literal["jobs", "skills", "resources", "questions"]
MODELS = {"jobs": Job, "skills": Skill, "resources": LearningResource, "questions": InterviewQuestion}
DISPLAY = {
    "jobs": ("id", "title", "company", "location", "level", "description", "sample", "role_id"),
    "skills": ("id", "name", "category", "difficulty"),
    "resources": ("id", "title", "url", "skill_id"),
    "questions": ("id", "role_id", "prompt", "difficulty", "category", "concepts", "exemplar"),
}


class JobInput(BaseModel):
    title: str = Field(min_length=2, max_length=140)
    company: str = Field(min_length=2, max_length=110)
    location: str = Field(min_length=2, max_length=110)
    level: Literal["Internship", "Entry level", "Associate", "Mid level", "Senior"]
    description: str = Field(min_length=15, max_length=12000)
    role_id: int | None = None
    sample: bool = True
    required_ids: list[int] = Field(default_factory=list, max_length=100)
    optional_ids: list[int] = Field(default_factory=list, max_length=100)


class SkillInput(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    category: str = Field(min_length=2, max_length=60)
    difficulty: int = Field(2, ge=1, le=3)
    aliases: list[str] = Field(default_factory=list, max_length=25)


class ResourceInput(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    url: HttpUrl
    skill_id: int


class QuestionInput(BaseModel):
    role_id: int
    prompt: str = Field(min_length=12, max_length=4000)
    difficulty: Literal["Beginner", "Intermediate", "Advanced"]
    category: Literal["Technical", "HR", "Behavioural", "Situational"]
    concepts: list[str] = Field(min_length=1, max_length=25)
    exemplar: str = Field(min_length=8, max_length=4000)


class AccountStatus(BaseModel):
    active: bool


class ReportStatus(BaseModel):
    status: Literal["Open", "Reviewed", "Dismissed"]


SCHEMAS = {"jobs": JobInput, "skills": SkillInput, "resources": ResourceInput, "questions": QuestionInput}


def audit(db, admin, action, target):
    db.add(AdminActivity(actor_id=admin.id, action=action, target=target))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An item with these values already exists or is in use.") from None


def catalogue_view(db, entity, row, *, details=False):
    data = serialize(row, *DISPLAY[entity])
    if entity == "jobs" and details:
        requirements = list(db.scalars(select(JobSkill).where(JobSkill.job_id == row.id)))
        data["required_ids"] = [item.skill_id for item in requirements if item.required]
        data["optional_ids"] = [item.skill_id for item in requirements if not item.required]
    if entity == "skills" and details:
        data["aliases"] = list(db.scalars(select(SkillAlias.alias).where(SkillAlias.skill_id == row.id).order_by(SkillAlias.alias)))
    return data


@router.get("")
def platform(db: Db, _admin: AdminUser):
    models = {"users": User, "jobs": Job, "skills": Skill, "resumes": Resume, "interviews": MockInterview,
              "applications": JobApplication, "reports": ReportedContent}
    return {name: db.scalar(select(func.count()).select_from(model)) for name, model in models.items()}


@router.get("/users")
def users(db: Db, _admin: AdminUser, search: str = Query("", max_length=100), page: int = Query(1, ge=1)):
    query = select(User, StudentProfile).join(StudentProfile, StudentProfile.user_id == User.id)
    if search:
        query = query.where(func.lower(User.email).contains(search.casefold(), autoescape=True)
                            | func.lower(StudentProfile.name).contains(search.casefold(), autoescape=True))
    result = db.execute(query.order_by(User.id).offset((page - 1) * 25).limit(25))
    return [{**serialize(user, "id", "email", "role", "active", "created_at"), "name": profile.name} for user, profile in result]


@router.patch("/users/{user_id}")
def set_active(user_id: int, payload: AccountStatus, db: Db, admin: AdminUser):
    if admin.id == user_id:
        raise HTTPException(422, "You cannot deactivate your own account.")
    # Serialize admin activation and deactivation so two requests cannot disable every administrator.
    admin_ids = list(db.scalars(select(User.id).where(User.role == "admin").order_by(User.id).with_for_update()))
    user = db.scalar(select(User).where(User.id == user_id).with_for_update().execution_options(populate_existing=True))
    if user is None:
        raise HTTPException(404, "This account could not be found.")
    if not payload.active and user.id in admin_ids:
        other_active = db.scalar(select(func.count()).select_from(User).where(User.role == "admin", User.active.is_(True), User.id != user.id))
        if not other_active:
            raise HTTPException(422, "At least one administrator must remain active.")
    user.active = payload.active
    if not user.active:
        revoke_refresh(db, user.id)
    audit(db, admin, "Activated account" if user.active else "Deactivated account", f"user:{user.id}")
    return serialize(user, "id", "active")


@router.get("/activities")
def activity(db: Db, _admin: AdminUser):
    return [serialize(row, "id", "actor_id", "action", "target", "created_at") for row in db.scalars(
        select(AdminActivity).order_by(AdminActivity.id.desc()).limit(100))]


@router.get("/reports")
def reports(db: Db, _admin: AdminUser):
    return [serialize(row, "id", "user_id", "kind", "target_id", "reason", "status", "created_at") for row in db.scalars(
        select(ReportedContent).order_by(ReportedContent.id.desc()).limit(100))]


@router.patch("/reports/{report_id}")
def manage_report(report_id: int, payload: ReportStatus, db: Db, admin: AdminUser):
    row = exists(db, ReportedContent, report_id)
    row.status = payload.status
    audit(db, admin, "Updated report", f"report:{report_id}")
    return serialize(row, "id", "status")


@router.get("/catalogue/{entity}")
def list_catalogue(entity: Entity, db: Db, _admin: AdminUser, search: str = Query("", max_length=100), page: int = Query(1, ge=1)):
    model = MODELS[entity]
    search_field = getattr(model, DISPLAY[entity][1 if entity != "questions" else 2])
    query = select(model)
    if search:
        query = query.where(func.lower(search_field).contains(search.casefold(), autoescape=True))
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(query.order_by(model.id.desc()).offset((page - 1) * 20).limit(20))
    return {"total": total, "items": [catalogue_view(db, entity, row) for row in rows]}


@router.get("/catalogue/{entity}/{record_id}")
def catalogue_detail(entity: Entity, record_id: int, db: Db, _admin: AdminUser):
    return catalogue_view(db, entity, exists(db, MODELS[entity], record_id), details=True)


def apply_catalogue(db, admin, entity, raw, row=None):
    try:
        data = SCHEMAS[entity].model_validate(raw).model_dump(mode="json")
    except ValidationError as error:
        fields = ", ".join(".".join(map(str, item["loc"])) for item in error.errors())
        raise HTTPException(422, f"Check the following fields: {fields}.") from None
    if data.get("role_id"):
        exists(db, CareerRole, data["role_id"])
    if entity == "resources":
        exists(db, Skill, data["skill_id"])
        if not data["url"].startswith("https://") or len(data["url"]) > 1000:
            raise HTTPException(422, "Use an HTTPS resource URL of up to 1,000 characters.")
    if entity == "questions" and any(not concept.strip() or len(concept) > 100 for concept in data["concepts"]):
        raise HTTPException(422, "Enter rubric concepts of 1 to 100 characters.")
    required = set(data.pop("required_ids", []))
    optional = set(data.pop("optional_ids", []))
    aliases = {alias.strip().casefold() for alias in data.pop("aliases", []) if alias.strip()}
    if required & optional or any(len(alias) > 100 for alias in aliases):
        raise HTTPException(422, "Use distinct required and optional skills and aliases up to 100 characters.")
    if entity == "skills":
        data["name"] = data["name"].strip()
        if not data["name"]:
            raise HTTPException(422, "Enter a skill name.")
        names = {name.casefold() for name in db.scalars(select(Skill.name).where(Skill.id != (row.id if row else 0)))}
        taken_aliases = set(db.scalars(select(SkillAlias.alias).where(SkillAlias.skill_id != (row.id if row else 0))))
        if (aliases | {data["name"].casefold()}) & (names | taken_aliases):
            raise HTTPException(409, "A skill name or alias already exists.")
        aliases.discard(data["name"].casefold())
    if required or optional:
        valid = set(db.scalars(select(Skill.id).where(Skill.id.in_(required | optional))))
        if valid != required | optional:
            raise HTTPException(422, "Choose required and optional skills from the catalogue.")
    mode = "Edited" if row else "Created"
    if row is None:
        row = MODELS[entity](**data)
        db.add(row)
    else:
        for key, value in data.items():
            setattr(row, key, value)
    try:
        db.flush()
        if entity == "jobs":
            db.execute(delete(JobSkill).where(JobSkill.job_id == row.id))
            db.add_all(JobSkill(job_id=row.id, skill_id=key, required=key in required) for key in required | optional)
        if entity == "skills":
            db.execute(delete(SkillAlias).where(SkillAlias.skill_id == row.id))
            db.add_all(SkillAlias(skill_id=row.id, alias=alias) for alias in aliases)
        audit(db, admin, f"{mode} catalogue entry", f"{entity}:{row.id}")
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An item with these values already exists or is in use.") from None
    return catalogue_view(db, entity, row, details=True)


@router.post("/catalogue/{entity}", status_code=201)
def create_catalogue(entity: Entity, payload: dict, db: Db, admin: AdminUser):
    return apply_catalogue(db, admin, entity, payload)


@router.put("/catalogue/{entity}/{record_id}")
def edit_catalogue(entity: Entity, record_id: int, payload: dict, db: Db, admin: AdminUser):
    model = MODELS[entity]
    row = db.scalar(select(model).where(model.id == record_id).with_for_update())
    if row is None:
        raise HTTPException(404, "This catalogue entry could not be found.")
    return apply_catalogue(db, admin, entity, payload, row)


@router.delete("/catalogue/{entity}/{record_id}", status_code=204)
def delete_catalogue(entity: Entity, record_id: int, db: Db, admin: AdminUser):
    db.delete(exists(db, MODELS[entity], record_id))
    audit(db, admin, "Deleted catalogue entry", f"{entity}:{record_id}")
