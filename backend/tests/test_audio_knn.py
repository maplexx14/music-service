"""Тесты 128d Audio-kNN ретривера и скорера звукового сходства (Этап B)."""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.audio_knn import AudioKNNService
from app.database import Base
from app.identifiers import new_uuid
from app.models import Track


class _FakeRedis:
    def __init__(self):
        self.lists = {}

    def lrange(self, key, start, end):
        return self.lists.get(key, [])[start : end + 1]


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


def test_audio_knn_strict_floor_junk_filter_and_nan_unembedded(sqlite_db, tmp_path: Path):
    # Создаём 128d ортогональные аудио-кластеры
    v_rock = np.zeros(128, dtype=np.float32)
    v_rock[0] = 1.0
    v_rock_near = np.zeros(128, dtype=np.float32)
    v_rock_near[0] = 0.96
    v_rock_near[1] = 0.28
    v_pop = np.zeros(128, dtype=np.float32)
    v_pop[2] = 1.0

    t_seed = Track(id=new_uuid(), title="Seed Song", artist="RockA", duration=210, source="ytmusic", external_id="ak_seed")
    t_good = Track(id=new_uuid(), title="Clean Hit", artist="RockB", duration=200, source="ytmusic", external_id="ak_good")
    t_junk = Track(id=new_uuid(), title="Clean Hit (Slowed + Reverb)", artist="RockC", duration=200, source="ytmusic", external_id="ak_junk")
    t_far = Track(id=new_uuid(), title="Distant Pop", artist="PopX", duration=200, source="ytmusic", external_id="ak_far")
    sqlite_db.add_all([t_seed, t_good, t_junk, t_far])
    sqlite_db.commit()

    npz = tmp_path / "audio_128d.npz"
    np.savez_compressed(
        str(npz),
        item_keys=np.array(["ytmusic:ak_seed", "ytmusic:ak_good", "ytmusic:ak_junk", "ytmusic:ak_far"], dtype=object),
        audio_embs=np.vstack([v_rock, v_rock_near, v_rock_near, v_pop]),
    )

    svc = AudioKNNService(npz_path=npz)
    assert svc.load() and svc.dim == 128

    uid = new_uuid()
    r = _FakeRedis()
    r.lists[f"rec:user:recent_pos:{uid}"] = ["ytmusic:ak_seed"]

    tracks, sims = svc.retrieve_clean_tracks(
        sqlite_db,
        uid,
        limit=10,
        min_cos=0.65,
        exclude_ids={t_seed.id},
        redis_client=r,
    )
    # Должен вернуться ТОЛЬКО t_good (t_junk отрезан _JUNK_VERSION_RE, t_far ниже min_cos=0.65!)
    assert [t.external_id for t in tracks] == ["ak_good"]
    assert sims["ytmusic:ak_good"] > 0.90

    # Несмещённый скоринг для DER v2: трек без эмбеддинга получает NaN (не 0.0)
    feats = svc.score_candidates_audio(uid, ["ytmusic:ak_good", "ytmusic:unembedded_radio"], redis_client=r)
    assert not math.isnan(feats["ytmusic:ak_good"]["audio_sim_pos_z"])
    assert math.isnan(feats["ytmusic:unembedded_radio"]["audio_sim_pos_z"])


def test_load_audio_embeddings_unwhitens_and_scores_session_vibe(tmp_path: Path):
    from app.audio_knn import load_audio_embeddings_128d

    # Synthetic PCA projection where PC0 had 10x larger natural variance than PC3
    # (so whitening amplified PC3 by 10x).
    proj = np.zeros((4, 4), dtype=np.float32)
    proj[0, 0] = 1.0
    proj[1, 1] = 2.0
    proj[2, 2] = 5.0
    proj[3, 3] = 10.0

    # Two tracks matching on PC0 (main musical axis) and differing on noisy PC3.
    v_a = np.array([0.7, 0.0, 0.0, 0.7], dtype=np.float32)
    v_b = np.array([0.7, 0.0, 0.0, -0.7], dtype=np.float32)
    v_neg = np.array([0.0, 1.0, 0.0, 0.0], dtype=np.float32)
    npz = tmp_path / "whitened_4d.npz"
    np.savez_compressed(
        str(npz),
        item_keys=np.array(["a", "b", "neg"], dtype=object),
        audio_embs=np.vstack([v_a, v_b, v_neg]),
        pca_proj=proj,
    )
    keys, mat, pos_c, neg_c, unwhitened = load_audio_embeddings_128d(npz)
    assert unwhitened is True
    assert pos_c == 0.44 and neg_c == 0.39
    assert float(np.dot(mat[0], mat[1])) > 0.90  # PC0 dominates after un-whitening

    svc = AudioKNNService(npz_path=npz)
    assert svc.load() and svc._unwhitened is True
    vibe = svc.score_session_vibe(["a", "b", "neg", "missing"], pos_keys=["a"], neg_keys=["neg"])
    assert "missing" not in vibe
    assert vibe["b"][0] > 0.85 and vibe["b"][1] == 0.0
    assert vibe["neg"][1] > 0.85


def test_retrieve_clean_tracks_filters_allowed_genres_with_list_tags(sqlite_db, tmp_path: Path):
    v = np.zeros(128, dtype=np.float32)
    v[0] = 1.0
    t_seed = Track(id=new_uuid(), title="Seed", artist="RockSeed", duration=200, source="ytmusic", external_id="g_seed")
    t_rock = Track(id=new_uuid(), title="Guitar", artist="RockBand", duration=200, source="ytmusic", external_id="g_rock")
    t_pop = Track(id=new_uuid(), title="Synth", artist="PopBand", duration=200, source="ytmusic", external_id="g_pop")
    sqlite_db.add_all([t_seed, t_rock, t_pop])
    sqlite_db.commit()

    npz = tmp_path / "genre_audio.npz"
    np.savez_compressed(
        str(npz),
        item_keys=np.array(["ytmusic:g_seed", "ytmusic:g_rock", "ytmusic:g_pop"], dtype=object),
        audio_embs=np.vstack([v, v, v]),
    )
    svc = AudioKNNService(npz_path=npz)
    assert svc.load()

    uid = new_uuid()
    r = _FakeRedis()
    r.lists[f"rec:user:recent_pos:{uid}"] = ["ytmusic:g_seed"]
    genre_index = {
        "tracks": {
            "ytmusic:g_rock": [["rock", "alt"], "rock", "artist", 0.9],
            "ytmusic:g_pop": [["pop", "dance-pop"], "pop", "artist", 0.9],
        },
        "artists": {},
    }
    tracks, _sims = svc.retrieve_clean_tracks(
        sqlite_db,
        uid,
        limit=10,
        exclude_ids={t_seed.id},
        allowed_genres={"rock"},
        genre_index=genre_index,
        redis_client=r,
    )
    assert [t.external_id for t in tracks] == ["g_rock"]


def test_retrieve_similar_to_item_filters_seed_and_genre(sqlite_db, tmp_path: Path):
    v_rock = np.zeros(128, dtype=np.float32)
    v_rock[0] = 1.0
    v_near = np.zeros(128, dtype=np.float32)
    v_near[0] = 0.90
    v_near[1] = 0.435

    t_seed = Track(id=new_uuid(), title="Seed Rock", artist="RockSeed", duration=200, source="ytmusic", external_id="sim_seed")
    t_rock = Track(id=new_uuid(), title="Near Rock", artist="RockB", duration=200, source="ytmusic", external_id="sim_rock")
    t_pop = Track(id=new_uuid(), title="Near Pop", artist="PopB", duration=200, source="ytmusic", external_id="sim_pop")
    t_junk = Track(id=new_uuid(), title="Near Rock (Slowed)", artist="RockC", duration=200, source="ytmusic", external_id="sim_junk")
    sqlite_db.add_all([t_seed, t_rock, t_pop, t_junk])
    sqlite_db.commit()

    npz = tmp_path / "sim_audio.npz"
    np.savez_compressed(
        str(npz),
        item_keys=np.array(["ytmusic:sim_seed", "ytmusic:sim_rock", "ytmusic:sim_pop", "ytmusic:sim_junk"], dtype=object),
        audio_embs=np.vstack([v_rock, v_near, v_near, v_near]),
    )
    svc = AudioKNNService(npz_path=npz)
    assert svc.load()

    genre_index = {
        "tracks": {
            "ytmusic:sim_rock": [["rock", "alt"], "rock", "artist", 0.9],
            "ytmusic:sim_pop": [["pop", "dance"], "pop", "artist", 0.9],
        },
        "artists": {},
    }
    tracks, sims = svc.retrieve_similar_to_item(
        sqlite_db,
        "ytmusic:sim_seed",
        limit=10,
        allowed_genres={"rock"},
        genre_index=genre_index,
    )
    assert [t.external_id for t in tracks] == ["sim_rock"]
    assert sims["ytmusic:sim_rock"] > 0.85
