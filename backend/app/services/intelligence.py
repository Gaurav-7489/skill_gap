from collections import Counter, defaultdict
from dataclasses import dataclass

from sqlalchemy import select

from app.ml.scoring import score_match
from app.ml.skills import Taxonomy
from app.models.entities import (
    CareerRoleSkill,
    ExtractedSkill,
    JobSkill,
    Resume,
    SkillPrerequisite,
    UserSkill,
)
from app.repositories.records import owned


@dataclass
class Evidence:
    known: set[int]
    proficiency: dict[int, int]
    text: str
    resume: Resume | None


def evidence_for(db, user_id, taxonomy, resume_id=None):
    manual = {row.skill_id: row.proficiency for row in db.scalars(select(UserSkill).where(UserSkill.user_id == user_id))}
    resume = owned(db, Resume, resume_id, user_id) if resume_id is not None else db.scalar(
        select(Resume).where(Resume.user_id == user_id).order_by(Resume.id.desc()).limit(1),
    )
    detected = set(db.scalars(select(ExtractedSkill.skill_id).where(ExtractedSkill.resume_id == resume.id))) if resume else set()
    known = set(manual) | detected
    text = "\n".join(part for part in ((resume.text if resume else ""), " ".join(taxonomy.name(i) for i in sorted(known))) if part)
    return Evidence(known, manual, text, resume)


def requirements_by(db, model, field, ids):
    result = defaultdict(list)
    for row in db.scalars(select(model).where(field.in_(ids))):
        result[getattr(row, field.key)].append(row)
    return result


def split_requirements(requirements):
    return ({req.skill_id for req in requirements if req.required}, {req.skill_id for req in requirements if not req.required})


def job_score(db, job, taxonomy: Taxonomy, evidence: Evidence):
    requirements = list(db.scalars(select(JobSkill).where(JobSkill.job_id == job.id)))
    return score_match(evidence.known, *split_requirements(requirements), evidence.text, job.description, taxonomy.name)


def prerequisites(db):
    result = defaultdict(set)
    for pair in db.scalars(select(SkillPrerequisite)):
        result[pair.skill_id].add(pair.prerequisite_id)
    return result


def gap_analysis(db, role, taxonomy: Taxonomy, evidence: Evidence):
    role_skills = list(db.scalars(select(CareerRoleSkill).where(CareerRoleSkill.role_id == role.id)))
    dependencies = prerequisites(db)
    required_ids = {item.skill_id for item in role_skills if item.required}
    dependencies_used = Counter(prerequisite for item in required_ids for prerequisite in dependencies[item])
    results = []
    for requirement in role_skills:
        skill = taxonomy.skills[requirement.skill_id]
        proficiency = evidence.proficiency.get(skill.id) or None
        known = skill.id in evidence.known
        if not requirement.required:
            status = "Optional"
        elif not known:
            status = "Missing"
        elif proficiency is None or proficiency < requirement.level:
            status = "Needs improvement"
        else:
            status = "Matched"
        priority = max(0, (60 if requirement.required else 20) + 6 * requirement.level
                       + 6 * dependencies_used[skill.id] - 6 * (proficiency or 0))
        if status == "Matched":
            priority = 0
        results.append({"id": skill.id, "name": skill.name, "category": skill.category, "difficulty": skill.difficulty,
                        "required": requirement.required, "target": requirement.level, "proficiency": proficiency,
                        "detected": known, "status": status, "priority": priority,
                        "prerequisites": sorted(taxonomy.name(i) for i in dependencies[skill.id])})
    results.sort(key=lambda item: (-item["priority"], item["name"]))
    coverage = round(sum(item["status"] == "Matched" for item in results) * 100 / len(required_ids), 1) if required_ids else None
    return {"role_id": role.id, "role": role.name, "skills": results, "coverage": coverage,
            "has_evidence": bool(evidence.known)}
