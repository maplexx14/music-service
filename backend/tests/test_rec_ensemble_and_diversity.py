"""Тесты Этапа 1 (счётчики, backfill, write-path, батч-ансамбль) и Этапа 2 (Diversity Reranker)."""
from __future__ import annotations

from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any

import numpy as np
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.diversity import diversity_rerank, primary_artist_key
from app.identifiers import new_uuid
from app.models import (
    Track,
    User,
    rec_item_stats,
    rec_user_profile,
    recommendation_events,
    recommendation_impressions,
)
from app.rec_ensemble import RecEnsembleRanker
from app.rec_features import (
    QuantileNormalizer,
    SESSION_TTL_SECONDS,
    canonical_item_key,
    rank_average_scores,
)
from app.rec_stats import (
    DIRTY_ITEMS_KEY,
    DIRTY_USERS_KEY,
    ITEM_STATS_KEY,
    fetch_batch_features_state,
    flush_dirty_to_postgres,
    record_feedback_event,
    record_impression_session,
    session_redis_key,
    user_redis_key,
)
from scripts.backfill_rec_stats import run_backfill


class FakeRedis:
    """Минимальный in-memory Redis с поддержкой pipeline, TTL, hash и set."""

    def __init__(self) -> None:
        self.kv: dict[str, tuple[str, int | None]] = {}
        self.hashes: dict[str, dict[str, str]] = {}
        self.sets: dict[str, set[str]] = {}
        self.lists: dict[str, list[str]] = {}
        self.pipeline_calls = 0

    def get(self, key: str):
        entry = self.kv.get(key)
        return entry[0] if entry is not None else None

    def set(self, key: str, value: str, ex: int | None = None, nx: bool = False):
        if nx and key in self.kv:
            return False
        self.kv[key] = (str(value), ex)
        return True

    def hget(self, name: str, key: str):
        return self.hashes.get(name, {}).get(key)

    def hmget(self, name: str, keys):
        h = self.hashes.get(name, {})
        return [h.get(k) for k in keys]

    def hset(self, name: str, key: str | None = None, value: str | None = None, mapping: dict | None = None):
        h = self.hashes.setdefault(name, {})
        if mapping:
            for k, v in mapping.items():
                h[str(k)] = str(v)
        elif key is not None:
            h[str(key)] = str(value)
        return 1

    def sadd(self, name: str, *values):
        s = self.sets.setdefault(name, set())
        for v in values:
            s.add(str(v))
        return len(values)

    def srem(self, name: str, *values):
        s = self.sets.get(name)
        if not s:
            return 0
        removed = 0
        for v in values:
            sv = str(v)
            if sv in s:
                s.remove(sv)
                removed += 1
        return removed

    def smembers(self, name: str):
        return set(self.sets.get(name, set()))

    def delete(self, *names):
        for n in names:
            self.kv.pop(n, None)
            self.sets.pop(n, None)
            self.lists.pop(n, None)
        return len(names)

    def incr(self, name: str, amount: int = 1):
        entry = self.kv.get(name)
        cur = int(entry[0]) if entry is not None else 0
        new_val = cur + amount
        self.kv[name] = (str(new_val), entry[1] if entry is not None else None)
        return new_val

    def spop(self, name: str, count: int = 1):
        s = self.sets.get(name)
        if not s:
            return []
        out = []
        for _ in range(min(count, len(s))):
            out.append(s.pop())
        return out

    def lpush(self, name: str, value: str):
        lst = self.lists.setdefault(name, [])
        lst.insert(0, str(value))
        return len(lst)

    def ltrim(self, name: str, start: int, end: int):
        if name in self.lists:
            self.lists[name] = self.lists[name][start : end + 1]
        return True

    def lrange(self, name: str, start: int, end: int):
        return self.lists.get(name, [])[start : end + 1]

    def lrem(self, name: str, count: int, value: str):
        if name in self.lists:
            val = str(value)
            self.lists[name] = [x for x in self.lists[name] if x != val]
        return 1

    def expire(self, name: str, ttl: int):
        return True

    def pipeline(self, transaction: bool = False):
        self.pipeline_calls += 1
        return _FakePipeline(self)


class _FakePipeline:
    def __init__(self, redis: FakeRedis) -> None:
        self.r = redis
        self.ops: list[tuple] = []

    def get(self, key: str):
        self.ops.append(("get", (key,), {}))
        return self

    def set(self, key: str, value: str, ex: int | None = None):
        self.ops.append(("set", (key, value), {"ex": ex}))
        return self

    def hget(self, name: str, key: str):
        self.ops.append(("hget", (name, key), {}))
        return self

    def hmget(self, name: str, keys):
        self.ops.append(("hmget", (name, list(keys)), {}))
        return self

    def hset(self, name: str, key: str, value: str):
        self.ops.append(("hset", (name, key, value), {}))
        return self

    def sadd(self, name: str, *values):
        self.ops.append(("sadd", (name, *values), {}))
        return self

    def lpush(self, name: str, value: str):
        self.ops.append(("lpush", (name, value), {}))
        return self

    def ltrim(self, name: str, start: int, end: int):
        self.ops.append(("ltrim", (name, start, end), {}))
        return self

    def lrem(self, name: str, count: int, value: str):
        self.ops.append(("lrem", (name, count, value), {}))
        return self

    def srem(self, name: str, *values):
        self.ops.append(("srem", (name, *values), {}))
        return self

    def delete(self, *names):
        self.ops.append(("delete", names, {}))
        return self

    def expire(self, name: str, ttl: int):
        self.ops.append(("expire", (name, ttl), {}))
        return self

    def execute(self):
        return [getattr(self.r, fn)(*args, **kwargs) for fn, args, kwargs in self.ops]


@pytest.fixture()
def sqlite_db():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
        engine.dispose()


def test_rank_average_weights_070_030():
    cb = np.array([0.1, 0.9, 0.5])
    nn = np.array([0.9, 0.1, 0.5])
    # r_cb = [0.0, 1.0, 0.5], r_nn = [1.0, 0.0, 0.5]
    out = rank_average_scores(cb, nn, w_cb=0.70, w_nn=0.30)
    assert np.allclose(out, [0.30, 0.70, 0.50])


def test_write_path_session_ttl_and_idempotent_feedback_flush(sqlite_db):
    redis = FakeRedis()
    uid = new_uuid()
    sqlite_db.add(User(id=uid, username="u1", email="u1@example.com", hashed_password="x"))
    sqlite_db.commit()

    # 1. Показ обновляет rec:sess:{sess_key} с TTL 2 часа
    s1 = record_impression_session(uid, step_inc=1, now_ts=1000.0, client=redis)
    assert s1["step"] == 1
    assert redis.kv[session_redis_key(uid)][1] == SESSION_TTL_SECONDS

    s2 = record_impression_session(uid, step_inc=1, now_ts=1030.0, client=redis)
    assert s2["step"] == 2

    # 2. Парный skip + listen(0.04) по одному request_id НЕ дублирует счётчик
    changed1 = record_feedback_event(
        user_id=uid,
        event_type="skip",
        value=0.04,
        source="ytmusic",
        external_id="vid_1",
        artist="Artist A",
        title="Song 1",
        genre="Rock",
        origin="radio",
        request_id="req_1",
        db=sqlite_db,
        client=redis,
    )
    changed2 = record_feedback_event(
        user_id=uid,
        event_type="listen",
        value=0.04,
        source="ytmusic",
        external_id="vid_1",
        artist="Artist A",
        title="Song 1",
        genre="Rock",
        origin="radio",
        request_id="req_1",
        db=sqlite_db,
        client=redis,
    )
    assert changed1 is True
    assert changed2 is False

    # 3. Следующий трек — лайк -> сдвигаются prev_target_1/2
    changed3 = record_feedback_event(
        user_id=uid,
        event_type="like",
        source="ytmusic",
        external_id="vid_2",
        artist="Artist B",
        title="Song 2",
        genre="Pop",
        origin="favorite",
        request_id="req_2",
        db=sqlite_db,
        client=redis,
    )
    assert changed3 is True

    prof = json.loads(redis.get(user_redis_key(uid)))
    assert prof["u"] == [2, 1.0]
    assert prof["ua"]["artist a"] == [1, 0.0]
    assert prof["ua"]["artist b"] == [1, 1.0]
    assert prof["uo"]["radio"] == [1, 0.0]
    assert prof["uo"]["favorite"] == [1, 1.0]
    assert prof["ug"]["Rock"] == [1, 0.0]
    assert prof["ug"]["Pop"] == [1, 1.0]
    assert prof["prev_target_1"] == 1.0
    assert prof["prev_target_2"] == 0.0
    assert redis.hget(ITEM_STATS_KEY, "ytmusic:vid_1") == "1:0.0"
    assert redis.hget(ITEM_STATS_KEY, "ytmusic:vid_2") == "1:1.0"
    assert uid in redis.sets[DIRTY_USERS_KEY]
    assert "ytmusic:vid_1" in redis.sets[DIRTY_ITEMS_KEY]

    # 4. Батч-сброс в Postgres (rec_user_profile + rec_item_stats)
    flushed = flush_dirty_to_postgres(sqlite_db, client=redis)
    assert flushed == {"users": 1, "items": 2}

    pg_items = dict(
        sqlite_db.execute(select(rec_item_stats.c.item_key, rec_item_stats.c.pos_sum)).all()
    )
    assert pg_items == {"ytmusic:vid_1": 0.0, "ytmusic:vid_2": 1.0}
    pg_prof = sqlite_db.execute(
        select(rec_user_profile.c.data).where(rec_user_profile.c.user_id == uid)
    ).scalar_one()
    assert pg_prof["u"] == [2, 1.0]
    assert pg_prof["prev_target_1"] == 1.0


def test_backfill_populates_postgres_and_warms_redis(sqlite_db):
    redis = FakeRedis()
    uid = new_uuid()
    tid = new_uuid()
    sqlite_db.add(User(id=uid, username="bf", email="bf@example.com", hashed_password="x"))
    sqlite_db.add(
        Track(
            id=tid,
            title="Track X",
            artist="Artist X",
            duration=200,
            source="ytmusic",
            external_id="ext_x",
            genre="Electronic",
        )
    )
    now = datetime.now(timezone.utc)
    sqlite_db.execute(
        recommendation_impressions.insert().values(
            user_id=uid,
            track_id=tid,
            source="ytmusic",
            external_id="ext_x",
            title="Track X",
            artist="Artist X",
            surface="flow",
            position=0,
            score=1.5,
            request_id="r_bf_1",
            shown_at=now,
            features={"origin": "radio", "novel": True},
        )
    )
    sqlite_db.execute(
        recommendation_events.insert().values(
            user_id=uid,
            track_id=tid,
            source="ytmusic",
            external_id="ext_x",
            event_type="like",
            request_id="r_bf_1",
            occurred_at=now,
        )
    )
    sqlite_db.commit()

    stats = run_backfill(sqlite_db, warm_redis=True, redis_client=redis)
    assert stats["labeled_impressions"] == 1
    assert stats["pg_items"] == 1
    assert stats["pg_users"] == 1
    assert stats["redis_items"] == 1
    assert stats["redis_users"] == 1

    from app.rec_stats import get_recent_positive_items
    expected = [canonical_item_key(source="ytmusic", external_id="ext_x")]
    assert get_recent_positive_items(uid, client=redis) == expected
    run_backfill(sqlite_db, warm_redis=True, redis_client=redis)
    assert get_recent_positive_items(uid, client=redis) == expected

    # Проверяем прогретый Redis одним pipeline-чтением
    before_pipes = redis.pipeline_calls
    prof, _step, _dt, items = fetch_batch_features_state(
        uid, [canonical_item_key(source="ytmusic", external_id="ext_x")], client=redis
    )
    assert redis.pipeline_calls == before_pipes + 1
    assert prof["u"] == [1, 1.0]
    assert prof["ug"]["Electronic"] == [1, 1.0]
    assert items == [(1, 1.0)]


def test_real_ensemble_models_single_pipeline_batch_inference():
    models_dir = Path(__file__).resolve().parents[1] / "models"
    ranker = RecEnsembleRanker(models_dir=models_dir, threads=2)
    assert ranker.load_and_warmup(), ranker._load_error

    redis = FakeRedis()
    cands = [
        {
            "track_id": None,
            "source": "ytmusic",
            "external_id": f"id_{i}",
            "artist": f"Artist {i % 15}",
            "title": f"Song {i}",
            "genre": "Rock" if i % 2 == 0 else "unknown",
            "duration": 180 + i,
            "features": {
                "origin": "favorite" if i % 3 == 0 else "radio",
                "novel": bool(i % 3 != 0),
                "hit": i % 4 == 0,
                "components": {"affinity": 0.2 * (i % 6), "popularity": 0.25, "source": 0.1404},
            },
        }
        for i in range(150)
    ]
    res = ranker.score_candidates_batch(user_id="user_test", candidates=cands, redis_client=redis)
    assert res is not None
    assert redis.pipeline_calls == 1  # Все 150 кандидатов забраны ОДНИМ Redis pipeline
    assert len(res.scores) == 150
    assert all(0.0 <= s <= 1.0 for s in res.scores)
    # Защита от регрессии: CatBoost не должен возвращать константу из-за несовпадения имён фич
    assert len({round(x, 4) for x in res.cb_scores}) > 5
    assert len({round(x, 4) for x in res.nn_scores}) > 5
    assert all(c == 0 for c in res.ua_prev_cnt)
    assert all(c == 0 for c in res.item_prev_cnt)


def test_diversity_rerank_stage2_spacing_penalty_and_exploration_quota():
    # 20 кандидатов от 6 знакомых артистов (высокий скор) + 8 свежих новинок (чуть ниже скор)
    items: list[dict[str, Any]] = []
    for i in range(18):
        artist = f"FamArtist_{i % 6}"
        items.append(
            {
                "id": f"fam_{i}",
                "artist": artist,
                "score": 0.95 - 0.01 * i,
                "ua_prev_cnt": 5,
                "item_prev_cnt": 3,
            }
        )
    for j in range(8):
        items.append(
            {
                "id": f"new_{j}",
                "artist": f"FreshArtist_{j}",
                "score": 0.60 - 0.01 * j,
                "ua_prev_cnt": 0,
                "item_prev_cnt": 0,
            }
        )

    reranked = diversity_rerank(
        items,
        score_of=lambda x: x["score"],
        artist_of=lambda x: x["artist"],
        is_exploration=lambda x: x["ua_prev_cnt"] == 0 or x["item_prev_cnt"] == 0,
        min_artist_gap=5,
        repeat_penalty=0.12,
        exploration_every=4,
        previous_artists=["FamArtist_0"],  # на стыке прошлой порции
        limit=20,
    )

    assert len(reranked) == 20
    # 1. Стык с прошлой порцией: FamArtist_0 не должен встать в слоты 0..3
    for idx in range(4):
        assert primary_artist_key(reranked[idx]["artist"]) != "famartist_0"

    # 2. Окно разнесения артистов: один и тот же артист не ближе 5 треков
    seen_pos: dict[str, int] = {}
    for pos, item in enumerate(reranked):
        akey = primary_artist_key(item["artist"])
        if akey in seen_pos:
            assert pos - seen_pos[akey] >= 5, f"{akey} repeated at {seen_pos[akey]} and {pos}"
        seen_pos[akey] = pos

    # 3. Жёсткая квота на новизну (25% — каждый 4-й слот: 3, 7, 11, 15, 19)
    exp_slots = [3, 7, 11, 15, 19]
    for slot in exp_slots:
        assert reranked[slot]["ua_prev_cnt"] == 0 or reranked[slot]["item_prev_cnt"] == 0

    # 4. Доля уникальных артистов в топ-20 заметно выше, чем без Diversity Reranker
    unique_before = len({primary_artist_key(x["artist"]) for x in items[:20]})
    unique_after = len({primary_artist_key(x["artist"]) for x in reranked})
    assert unique_after > unique_before


def test_rollout_shadow_mode_and_founder_active(monkeypatch):
    from app.rec_rollout import rec_v2_mode_for_user

    monkeypatch.setenv("REC_V2_MODE", "shadow")
    monkeypatch.setenv("REC_V2_ACTIVE_USERNAMES", "founder")
    monkeypatch.setenv("REC_V2_ACTIVE_USERS", "1")

    assert rec_v2_mode_for_user("38eea6ea-298e-44b5-a047-de0a0505c19f", "founder") == "active"
    assert rec_v2_mode_for_user("1", "someone") == "active"
    assert rec_v2_mode_for_user("99999999-0000-0000-0000-000000000001", "regular_user") == "shadow"

    monkeypatch.setenv("REC_V2_MODE", "off")
    assert rec_v2_mode_for_user("1", "founder") == "off"

