"""Customizable user profile widgets."""

import sqlalchemy as sa
from alembic import op


revision = "0042_profile_widgets"
down_revision = "0041_user_profiles"
branch_labels = None
depends_on = None


def upgrade():
    columns = {column["name"] for column in sa.inspect(op.get_bind()).get_columns("users")}
    if "profile_widgets" not in columns:
        op.add_column(
            "users",
            sa.Column("profile_widgets", sa.JSON(), nullable=False, server_default="[]"),
        )


def downgrade():
    columns = {column["name"] for column in sa.inspect(op.get_bind()).get_columns("users")}
    if "profile_widgets" in columns:
        op.drop_column("users", "profile_widgets")
