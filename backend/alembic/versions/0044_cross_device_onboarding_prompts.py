"""Persist one-time unboxing and profile setup flags per user across devices."""

import sqlalchemy as sa
from alembic import op


revision = "0044_onboarding_flags"
down_revision = "0043_profile_show_playlists"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    columns = {column["name"] for column in sa.inspect(bind).get_columns("users")}
    if "player_unboxing_seen" not in columns:
        op.add_column(
            "users",
            sa.Column("player_unboxing_seen", sa.Boolean(), nullable=False, server_default=sa.false()),
        )
        # Accounts created after unboxing rollout already saw it during setup.
        op.execute(
            sa.text(
                "UPDATE users SET player_unboxing_seen = TRUE "
                "WHERE player_setup_completed = TRUE AND created_at >= '2026-11-21T00:00:00Z'"
            )
        )
    if "profile_setup_seen" not in columns:
        op.add_column(
            "users",
            sa.Column("profile_setup_seen", sa.Boolean(), nullable=False, server_default=sa.false()),
        )
        # Accounts created after profile step rollout already saw tag/avatar in /onboarding.
        op.execute(
            sa.text(
                "UPDATE users SET profile_setup_seen = TRUE "
                "WHERE onboarding_completed = TRUE AND created_at >= '2026-12-13T00:00:00Z'"
            )
        )


def downgrade():
    columns = {column["name"] for column in sa.inspect(op.get_bind()).get_columns("users")}
    if "profile_setup_seen" in columns:
        op.drop_column("users", "profile_setup_seen")
    if "player_unboxing_seen" in columns:
        op.drop_column("users", "player_unboxing_seen")
