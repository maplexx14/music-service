"""Create rec_item_stats and rec_user_profile counter tables for recommendation ensemble."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql


revision = "0045_rec_stats_tables"
down_revision = "0044_onboarding_flags"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    existing = set(sa.inspect(bind).get_table_names())
    json_type = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")

    if "rec_item_stats" not in existing:
        op.create_table(
            "rec_item_stats",
            sa.Column("item_key", sa.Text(), primary_key=True, nullable=False),
            sa.Column("cnt", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("pos_sum", sa.Float(), nullable=False, server_default="0"),
            sa.Column(
                "updated_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.func.now(),
            ),
        )

    if "rec_user_profile" not in existing:
        op.create_table(
            "rec_user_profile",
            sa.Column(
                "user_id",
                sa.Uuid(as_uuid=False),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                primary_key=True,
                nullable=False,
            ),
            sa.Column(
                "data",
                json_type,
                nullable=False,
                server_default=sa.text("'{}'::jsonb") if bind.dialect.name == "postgresql" else "{}",
            ),
            sa.Column(
                "updated_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.func.now(),
            ),
        )


def downgrade() -> None:
    bind = op.get_bind()
    existing = set(sa.inspect(bind).get_table_names())
    if "rec_user_profile" in existing:
        op.drop_table("rec_user_profile")
    if "rec_item_stats" in existing:
        op.drop_table("rec_item_stats")
