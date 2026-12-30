"""Small read-only genre index and incremental catalog annotations."""
from functools import lru_cache
import json
import logging
import re
import sqlite3
import threading
import time

from sqlalchemy import text
from app.rec_features import canonical_item_key

logger = logging.getLogger(__name__)


class Index:
    def __init__(self, path):
        self.uri = path.resolve().as_uri() + '?mode=ro&immutable=1'
        self.local = threading.local()
        self.delta = {}
        self.next_refresh = 0.
        self.lock = threading.Lock()
        if self.conn().execute("PRAGMA user_version").fetchone()[0] != 1:
            raise ValueError("Invalid genre snapshot")

    def conn(self):
        if not hasattr(self.local, 'db'):
            self.local.db = sqlite3.connect(self.uri, uri=True)
            self.local.db.execute('PRAGMA cache_size=-256')
        return self.local.db

    @lru_cache(maxsize=16000)
    def lookup(self, kind, key):
        row = self.conn().execute("SELECT data FROM labels WHERE kind=? AND key=?", (kind,key)).fetchone()
        return json.loads(row[0]) if row else None

    def refresh(self):
        if time.monotonic() < self.next_refresh or not self.lock.acquire(False):
            return
        try:
            self.next_refresh = time.monotonic() + 60
            from app.database import SessionLocal
            with SessionLocal() as db:
                db.execute(text("SET LOCAL statement_timeout='2s'"))
                rows = db.execute(text("""
                    SELECT t.id,t.source,t.external_id,g.tags,g.detail,g.source,g.confidence
                    FROM track_genres_v1 g JOIN tracks t ON t.id=g.track_id
                    WHERE g.annotated_at > (SELECT min(annotated_at) FROM track_genres_v1)
                      AND g.confidence>=0.65
                """))
                self.delta = {canonical_item_key(track_id=i,source=s,external_id=e):[tags,d,src,c]
                              for i,s,e,tags,d,src,c in rows}
        except Exception:
            logger.warning("genre delta refresh failed", exc_info=True)
        finally:
            self.lock.release()

    def estimate(self, artist, title, album, genre):
        from app.genre_policy import artist_name
        from scripts.build_genres import family
        import numpy as np
        g = family(genre or '')
        if g:
            return [[g],genre,'catalog',.95]
        info = self.lookup('artists', artist_name(artist))
        if info:
            return info
        g = family(title or '')
        if g:
            return [[g],g,'title',.45]
        names = self.lookup('meta','names')
        scores = np.zeros(len(names))
        words = re.findall(r'\w+', ' '.join((artist or '',title or '',album or '')).lower()[:1000])
        terms = {w for w in words if len(w)>2}
        terms.update('~'+w[j:j+3] for w in words for j in range(len(w)-2))
        for term in sorted(terms):
            row = self.conn().execute("SELECT weights FROM terms WHERE key=?", (term,)).fetchone()
            if row:
                scores += np.frombuffer(row[0], dtype='<f4')
        if not scores.any():
            return [['unknown'],'unknown','no_signal',.01]
        g = names[int(scores.argmax())]
        return [[g],g,'text_estimate',.1]


def fill_missing():
    from app.database import SessionLocal
    from app.genre_policy import load_index
    from scripts.publish_genres import INSERT
    index = load_index()
    with SessionLocal() as db, db.begin():
        db.execute(text("SET LOCAL lock_timeout='2s'"))
        db.execute(text("SET LOCAL statement_timeout='10s'"))
        rows = db.execute(text("""
            SELECT t.id,t.artist,t.title,t.album,t.genre FROM tracks t
            LEFT JOIN track_genres_v1 g ON g.track_id=t.id WHERE g.track_id IS NULL
            ORDER BY t.created_at,t.id LIMIT 250
        """))
        labels = {str(tid):index.estimate(a,t,b,g) for tid,a,t,b,g in rows}
        if not labels:
            return 0
        return db.execute(text(INSERT), {'payload':json.dumps(labels)}).rowcount
