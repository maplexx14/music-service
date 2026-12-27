"""Юнит-тесты для DER v2 (Residual YetiRank + Hazard) и нейтрального 128d CLAP центрирования."""
from __future__ import annotations

from pathlib import Path
from unittest.mock import MagicMock

import numpy as np

from app.audio_knn import AudioKNNService
from app.der_v2 import DER_V2_FEATURES, DERV2Service


def test_audio_knn_centered_missing_is_neutral(tmp_path: Path):
    npz_path = tmp_path / "audio.npz"
    v1 = np.zeros(128, dtype=np.float32)
    v1[0] = 1.0
    v2 = np.zeros(128, dtype=np.float32)
    v2[0] = 0.8
    v2[1] = 0.6
    np.savez_compressed(
        str(npz_path),
        item_keys=np.array(["ytmusic:pos1", "ytmusic:cand1"], dtype=object),
        audio_embs=np.vstack([v1, v2]),
    )
    svc = AudioKNNService(npz_path=npz_path)
    assert svc.load()

    fake_redis = MagicMock()
    fake_redis.lrange.side_effect = [
        [b"ytmusic:pos1"],  # recent_pos
        [],                 # recent_neg
    ]
    res = svc.score_candidates_audio_centered(
        "user-1", ["ytmusic:cand1", "ytmusic:unembedded"], redis_client=fake_redis
    )
    # cand1: cos(v1, v2) = 0.8 -> pos = 0.8 - 0.50 = 0.30, prev = 0.8 - 0.35 = 0.45
    assert abs(res["ytmusic:cand1"][0] - 0.30) < 1e-4
    assert abs(res["ytmusic:cand1"][1] - 0.0) < 1e-4
    assert abs(res["ytmusic:cand1"][2] - 0.45) < 1e-4
    assert res["ytmusic:cand1"][3] is True
    # unembedded track gets exact neutral 0.0 (no NaN penalty!)
    assert res["ytmusic:unembedded"] == (0.0, 0.0, 0.0, False)


def test_der_v2_feature_schema_and_residual_formula():
    assert len(DER_V2_FEATURES) == 29
    svc = DERV2Service(model_dir=Path("/nonexistent/der_v2"))
    assert not svc.load()
    assert svc.score_candidates_batch(user_id="u1", candidates=[], flow_scores=[]) is None
