"""Populate the local catalogue. Existing matching rows keep administrator edits."""


import pandas as pd
from sqlalchemy import select

from app.core.config import ROOT, settings
from app.core.security import hash_password
from app.database.session import SessionLocal
from app.models.entities import (
    CareerRole,
    CareerRoleSkill,
    InterviewQuestion,
    Job,
    JobSkill,
    LearningResource,
    SeedStamp,
    Skill,
    SkillAlias,
    SkillPrerequisite,
    SkillQuizQuestion,
    StudentProfile,
    User,
)

DATA = ROOT / "datasets"
COMPANIES = ("Juniper Works", "Northfield Systems", "Harborline Labs", "Cedarframe Studio")
LEVELS = ("Internship", "Entry level", "Associate", "Mid level")
LOCATIONS = ("Remote, India", "Bengaluru, India", "Pune, India", "Hyderabad, India")
INTENTS = (
    "Work with a mentor, document your experiments and present one small improvement.",
    "Own a scoped deliverable, review your work with a teammate and write clear handover notes.",
    "Maintain an existing workflow, measure the effect of changes and coordinate testing with peers.",
    "Lead a delivery milestone, explain trade-offs and review the operational handover with another team.",
)
DEMO_STUDENT = ("student@example.com", "SkillBridgeStudent2026!", "Avery Morgan")
DEMO_ADMIN = ("admin@example.com", "SkillBridgeAdmin2026!", "SkillBridge Admin")


def lines(file: str):
    table = pd.read_csv(DATA / file, sep="|", header=None, dtype=str, keep_default_na=False)
    return table.itertuples(index=False, name=None)


def get_or_create(db, model, keys, **values):
    row = db.scalar(select(model).filter_by(**keys))
    if row is None:
        row = model(**keys, **values)
        db.add(row)
        db.flush()
    return row


def questions(role, scenario, concepts, required, optional):
    first, second, third = concepts.split(",")
    return [
        ("Beginner", "Technical", f"In this {role} exercise, explain {required[0]} to a teammate. Include where it belongs and one way to check your work.",
         [required[0], "example", "test"], f"Explain what {required[0]} does and give a small example. Describe a test that checks the resulting behavior, with its expected outcome."),
        ("Beginner", "HR", f"Why are you pursuing a {role} role, and how has a concrete experience shaped the way you want to contribute?",
         ["motivation", "example", "learning"], f"Summarize a genuine motivation for the {role} role, describe one actual class, project or work example and explain a learning goal that follows from it."),
        ("Intermediate", "Situational", f"{scenario}. As the {role}, what would you investigate first, and how would you check that the change helped?",
         [first, second, third, "verify"], f"Describe a way to use {first} and {second} to narrow the issue. Explain how {third} informs the decision, and verify the outcome with a repeatable check."),
        ("Intermediate", "Behavioural", f"Describe a time someone challenged your approach to a {role} task involving {required[1]}. How did you respond and what changed?",
         ["situation", "action", "result", "feedback"], "Describe the situation and task, acknowledge the feedback, explain the specific action you took and give a result or learning."),
        ("Intermediate", "Technical", f"For a small {role} project that uses {required[2]}, when would you add {optional[0]}? Explain a benefit, a cost and the evidence that would justify the decision.",
         [required[2], optional[0], "trade-off", "evidence"], f"Relate {optional[0]} to a concrete limitation in {required[2]}. Describe the trade-off and evidence that would justify introducing it."),
        ("Advanced", "Technical", f"{scenario}. In the {role} handover, describe a durable improvement, how you'll measure it, and how you'll respond if the change causes a regression.",
         [first, third, "baseline", "regression", "rollback"], f"Gather a baseline, use {first} to make a targeted change and verify it with {third}. Monitor for regression and document rollback criteria."),
        ("Advanced", "Behavioural", f"As a {role}, how would you explain to a nontechnical lead that a decision about {required[3]} will delay delivery? Give a concrete example of communicating the trade-off.",
         ["risk", "trade-off", "stakeholder", "outcome"], "Use an actual example to outline the risk and trade-off. Explain how you involved the stakeholder in the decision and what outcome followed."),
    ]


def seed_account(db, email, password, name, role):
    email = email.lower()
    if db.scalar(select(User.id).where(User.email == email)) is None:
        user = User(email=email, password_hash=hash_password(password), role=role)
        db.add(user)
        db.flush()
        db.add(StudentProfile(user_id=user.id, name=name))


def seed_catalogue(db):
    skills = {}
    for category, definitions in lines("skills.txt"):
        for definition in definitions.split(";"):
            name, separator, aliases = definition.partition("=")
            difficulty = 3 if category in ("AI", "Cloud", "Security") else 1 if category == "Soft skills" else 2
            skill = get_or_create(db, Skill, {"name": name}, category=category, difficulty=difficulty)
            skills[name] = skill.id
            if separator:
                for alias in aliases.split(","):
                    get_or_create(db, SkillAlias, {"alias": alias.casefold()}, skill_id=skill.id)
    for name, prerequisites in lines("prerequisites.txt"):
        for prerequisite in prerequisites.split(","):
            get_or_create(db, SkillPrerequisite, {"skill_id": skills[name], "prerequisite_id": skills[prerequisite]})
    for name, title, url in lines("resources.txt"):
        get_or_create(db, LearningResource, {"skill_id": skills[name], "url": url}, title=title)
    for index, (name, category, description, required_text, optional_text, scenario, concepts) in enumerate(lines("roles.txt")):
        role = get_or_create(db, CareerRole, {"name": name}, category=category, description=description)
        required, optional = required_text.split(","), optional_text.split(",")
        for skill_name in required + optional:
            get_or_create(db, CareerRoleSkill, {"role_id": role.id, "skill_id": skills[skill_name]},
                          required=skill_name in required, level=3 if skill_name in required else 2)
        for level_index, level in enumerate(LEVELS):
            title = f"{name} Intern" if level_index == 0 else f"Junior {name}" if level_index == 1 else f"{name} {'Associate' if level_index == 2 else 'II'}"
            company = COMPANIES[(index + level_index) % len(COMPANIES)]
            location = LOCATIONS[(index * 3 + level_index) % len(LOCATIONS)]
            must_have = required[:-1] if level_index == 0 else required
            details = (f"{description} {scenario}. {INTENTS[level_index]}\n\n"
                       f"Required: {', '.join(must_have)}.\nNice to have: {', '.join(optional)}.")
            job = get_or_create(db, Job, {"title": title, "company": company, "location": location},
                                role_id=role.id, level=level, description=details, sample=True)
            for skill_name in must_have + optional:
                get_or_create(db, JobSkill, {"job_id": job.id, "skill_id": skills[skill_name]}, required=skill_name in must_have)
        for difficulty, group, prompt, expected, exemplar in questions(name, scenario, concepts, required, optional):
            get_or_create(db, InterviewQuestion, {"prompt": prompt}, role_id=role.id, difficulty=difficulty,
                          category=group, concepts=expected, exemplar=exemplar)


def seed(db, demo=False):
    # Serialize repeatable seed runs on PostgreSQL, including a cold deployment.
    if db.bind.dialect.name == "postgresql":
        from sqlalchemy import func

        db.execute(select(func.pg_advisory_xact_lock(47138244)))
    if db.get(SeedStamp, "catalogue-v1") is None:
        seed_catalogue(db)
        db.add(SeedStamp(version="catalogue-v1"))
    if db.get(SeedStamp, "skill-quizzes-v1") is None:
        indices = dict(db.execute(select(Skill.name, Skill.id)).all())
        for name, prompt, options, answer, explanation in lines("quizzes.txt"):
            if name in indices:
                get_or_create(db, SkillQuizQuestion, {"skill_id": indices[name], "prompt": prompt},
                              options=options.split(";"), answer=int(answer), explanation=explanation)
        db.add(SeedStamp(version="skill-quizzes-v1"))
    if demo and settings().app_env != "production":
        seed_account(db, *DEMO_STUDENT, "student")
        seed_account(db, *DEMO_ADMIN, "admin")
    env = settings()
    if env.bootstrap_admin_email and env.bootstrap_admin_password:
        from app.schemas.accounts import Register

        admin = Register(email=env.bootstrap_admin_email, password=env.bootstrap_admin_password, name="Administrator")
        seed_account(db, admin.email, admin.password, admin.name, "admin")
    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed(session, settings().seed_demo_accounts)
    print("SkillBridge AI catalogue is ready.")
