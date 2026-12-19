"""Enable pgvector extension (when available) and create track_embeddings table with HNSW index."""

import sqlalchemy as sa
from alembic import op


revision = "0046_pgvector_embeddings"
down_revision = "0045_rec_stats_tables"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name
    existing = set(sa.inspect(bind).get_table_names())

    if dialect == "postgresql":
        has_vector = bool(
            bind.execute(
                sa.text("SELECT 1 FROM pg_available_extensions WHERE name = 'vector'")
            ).scalar()
        )
        if has_vector:
            op.execute(sa.text("CREATE EXTENSION IF NOT EXISTS vector"))
            if "track_embeddings" not in existing:
                op.execute(
                    sa.text(
                        """
                        CREATE TABLE track_embeddings (
                            item_key TEXT PRIMARY KEY,
                            emb vector(64) NOT NULL,
                            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                        )
                        """
                    )
                )
            op.execute(
                sa.text(
                    """
                    CREATE INDEX IF NOT EXISTS ix_track_embeddings_emb_hnsw
                    ON track_embeddings
                    USING hnsw (emb vector_cosine_ops)
                    """
                )
            )
            return

    # Fallback для SQLite-тестов и rolling-upgrade до перезапуска контейнера Postgres на pgvector/pgvector:pg15.
    # После перезапуска Postgres `app.two_tower.ensure_pgvector_schema()` бесшовно конвертирует emb в vector(64) + HNSW.
    if "track_embeddings" not in existing:
        op.create_table(
            "track_embeddings",
            sa.Column("item_key", sa.Text(), primary_key=True, nullable=False),
            sa.Column("emb", sa.Text(), nullable=False),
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
    if "track_embeddings" in existing:
        op.drop_table("track_embeddings")
