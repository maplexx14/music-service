"""Store developer replies to user feedback."""
import sqlalchemy as sa
from alembic import op

revision = "0039_developer_message_replies"
down_revision = "0038_player_setup"
branch_labels = None
depends_on = None


def upgrade():
    # Local startup can create new model tables before Alembic runs.
    if "developer_message_replies" in sa.inspect(op.get_bind()).get_table_names():
        return
    op.create_table(
        "developer_message_replies",
        sa.Column("id", sa.Uuid(as_uuid=False), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("message_id", sa.Uuid(as_uuid=False), sa.ForeignKey("developer_messages.id", ondelete="CASCADE"), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_developer_message_replies_message_id", "developer_message_replies", ["message_id"])


def downgrade():
    op.drop_table("developer_message_replies")
