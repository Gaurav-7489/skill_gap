from datetime import date, datetime, timezone

from sqlalchemy import (
    JSON,
    CheckConstraint,
    ForeignKey,
    Index,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
    false,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.types import DateTime

from app.database.session import Base


def utcnow():
    return datetime.now(timezone.utc)


class Record:
    id: Mapped[int] = mapped_column(primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class Owned:
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)


class User(Record, Base):
    __tablename__ = "users"
    __table_args__ = (CheckConstraint("role IN ('student', 'admin')", name="valid_user_role"),)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(16), default="student")
    active: Mapped[bool] = mapped_column(default=True)
    is_guest: Mapped[bool] = mapped_column(default=False, server_default=false())


class CareerRole(Record, Base):
    __tablename__ = "career_roles"
    name: Mapped[str] = mapped_column(String(100), unique=True)
    category: Mapped[str] = mapped_column(String(50))
    description: Mapped[str] = mapped_column(Text)


class StudentProfile(Record, Owned, Base):
    __tablename__ = "student_profiles"
    __table_args__ = (UniqueConstraint("user_id"), CheckConstraint("weekly_hours BETWEEN 1 AND 40", name="valid_weekly_hours"))
    name: Mapped[str] = mapped_column(String(120))
    headline: Mapped[str] = mapped_column(String(160), default="")
    education: Mapped[str] = mapped_column(Text, default="")
    experience: Mapped[str] = mapped_column(Text, default="")
    interests: Mapped[str] = mapped_column(Text, default="")
    weekly_hours: Mapped[int] = mapped_column(default=5)
    target_role_id: Mapped[int | None] = mapped_column(ForeignKey("career_roles.id", ondelete="SET NULL"), index=True)
    avatar: Mapped[bytes | None] = mapped_column(LargeBinary)
    avatar_type: Mapped[str | None] = mapped_column(String(32))


class Skill(Record, Base):
    __tablename__ = "skills"
    name: Mapped[str] = mapped_column(String(100), unique=True)
    category: Mapped[str] = mapped_column(String(60))
    difficulty: Mapped[int] = mapped_column(default=2)
    __table_args__ = (CheckConstraint("difficulty BETWEEN 1 AND 3", name="valid_skill_difficulty"),)


class SkillAlias(Record, Base):
    __tablename__ = "skill_aliases"
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    alias: Mapped[str] = mapped_column(String(100), unique=True)


class SkillPrerequisite(Base):
    __tablename__ = "skill_prerequisites"
    __table_args__ = (CheckConstraint("skill_id <> prerequisite_id", name="prerequisite_is_distinct"),)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True)
    prerequisite_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True, index=True)


class UserSkill(Record, Owned, Base):
    __tablename__ = "user_skills"
    __table_args__ = (UniqueConstraint("user_id", "skill_id"), CheckConstraint("proficiency BETWEEN 0 AND 5", name="valid_proficiency"))
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    proficiency: Mapped[int] = mapped_column(default=0)


class Resume(Record, Owned, Base):
    __tablename__ = "resumes"
    filename: Mapped[str] = mapped_column(String(180))
    media_type: Mapped[str] = mapped_column(String(90))
    source: Mapped[bytes] = mapped_column(LargeBinary, deferred=True)
    text: Mapped[str] = mapped_column(Text)
    analysis: Mapped[dict] = mapped_column(JSON)
    completeness: Mapped[int]


class ExtractedSkill(Record, Base):
    __tablename__ = "extracted_skills"
    __table_args__ = (UniqueConstraint("resume_id", "skill_id"),)
    resume_id: Mapped[int] = mapped_column(ForeignKey("resumes.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    confirmed: Mapped[bool] = mapped_column(default=False)


class CareerRoleSkill(Record, Base):
    __tablename__ = "career_role_skills"
    __table_args__ = (UniqueConstraint("role_id", "skill_id"), CheckConstraint("level BETWEEN 1 AND 5", name="valid_role_skill_level"))
    role_id: Mapped[int] = mapped_column(ForeignKey("career_roles.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    required: Mapped[bool] = mapped_column(default=True)
    level: Mapped[int] = mapped_column(default=3)


class Job(Record, Base):
    __tablename__ = "jobs"
    __table_args__ = (UniqueConstraint("title", "company", "location"), Index("ix_jobs_level", "level"))
    role_id: Mapped[int | None] = mapped_column(ForeignKey("career_roles.id", ondelete="SET NULL"), index=True)
    title: Mapped[str] = mapped_column(String(140))
    company: Mapped[str] = mapped_column(String(110))
    location: Mapped[str] = mapped_column(String(110))
    level: Mapped[str] = mapped_column(String(30))
    description: Mapped[str] = mapped_column(Text)
    sample: Mapped[bool] = mapped_column(default=True)


class JobSkill(Record, Base):
    __tablename__ = "job_skills"
    __table_args__ = (UniqueConstraint("job_id", "skill_id"),)
    job_id: Mapped[int] = mapped_column(ForeignKey("jobs.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    required: Mapped[bool] = mapped_column(default=True)


class JobMatch(Record, Owned, Base):
    __tablename__ = "job_matches"
    job_id: Mapped[int | None] = mapped_column(ForeignKey("jobs.id", ondelete="SET NULL"), index=True)
    resume_id: Mapped[int | None] = mapped_column(ForeignKey("resumes.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(140))
    description: Mapped[str] = mapped_column(Text, default="")
    overall: Mapped[float]
    result: Mapped[dict] = mapped_column(JSON)


class SkillGapReport(Record, Owned, Base):
    __tablename__ = "skill_gap_reports"
    role_id: Mapped[int] = mapped_column(ForeignKey("career_roles.id", ondelete="CASCADE"), index=True)
    result: Mapped[dict] = mapped_column(JSON)


class LearningResource(Record, Base):
    __tablename__ = "learning_resources"
    __table_args__ = (UniqueConstraint("skill_id", "url"),)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(180))
    url: Mapped[str] = mapped_column(String(1000))


class LearningRoadmap(Record, Owned, Base):
    __tablename__ = "learning_roadmaps"
    __table_args__ = (UniqueConstraint("user_id", "role_id"),)
    role_id: Mapped[int] = mapped_column(ForeignKey("career_roles.id", ondelete="CASCADE"), index=True)
    weekly_hours: Mapped[int]


class RoadmapTask(Record, Base):
    __tablename__ = "roadmap_tasks"
    __table_args__ = (UniqueConstraint("roadmap_id", "skill_id", "stage", "part"),)
    roadmap_id: Mapped[int] = mapped_column(ForeignKey("learning_roadmaps.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    stage: Mapped[int]
    part: Mapped[int] = mapped_column(default=1)
    week: Mapped[int]
    hours: Mapped[int]
    completed: Mapped[bool] = mapped_column(default=False)
    objective: Mapped[str] = mapped_column(Text)
    exercise: Mapped[str] = mapped_column(Text)


class InterviewQuestion(Record, Base):
    __tablename__ = "interview_questions"
    prompt: Mapped[str] = mapped_column(Text, unique=True)
    role_id: Mapped[int] = mapped_column(ForeignKey("career_roles.id", ondelete="CASCADE"), index=True)
    difficulty: Mapped[str] = mapped_column(String(20))
    category: Mapped[str] = mapped_column(String(24))
    concepts: Mapped[list] = mapped_column(JSON)
    exemplar: Mapped[str] = mapped_column(Text)


class MockInterview(Record, Owned, Base):
    __tablename__ = "mock_interviews"
    role_id: Mapped[int] = mapped_column(ForeignKey("career_roles.id", ondelete="CASCADE"), index=True)
    difficulty: Mapped[str] = mapped_column(String(20))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class InterviewAnswer(Record, Base):
    __tablename__ = "interview_answers"
    __table_args__ = (UniqueConstraint("interview_id", "position"),)
    interview_id: Mapped[int] = mapped_column(ForeignKey("mock_interviews.id", ondelete="CASCADE"), index=True)
    question_id: Mapped[int | None] = mapped_column(ForeignKey("interview_questions.id", ondelete="SET NULL"), index=True)
    position: Mapped[int]
    question: Mapped[dict] = mapped_column(JSON)
    answer: Mapped[str | None] = mapped_column(Text)
    feedback: Mapped[dict | None] = mapped_column(JSON)


class InterviewResult(Record, Base):
    __tablename__ = "interview_results"
    interview_id: Mapped[int] = mapped_column(ForeignKey("mock_interviews.id", ondelete="CASCADE"), unique=True)
    overall: Mapped[float]
    report: Mapped[dict] = mapped_column(JSON)


class ResumeDraft(Record, Owned, Base):
    __tablename__ = "resume_drafts"
    title: Mapped[str] = mapped_column(String(120))
    template: Mapped[str] = mapped_column(String(30))
    content: Mapped[dict] = mapped_column(JSON)


class JobApplication(Record, Owned, Base):
    __tablename__ = "job_applications"
    __table_args__ = (CheckConstraint("status IN ('Saved','Applied','Assessment','Interview','Selected','Rejected')", name="valid_application_status"),)
    job_id: Mapped[int | None] = mapped_column(ForeignKey("jobs.id", ondelete="SET NULL"), index=True)
    company: Mapped[str] = mapped_column(String(110))
    title: Mapped[str] = mapped_column(String(140))
    description: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(20), default="Saved")
    application_date: Mapped[date | None]
    interview_date: Mapped[date | None]
    notes: Mapped[str] = mapped_column(Text, default="")


class ApplicationActivity(Record, Base):
    __tablename__ = "application_activities"
    application_id: Mapped[int] = mapped_column(ForeignKey("job_applications.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(20))
    action: Mapped[str] = mapped_column(String(30))


class SavedJob(Record, Owned, Base):
    __tablename__ = "saved_jobs"
    __table_args__ = (UniqueConstraint("user_id", "job_id"),)
    job_id: Mapped[int] = mapped_column(ForeignKey("jobs.id", ondelete="CASCADE"), index=True)


class Project(Record, Owned, Base):
    __tablename__ = "projects"
    name: Mapped[str] = mapped_column(String(140))
    description: Mapped[str] = mapped_column(Text, default="")
    completed: Mapped[bool] = mapped_column(default=False)


class Notification(Record, Owned, Base):
    __tablename__ = "notifications"
    message: Mapped[str] = mapped_column(String(300))
    path: Mapped[str] = mapped_column(String(100))
    read: Mapped[bool] = mapped_column(default=False)


class ReadinessHistory(Record, Owned, Base):
    __tablename__ = "readiness_history"
    __table_args__ = (UniqueConstraint("user_id", "day"),)
    day: Mapped[date]
    overall: Mapped[float | None]
    components: Mapped[dict] = mapped_column(JSON)


class AdminActivity(Record, Base):
    __tablename__ = "admin_activities"
    actor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    action: Mapped[str] = mapped_column(String(80))
    target: Mapped[str] = mapped_column(String(160))


class ReportedContent(Record, Owned, Base):
    __tablename__ = "reported_content"
    kind: Mapped[str] = mapped_column(String(32))
    target_id: Mapped[int]
    reason: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="Open")


class RefreshToken(Record, Owned, Base):
    __tablename__ = "refresh_tokens"
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    family: Mapped[str] = mapped_column(String(32), index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class PasswordResetToken(Record, Owned, Base):
    __tablename__ = "password_reset_tokens"
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class RateLimit(Base):
    __tablename__ = "rate_limits"
    key: Mapped[str] = mapped_column(String(200), primary_key=True)
    window: Mapped[int]
    count: Mapped[int]
    expires_at: Mapped[int] = mapped_column(index=True)


class SeedStamp(Base):
    __tablename__ = "seed_stamps"
    version: Mapped[str] = mapped_column(String(50), primary_key=True)
    applied_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class SkillQuizQuestion(Record, Base):
    __tablename__ = "skill_quiz_questions"
    __table_args__ = (UniqueConstraint("skill_id", "prompt"), CheckConstraint("answer BETWEEN 0 AND 3", name="valid_quiz_answer"))
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    prompt: Mapped[str] = mapped_column(String(300))
    options: Mapped[list] = mapped_column(JSON)
    answer: Mapped[int]
    explanation: Mapped[str] = mapped_column(Text)
