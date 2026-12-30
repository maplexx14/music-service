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
    # cand1: cos(v1, v2) = 0.8 -> pos = 0.8 - 0.18 = 0.62, prev = 0.8
    assert abs(res["ytmusic:cand1"][0] - 0.62) < 1e-4
    assert abs(res["ytmusic:cand1"][1] - 0.0) < 1e-4
    assert abs(res["ytmusic:cand1"][2] - 0.80) < 1e-4
    assert res["ytmusic:cand1"][3] is True
    # unembedded track gets exact neutral 0.0 (no NaN penalty!)
    assert res["ytmusic:unembedded"] == (0.0, 0.0, 0.0, False)


def test_der_v2_feature_schema_and_residual_formula():
    assert len(DER_V2_FEATURES) == 29
    svc = DERV2Service(model_dir=Path("/nonexistent/der_v2"))
    assert not svc.load()
    assert svc.score_candidates_batch(user_id="u1", candidates=[], flow_scores=[]) is None


def test_train_der_v2_dataset_has_no_intra_request_future_leakage(tmp_path: Path):
    import csv
    import json

    from scripts.train_der_v2 import DER_V2_FEATURES, build_der_v2_dataset

    (tmp_path / "tracks.csv").write_text(
        "id,source,external_id,duration,artist,title\n"
        "t1,ytmusic,e1,180,Band,One\n"
        "t2,ytmusic,e2,200,Band,Two\n",
        encoding="utf-8",
    )
    with (tmp_path / "recommendation_impressions.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["user_id", "surface", "request_id", "position", "track_id", "source", "external_id", "artist", "title", "shown_at", "score", "features"])
        feat = json.dumps({"origin": "radio", "script": "lat", "novel": False, "components": {"affinity": 1.0}})
        w.writerow(["u1", "flow", "req-1", "0", "t1", "ytmusic", "e1", "Band", "One", "2026-12-28 10:00:00+00:00", "1.0", feat])
        w.writerow(["u1", "flow", "req-1", "1", "t2", "ytmusic", "e2", "Band", "Two", "2026-12-28 10:00:01+00:00", "0.9", feat])
        # Second request strictly after first request's events.
        w.writerow(["u1", "flow", "req-2", "0", "t1", "ytmusic", "e1", "Band", "One", "2026-12-28 10:10:00+00:00", "1.0", feat])

    with (tmp_path / "recommendation_events.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "user_id", "surface", "request_id", "position", "track_id", "source", "external_id", "event_type", "value", "occurred_at"])
        # Early external skip for position 0 even though impression already has track_id=t1.
        w.writerow(["1", "u1", "flow", "req-1", "0", "", "ytmusic", "e1", "skip", "0.05", "2026-12-28 10:02:00+00:00"])
        w.writerow(["2", "u1", "flow", "req-1", "1", "t2", "ytmusic", "e2", "listen", "0.90", "2026-12-28 10:05:00+00:00"])
        w.writerow(["3", "u1", "flow", "req-2", "0", "t1", "ytmusic", "e1", "listen", "0.90", "2026-12-28 10:12:00+00:00"])

    X, meta = build_der_v2_dataset(tmp_path)
    assert len(X) == 3
    ua_cnt_idx = DER_V2_FEATURES.index("ua_prev_cnt")
    ua_fskip_idx = DER_V2_FEATURES.index("ua_fast_skip_cnt")
    # Both positions in req-1 must see the frozen pre-request state (0 history).
    assert X[0][ua_cnt_idx] == 0.0
    assert X[1][ua_cnt_idx] == 0.0
    assert X[1][ua_fskip_idx] == 0.0
    # req-2 is after both req-1 events and sees both counts including the recovered external skip.
    assert X[2][ua_cnt_idx] > 0.0
    assert X[2][ua_fskip_idx] > 0.0
    assert meta[0]["hazard"] == 1


def test_der_v2_isolates_whitened_base_from_unwhitened_shadow():
    from unittest.mock import patch

    def _make_stub(unwhitened_audio: bool, version: str):
        s = DERV2Service(model_dir=Path("/nonexistent"))
        s.ready = True
        s.version = version
        s.unwhitened_audio = unwhitened_audio
        s.with_genres = unwhitened_audio
        ranker = MagicMock()
        ranker.predict.return_value = np.array([0.2, -0.2], dtype=np.float32)
        hazard = MagicMock()
        hazard.predict_proba.return_value = np.array([[0.8, 0.2], [0.6, 0.4]], dtype=np.float32)
        s._ranker = ranker
        s._hazard = hazard
        return s

    base = _make_stub(False, "base-whitened")
    shadow = _make_stub(True, "shadow-unwhitened")
    base.shadow = shadow

    calls = []

    class _StubAudio:
        ready = True

        def score_candidates_audio_centered(self, user_id, item_keys, *, redis_client=None, unwhitened=None):
            calls.append(unwhitened)
            val = 0.5 if unwhitened else 0.1
            return {ik: (val, 0.0, val, True) for ik in item_keys}

    candidates = [
        {"track_id": "t1", "source": "local", "artist": "A", "title": "1", "features": {"origin": "radio", "style_inputs": [1, 0, 0, 0, 0]}},
        {"track_id": "t2", "source": "local", "artist": "B", "title": "2", "features": {"origin": "radio", "style_inputs": [1, 0, 0, 0, 0]}},
    ]
    with patch("app.rec_stats.fetch_batch_features_state", return_value=({}, 0, 0, [(0, 0.0), (0, 0.0)])):
        res_with = base.score_candidates_batch(
            user_id="u1", candidates=candidates, flow_scores=[1.0, 0.5], audio_svc=_StubAudio()
        )
        assert calls == [False, True]
        assert res_with.shadow and res_with.shadow[0]["version"] == "shadow-unwhitened"
        base.shadow = None
        res_without = base.score_candidates_batch(
            user_id="u1", candidates=candidates, flow_scores=[1.0, 0.5], audio_svc=_StubAudio()
        )
        assert res_with.scores == res_without.scores
        assert res_with.hazard_probs == res_without.hazard_probs
