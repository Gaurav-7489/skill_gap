from collections import defaultdict

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select

from app.api.dependencies import CurrentUser, Db
from app.ml.skills import Taxonomy
from app.models.entities import (
    CareerRole,
    LearningResource,
    LearningRoadmap,
    Notification,
    RoadmapTask,
    Skill,
    User,
)
from app.repositories.records import exists, get_profile, owned, serialize
from app.schemas.intelligence import RoadmapView
from app.services.intelligence import evidence_for, gap_analysis, prerequisites

router = APIRouter(prefix="/roadmaps", tags=["roadmaps"])
STAGES = (
    ("Study", "Summarize key concepts in your own words and write two examples."),
    ("Practice", "Work through an example from the resource or a course you already use. Record the expected and actual results."),
    ("Mini-project", "Build a small, role-specific example. Document your approach, verify the result and keep it as portfolio evidence."),
)


class PlanInput(BaseModel):
    role_id: int
    weekly_hours: int | None = Field(None, ge=1, le=40)


class TaskUpdate(BaseModel):
    completed: bool


def view(db, roadmap):
    tasks = db.execute(select(RoadmapTask, Skill).join(Skill, Skill.id == RoadmapTask.skill_id)
                       .where(RoadmapTask.roadmap_id == roadmap.id).order_by(
                           RoadmapTask.week, RoadmapTask.id))
    names = {item.id: item.name for item in db.scalars(select(CareerRole).where(CareerRole.id == roadmap.role_id))}
    result = []
    links = defaultdict(list)
    for resource in db.scalars(select(LearningResource).order_by(LearningResource.title)):
        links[resource.skill_id].append(serialize(resource, "title", "url"))
    for task, skill in tasks:
        result.append({**serialize(task, "id", "week", "hours", "stage", "part", "objective", "exercise", "completed", "skill_id"),
                       "skill": skill.name, "resources": links[skill.id], "milestone": task.stage == 3})
    return {**serialize(roadmap, "id", "role_id", "weekly_hours"), "role": names.get(roadmap.role_id), "tasks": result,
            "progress": round(sum(task["completed"] for task in result) * 100 / len(result), 1) if result else None}


@router.get("", response_model=list[RoadmapView])
def list_roadmaps(db: Db, user: CurrentUser):
    return [view(db, row) for row in db.scalars(select(LearningRoadmap).where(
        LearningRoadmap.user_id == user.id).order_by(LearningRoadmap.updated_at.desc(), LearningRoadmap.id.desc()))]


@router.post("", status_code=201, response_model=RoadmapView)
def generate(payload: PlanInput, db: Db, user: CurrentUser):
    role = exists(db, CareerRole, payload.role_id)
    db.scalar(select(User.id).where(User.id == user.id).with_for_update())
    profile = get_profile(db, user.id)
    hours = payload.weekly_hours or profile.weekly_hours
    profile.weekly_hours = hours
    taxonomy = Taxonomy.load(db)
    evidence = evidence_for(db, user.id, taxonomy)
    gaps = gap_analysis(db, role, taxonomy, evidence)
    dependencies = prerequisites(db)
    order = []
    visited = set()

    def visit(skill_id):
        if skill_id in visited or evidence.proficiency.get(skill_id, 0) >= 3:
            return
        visited.add(skill_id)
        for parent in sorted(dependencies[skill_id], key=taxonomy.name):
            visit(parent)
        order.append(skill_id)

    for item in gaps["skills"]:
        if item["status"] in {"Missing", "Needs improvement"}:
            visit(item["id"])
    plan = db.scalar(select(LearningRoadmap).where(LearningRoadmap.user_id == user.id, LearningRoadmap.role_id == role.id).with_for_update())
    if plan is None:
        plan = LearningRoadmap(user_id=user.id, role_id=role.id, weekly_hours=hours)
        db.add(plan)
        db.flush()
    plan.weekly_hours = hours
    existing = list(db.scalars(select(RoadmapTask).where(RoadmapTask.roadmap_id == plan.id)))
    completed = defaultdict(int)
    week = max((task.week for task in existing if task.completed), default=0) + 1
    for task in existing:
        if task.completed:
            completed[(task.skill_id, task.stage)] += task.hours
        else:
            db.delete(task)
    db.flush()
    remaining_this_week = hours
    for skill_id in order:
        skill = taxonomy.skills[skill_id]
        study = max(1, skill.difficulty + 1 - evidence.proficiency.get(skill_id, 0))
        allocation = (study, study + 1, study + 1)
        for stage, ((label, exercise), allocation_hours) in enumerate(zip(STAGES, allocation, strict=True), start=1):
            remaining = max(0, allocation_hours - completed[(skill_id, stage)])
            part = 1 + max((task.part for task in existing if task.completed and task.skill_id == skill_id and task.stage == stage), default=0)
            while remaining:
                duration = min(remaining, remaining_this_week)
                objective = f"{label} {skill.name} for {role.name}"
                db.add(RoadmapTask(roadmap_id=plan.id, skill_id=skill_id, week=week, stage=stage, part=part,
                                   hours=duration, objective=objective, exercise=exercise))
                remaining -= duration
                remaining_this_week -= duration
                part += 1
                if remaining_this_week == 0:
                    week += 1
                    remaining_this_week = hours
    db.add(Notification(user_id=user.id, message=f"Your {role.name} learning roadmap is ready.", path="/roadmap"))
    db.commit()
    return view(db, plan)


@router.patch("/{roadmap_id}/tasks/{task_id}", response_model=RoadmapView)
def complete_task(roadmap_id: int, task_id: int, payload: TaskUpdate, db: Db, user: CurrentUser):
    plan = owned(db, LearningRoadmap, roadmap_id, user.id, lock=True)
    task = db.scalar(select(RoadmapTask).where(RoadmapTask.id == task_id, RoadmapTask.roadmap_id == plan.id))
    if task is None:
        raise HTTPException(404, "This learning task could not be found.")
    task.completed = payload.completed
    db.commit()
    return view(db, plan)
