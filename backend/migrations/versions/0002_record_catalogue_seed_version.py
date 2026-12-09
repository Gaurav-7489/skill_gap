"""Record catalogue seed version."""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "seed_stamps",
        sa.Column("version", sa.String(length=50), primary_key=True),
        sa.Column("applied_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade():
    op.drop_table("seed_stamps")
