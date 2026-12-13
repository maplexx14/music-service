"""Customizable public user profile fields."""

import sqlalchemy as sa
from alembic import op


revision = "0041_user_profiles"
down_revision = "0040_reply_notifications"
branch_labels = None
depends_on = None


def upgrade():
    columns = {column["name"] for column in sa.inspect(op.get_bind()).get_columns("users")}
    if "banner_url" not in columns:
        op.add_column("users", sa.Column("banner_url", sa.String(), nullable=True))
    if "bio" not in columns:
        op.add_column("users", sa.Column("bio", sa.Text(), nullable=True))
    if "profile_accent" not in columns:
        op.add_column(
            "users",
            sa.Column("profile_accent", sa.String(length=7), nullable=False, server_default="#ff2d55"),
        )
    if "profile_show_likes" not in columns:
        op.add_column(
            "users",
            sa.Column("profile_show_likes", sa.Boolean(), nullable=False, server_default=sa.true()),
        )


def downgrade():
    op.drop_column("users", "profile_show_likes")
    op.drop_column("users", "profile_accent")
    op.drop_column("users", "bio")
    op.drop_column("users", "banner_url")
