"""Track unread developer replies."""
import sqlalchemy as sa
from alembic import op

revision = "0040_reply_notifications"
down_revision = "0039_developer_message_replies"
branch_labels = None
depends_on = None


def upgrade():
    columns = {column["name"] for column in sa.inspect(op.get_bind()).get_columns("developer_message_replies")}
    if "is_read" not in columns:
        op.add_column("developer_message_replies", sa.Column("is_read", sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade():
    op.drop_column("developer_message_replies", "is_read")
