import re
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import Skill, SkillAlias


@dataclass(frozen=True)
class Taxonomy:
    skills: dict[int, Skill]
    aliases: dict[str, int]

    @classmethod
    def load(cls, db: Session):
        skills = {skill.id: skill for skill in db.scalars(select(Skill))}
        aliases = {skill.name.casefold(): skill.id for skill in skills.values()}
        aliases.update((entry.alias.casefold(), entry.skill_id) for entry in db.scalars(select(SkillAlias)))
        return cls(skills, aliases)

    def name(self, skill_id: int):
        return self.skills[skill_id].name

    def find(self, text: str) -> set[int]:
        if not self.aliases or not text:
            return set()
        text = text.replace("–", "-").replace("‑", "-")
        terms = sorted(self.aliases, key=len, reverse=True)
        patterns = [rf"(?-i:{re.escape(term.upper())})" if term in {"c", "r", "js", "ts", "go", "bi", "ml", "dl", "qa", "iam"}
                    else re.escape(term) for term in terms]
        pattern = re.compile(r"(?<![\w+#])(?:" + "|".join(patterns) + r")(?![\w+#]|\.[A-Za-z])", re.IGNORECASE)
        return {self.aliases[match.group().casefold()] for match in pattern.finditer(text)}
