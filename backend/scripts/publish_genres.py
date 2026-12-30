"""Import genre annotations into an isolated PostgreSQL relation. Run with labels.json on stdin."""
import json
import sys
from sqlalchemy import text
from app.database import SessionLocal

DDL = """
CREATE TABLE IF NOT EXISTS track_genres_v1 (
    track_id uuid PRIMARY KEY REFERENCES tracks(id) ON DELETE CASCADE,
    family text NOT NULL,
    tags jsonb NOT NULL,
    detail text NOT NULL,
    source text NOT NULL,
    confidence real NOT NULL CHECK (confidence BETWEEN 0 AND 1),
    annotated_at timestamptz NOT NULL DEFAULT now()
)
"""
INSERT = """
INSERT INTO track_genres_v1(track_id,family,tags,detail,source,confidence)
SELECT t.id, y.value->0->>0, y.value->0, y.value->>1, y.value->>2, (y.value->>3)::real
FROM jsonb_each(CAST(:payload AS jsonb)) y JOIN tracks t ON t.id=CAST(y.key AS uuid)
ON CONFLICT(track_id) DO NOTHING
"""


def publish(labels):
    if not labels or any(not row[0] or not row[0][0] or not 0 < row[3] <= 1 for row in labels.values()):
        raise ValueError('invalid label set')
    with SessionLocal() as db, db.begin():
        db.execute(text("SET LOCAL lock_timeout='2s'"))
        db.execute(text("SET LOCAL statement_timeout='30s'"))
        db.execute(text(DDL))
        items = list(labels.items())
        added = 0
        for start in range(0,len(items),3000):
            added += db.execute(text(INSERT),{'payload':json.dumps(dict(items[start:start+3000]))}).rowcount
        print('inserted',added)
        print('catalog, labelled, higher confidence', db.execute(text("""
            SELECT count(*), count(g.track_id),count(*) FILTER(WHERE g.confidence>=0.65)
            FROM tracks t LEFT JOIN track_genres_v1 g ON g.track_id=t.id""")).one())
        print(db.execute(text("SELECT source,count(*) FROM track_genres_v1 GROUP BY source")).all())


if __name__ == '__main__':
    publish(json.load(sys.stdin))
