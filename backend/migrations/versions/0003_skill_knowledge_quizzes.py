"""Add optional skill knowledge quizzes."""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "skill_quiz_questions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("skill_id", sa.Integer(), sa.ForeignKey("skills.id", ondelete="CASCADE"), nullable=False),
        sa.Column("prompt", sa.String(300), nullable=False),
        sa.Column("options", sa.JSON(), nullable=False),
        sa.Column("answer", sa.Integer(), nullable=False),
        sa.Column("explanation", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("skill_id", "prompt"),
        sa.CheckConstraint("answer BETWEEN 0 AND 3", name="valid_quiz_answer"),
    )
    op.create_index("ix_skill_quiz_questions_skill_id", "skill_quiz_questions", ["skill_id"])


def downgrade():
    op.drop_index("ix_skill_quiz_questions_skill_id", table_name="skill_quiz_questions")
    op.drop_table("skill_quiz_questions")
