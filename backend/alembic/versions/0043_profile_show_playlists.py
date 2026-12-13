"""Allow hiding playlists on user profile pages."""

import sqlalchemy as sa
from alembic import op


revision = "0043_profile_show_playlists"
down_revision = "0042_profile_widgets"
branch_labels = None
depends_on = None


def upgrade():
    columns = {column["name"] for column in sa.inspect(op.get_bind()).get_columns("users")}
    if "profile_show_playlists" not in columns:
        op.add_column(
            "users",
            sa.Column("profile_show_playlists", sa.Boolean(), nullable=False, server_default=sa.true()),
        )


def downgrade():
    columns = {column["name"] for column in sa.inspect(op.get_bind()).get_columns("users")}
    if "profile_show_playlists" in columns:
        op.drop_column("users", "profile_show_playlists")
