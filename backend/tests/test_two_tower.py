"""Тесты Этапа 3: Two-Tower ONNX (<1 мс UserTower), динамическая индексация и retrieval."""
from __future__ import annotations

from pathlib import Path
import time

import numpy as np
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.identifiers import new_uuid
from app.models import Track, track_embeddings
from app.two_tower import (
    TwoTowerService,
    sync_npz_to_pgvector,
    upsert_track_embedding,
)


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


def test_two_tower_user_tower_latency_and_dynamic_item_indexing(sqlite_db):
    models_dir = Path(__file__).resolve().parents[1] / "models"
    svc = TwoTowerService(models_dir=models_dir, threads=2)
    assert svc.load_and_warmup(), svc._load_error
    assert svc.emb_dim == 64
    assert len(svc.user_map) > 0

    known_user = next(iter(svc.user_map.keys()))

    # 1. UserTower ONNX latency (< 5 мс на CPU, в среднем < 1 мс)
    t0 = time.perf_counter()
    for _ in range(20):
        u_vec = svc.encode_user(known_user)
    avg_ms = (time.perf_counter() - t0) * 1000.0 / 20.0
    assert u_vec is not None and u_vec.shape == (64,)
    assert abs(float(np.linalg.norm(u_vec)) - 1.0) < 1e-3
    assert avg_ms < 5.0, f"UserTower too slow: {avg_ms:.2f} ms"

    # 2. Динамическое пополнение каталога: новый трек с item_idx=0 через two_tower_item.onnx
    tracks = []
    for i in range(5):
        t = Track(
            id=new_uuid(),
            title=f"Fresh Track {i}",
            artist=f"Fresh Artist {i}",
            duration=180 + 10 * i,
            source="ytmusic",
            external_id=f"tt_ext_{i}",
            genre="Rock" if i % 2 == 0 else "Pop",
        )
        sqlite_db.add(t)
        tracks.append(t)
    sqlite_db.commit()

    for t in tracks:
        assert upsert_track_embedding(sqlite_db, t, service=svc, commit=True) is True

    stored = sqlite_db.execute(select(track_embeddings.c.item_key)).scalars().all()
    assert len(stored) == 5

    # 3. Retrieval топ-K кандидатов по UserTower -> track_embeddings -> Track
    retrieved, sims = svc.retrieve_candidate_tracks(
        sqlite_db,
        known_user,
        limit=3,
        exclude_ids={tracks[0].id},
    )
    assert len(retrieved) == 3
    assert all(t.id != tracks[0].id for t in retrieved)
    assert len(sims) == 3
    assert all(-1.01 <= s <= 1.01 for s in sims.values())


def test_sync_npz_subset_to_db(sqlite_db, tmp_path):
    npz_path = tmp_path / "mini_items.npz"
    keys = np.array(["ytmusic:a", "ytmusic:b", "local:123"], dtype=object)
    embs = np.eye(3, 64, dtype=np.float32)
    np.savez_compressed(str(npz_path), item_keys=keys, embeddings=embs)

    count = sync_npz_to_pgvector(sqlite_db, npz_path, batch_size=2)
    assert count == 3
    stored = set(sqlite_db.execute(select(track_embeddings.c.item_key)).scalars().all())
    assert stored == {"ytmusic:a", "ytmusic:b", "local:123"}


def test_stage4_dynamic_user_tower_adapts_immediately_to_session_likes(sqlite_db):
    models_dir = Path(__file__).resolve().parents[1] / "models"
    svc = TwoTowerService(models_dir=models_dir, threads=2)
    assert svc.load_and_warmup(), svc._load_error

    # Холодный пользователь (нет в user_map!) получает динамический вектор сразу после лайка
    cold_user = "cold_session_user_42"
    assert svc.encode_user(cold_user) is None

    t1 = Track(
        id=new_uuid(),
        title="Dark Phonk Drift",
        artist="Phonk Producer",
        duration=150,
        source="ytmusic",
        external_id="dyn_1",
        genre="Electronic",
        acoustic_features={"vector": {"tempo": 0.7, "loudness": 0.9, "dynamics": 0.4, "brightness": 0.3, "bass": 0.95, "zero_crossing": 0.4, "pulse_clarity": 0.9}},
    )
    t2 = Track(
        id=new_uuid(),
        title="Soft Piano",
        artist="Classical Pianist",
        duration=240,
        source="ytmusic",
        external_id="dyn_2",
        genre="Classical",
    )
    sqlite_db.add_all([t1, t2])
    sqlite_db.commit()
    assert upsert_track_embedding(sqlite_db, t1, service=svc, commit=True) is True
    assert upsert_track_embedding(sqlite_db, t2, service=svc, commit=True) is True

    class MiniRedis:
        def __init__(self):
            self.lists = {}
        def lrange(self, k, s, e):
            return self.lists.get(k, [])[s : e + 1]

    r = MiniRedis()
    r.lists[f"rec:user:recent_pos:{cold_user}"] = ["ytmusic:dyn_1"]

    dyn_vec = svc.encode_user_dynamic(sqlite_db, cold_user, redis_client=r)
    assert dyn_vec is not None and dyn_vec.shape == (64,)
    scores = svc.score_candidates_tt(sqlite_db, cold_user, ["ytmusic:dyn_1", "ytmusic:dyn_2"], redis_client=r)
    assert scores["ytmusic:dyn_1"] > scores["ytmusic:dyn_2"]


def test_multi_interest_separates_polar_genres():
    from app.two_tower import _cluster_interest_vectors

    # Два ортогональных кластера (условно классика и рок) + один «шумовой» тест на однородность
    v_classical = np.zeros(64, dtype=np.float32)
    v_classical[0] = 1.0
    v_rock = np.zeros(64, dtype=np.float32)
    v_rock[1] = 1.0
    v_pop = np.zeros(64, dtype=np.float32)
    v_pop[2] = 1.0

    vecs = np.vstack([v_classical, v_rock, v_classical * 0.99 + v_pop * 0.05, v_rock * 0.99 + v_pop * 0.05])
    weights = np.array([1.0, 0.9, 0.8, 0.7], dtype=np.float32)
    clusters = _cluster_interest_vectors(vecs, weights, max_clusters=3, merge_cos=0.72)
    assert len(clusters) == 2

    u_mat = np.vstack([c for c, _w in clusters])
    # И классика, и рок получают высокий max-cosine (~1.0), а поп — около 0
    assert float(np.max(u_mat @ v_classical)) > 0.95
    assert float(np.max(u_mat @ v_rock)) > 0.95
    assert float(np.max(u_mat @ v_pop)) < 0.15

    # Однородный вкус не дробится искусственно
    same = np.vstack([v_rock, v_rock, v_rock])
    one_cluster = _cluster_interest_vectors(same, np.array([1.0, 0.9, 0.8], dtype=np.float32), max_clusters=3)
    assert len(one_cluster) == 1


def test_cold_start_and_session_negative_penalty(sqlite_db):
    from app.models import User
    from app.two_tower import TwoTowerService, upsert_item_vector

    models_dir = Path(__file__).resolve().parents[1] / "models"
    svc = TwoTowerService(models_dir=models_dir, threads=2)
    if not svc.load_and_warmup():
        pytest.skip("Two-Tower ONNX models not present")

    cold_uid = new_uuid()
    user = User(
        id=cold_uid,
        username=f"cold_{cold_uid[:8]}",
        email=f"cold_{cold_uid[:8]}@example.com",
        hashed_password="x",
        preferred_artists=["Metallica", "Linkin Park"],
        preferred_genres=["rock"],
    )
    sqlite_db.add(user)
    sqlite_db.commit()

    class _FakeRedis:
        def __init__(self):
            self.lists = {}

        def lrange(self, key, start, end):
            return self.lists.get(key, [])[start : end + 1]

    r = _FakeRedis()
    interests = svc.encode_user_multi_interest(sqlite_db, cold_uid, redis_client=r)
    assert len(interests) >= 1
    assert interests[0][0].shape == (64,)

    # Проверяем, что недавний скип в сессии снижает tt_score похожего трека
    v_skip = interests[0][0].copy()
    upsert_item_vector(sqlite_db, "ytmusic:neg_test_1", v_skip, commit=True)
    before = svc.score_candidates_tt(sqlite_db, cold_uid, ["ytmusic:neg_test_1"], redis_client=r)["ytmusic:neg_test_1"]
    r.lists[f"rec:user:recent_neg:{cold_uid}"] = ["ytmusic:neg_test_1"]
    after = svc.score_candidates_tt(sqlite_db, cold_uid, ["ytmusic:neg_test_1"], redis_client=r)["ytmusic:neg_test_1"]
    assert after < before - 0.15



