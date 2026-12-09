from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class SkillView(BaseModel):
    id: int
    name: str
    category: str
    difficulty: int


class ExtractedSkillView(BaseModel):
    id: int
    name: str
    category: str
    confirmed: bool


class ResumeSummary(BaseModel):
    id: int
    filename: str
    media_type: str
    completeness: int
    created_at: datetime


class BulletView(BaseModel):
    text: str
    suggestion: str


class ResumeAnalysis(BaseModel):
    name: str | None
    email: str | None
    phone: str | None
    sections: dict[str, list[str]]
    checks: dict[str, bool]
    completeness: int
    suggestions: list[str]
    weak_bullets: list[BulletView]


class ResumeView(ResumeSummary):
    text: str
    analysis: ResumeAnalysis
    skills: list[ExtractedSkillView]


class CareerView(BaseModel):
    id: int
    name: str
    category: str
    description: str
    required: list[str]
    optional: list[str]
    coverage: float | None
    recommendation: float | None


class JobView(BaseModel):
    id: int
    role_id: int | None
    title: str
    company: str
    location: str
    level: str
    description: str
    sample: bool
    required: list[str]
    optional: list[str]
    saved: bool
    match: float | None = None


class JobPage(BaseModel):
    items: list[JobView]
    total: int
    page: int
    limit: int


class MatchView(BaseModel):
    id: int
    job_id: int | None
    title: str
    overall: float
    method: str
    explanation: str
    components: dict[str, float | None]
    weights: dict[str, float]
    matched: list[str]
    missing_required: list[str]
    missing_optional: list[str]
    improvements: list[str]


class MatchHistoryView(MatchView):
    created_at: datetime


class GapSkillView(SkillView):
    required: bool
    target: int
    proficiency: int | None
    detected: bool
    status: Literal["Matched", "Missing", "Needs improvement", "Optional"]
    priority: int
    prerequisites: list[str]


class GapView(BaseModel):
    role_id: int
    role: str
    skills: list[GapSkillView]
    coverage: float | None
    has_evidence: bool


class GapReportView(GapView):
    id: int


class ResourceView(BaseModel):
    title: str
    url: str


class TaskView(BaseModel):
    id: int
    skill_id: int
    skill: str
    week: int
    hours: int
    stage: int
    part: int
    objective: str
    exercise: str
    completed: bool
    milestone: bool
    resources: list[ResourceView]


class RoadmapView(BaseModel):
    id: int
    role_id: int
    role: str
    weekly_hours: int
    tasks: list[TaskView]
    progress: float | None
