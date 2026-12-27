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
