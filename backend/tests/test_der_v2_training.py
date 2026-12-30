"""Regression coverage for point-in-time DER v2 training and live scoring."""
import csv
from datetime import datetime, timezone
import json
import math
from unittest.mock import MagicMock

import numpy as np
import pytest

from app import rec_stats
from app.der_v2 import DERV2Service, DER_V2_FEATURES
from app.der_v2_features import SNAPSHOT_KEY, read_snapshot, snapshot
from scripts.train_der_v2 import (
    build_der_v2_dataset, fit_calibration, hazard_metrics, predict_requests, temporal_split,
)


def _sample(folder, *, detail=None):
    def write(name, columns, rows):
        with (folder / (name + ".csv")).open("w", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream)
            writer.writerow(columns.split())
            writer.writerows(rows)

    write("tracks", "id source external_id duration artist title created_at", [
        ("t", "ytmusic", "ext", 230, "Band", "Song", "2026-01-03T00:00:00Z"),
    ])
    features = json.dumps({"origin": "radio", "script": "lat", "components": {"affinity": 0.6}, **(detail or {})})
    write("recommendation_impressions",
          "user_id request_id position surface source external_id track_id score title artist shown_at visible features", [
              ("u", "prev", 0, "library", "ytmusic", "ext", "t", 1, "Song", "Band", "2026-01-01T10:00:00Z", "t", features),
              ("u", "req", 0, "flow", "ytmusic", "ext", "t", 3, "Song (Live)", "Band", "2026-01-01T11:00:00Z", "t", features),
              ("u", "req", 1, "flow", "ytmusic", "two", "", 1, "Other", "Artist", "2026-01-01T11:00:00Z", "f", features),
          ])
    write("recommendation_events",
          "id user_id request_id position surface source external_id event_type value occurred_at", [
              ("1", "u", "prev", 0, "library", "ytmusic", "ext", "listen", 0.62, "2026-01-01T10:03:00Z"),
              ("2", "u", "prev", 0, "library", "ytmusic", "ext", "dislike", "", "2026-01-01T11:00:00Z"),
              ("3", "u", "req", 0, "flow", "ytmusic", "ext", "dislike", "", "2026-01-01T11:01:00Z"),
              ("4", "u", "req", 0, "flow", "ytmusic", "ext", "undislike", "", "2026-01-01T11:02:00Z"),
              ("5", "u", "req", 0, "flow", "ytmusic", "ext", "listen", 0.8, "2026-01-01T11:03:00Z"),
          ])


def test_same_features_as_server_before_feedback(tmp_path, monkeypatch):
    _sample(tmp_path)
    X, meta = build_der_v2_dataset(tmp_path)
    assert len(X) == 1
    assert (meta[0]["rel"], meta[0]["hazard"]) == (3, 0)
    feature = dict(zip(DER_V2_FEATURES, X[0]))
    assert feature["flow_score_z"] == 1  # both positions participated
    assert feature["ua_prev_cnt"] == pytest.approx(math.log(2))
    assert feature["ua_fast_skip_cnt"] == 0  # same timestamp as batch
    assert feature["item_pop_quality_loo"] == pytest.approx((1 + 4 * 0.35) / 5)
    assert feature["is_junk_version"] == 1
    assert math.isnan(feature["duration_log"])
    counts = {"ua": {"band": [1, 1]}, "uo": {"radio": [1, 1]}, "us": {"lat": [1, 1]}}
    monkeypatch.setattr(rec_stats, "fetch_batch_features_state",
                        lambda *a, **k: (counts, 0, 0, [(1, 1), (0, 0)]))
    svc = DERV2Service()
    svc.ready = True
    svc._ranker, svc._hazard = MagicMock(), MagicMock()
    svc._ranker.predict.return_value = [0.2, 0.8]
    svc._hazard.predict_proba.return_value = np.array([[0.7, 0.3], [0.2, 0.8]])
    reply = svc.score_candidates_batch(
        user_id="u", flow_scores=[3, 1],
        candidates=[
            dict(artist="Band", title="Song (Live)", source="ytmusic", external_id="ext",
                 features={"origin": "radio", "script": "lat", "components": {"affinity": 0.6}}),
            dict(artist="Artist", source="ytmusic", external_id="two"),
        ],
    )
    assert snapshot(X[0]) == snapshot(reply.feature_rows[0])
    assert reply.scores == pytest.approx([0.65, -1.1])
    full, rows = build_der_v2_dataset(tmp_path, include_unlabelled=True)
    assert len(rows) == 2 and rows[1]["rel"] is None
    assert snapshot(full[0]) == snapshot(X[0])


@pytest.mark.parametrize("shadow", [True, False])
def test_served_snapshot_roundtrip_and_legacy_z(tmp_path, shadow):
    def wrap(detail):
        return {"shadow_v2": detail} if shadow else detail

    detail = dict(der_v2=0.8, ranker=1.0, hazard=0.65)
    _sample(tmp_path, detail=wrap(detail))
    X, meta = build_der_v2_dataset(tmp_path)
    assert meta[0]["feature_source"] == "legacy"
    assert X[0][0] == pytest.approx(0.75)
    X[0][0] = 2.125
    detail[SNAPSHOT_KEY] = snapshot(X[0])
    json.dumps(detail, allow_nan=False)
    _sample(tmp_path, detail=wrap(detail))
    replay, meta = build_der_v2_dataset(tmp_path)
    assert meta[0]["feature_source"] == "snapshot"
    assert snapshot(replay[0]) == detail[SNAPSHOT_KEY]
    assert read_snapshot({SNAPSHOT_KEY: [0] * 29}) is None


def test_temporal_split_keeps_groups_and_purges_late_feedback():
    rows = []
    for group in range(1, 101):
        ts = group * 7200
        for position in range(2):
            rows.append(dict(batch_ts=ts, outcome_ts=ts + 10, visible=True, rel=position * 3, group_id=group))
    rows[0]["outcome_ts"] = 100 * 7200
    rows[1]["visible"] = False
    rows[2]["rel"] = None
    parts, starts = temporal_split(rows, 91 * 7200)
    assert not {0, 1, 2}.intersection(parts["refit"])
    for early, late in (("train", "validation"), ("refit", "calibration"), ("calibration", "test")):
        boundary = datetime.fromisoformat(starts[late]).astimezone(timezone.utc).timestamp()
        assert max(rows[i]["outcome_ts"] for i in parts[early]) < boundary
        assert min(rows[i]["batch_ts"] for i in parts[late]) >= boundary
        assert not {rows[i]["group_id"] for i in parts[early]} & {rows[i]["group_id"] for i in parts[late]}
    with pytest.raises(ValueError):
        temporal_split(rows, 91 * 7200 + 1)


def test_predict_normalizes_per_user_and_request_before_filtering():
    X = [[f] + [0.0] * 17 + ["radio", "lat"] + [0.0] * 9 for f in (1, -1, 0)]
    rows = [dict(user_id=u, request_id="same") for u in ("alice", "alice", "bob")]
    ranker, hazard = MagicMock(), MagicMock()
    ranker.predict.return_value = [1, -1, 100]
    hazard.predict_proba.return_value = np.array([[1.0, 0.0]] * 3)
    scores, _ = predict_requests((ranker, hazard), X, rows)
    np.testing.assert_allclose(scores, [1.35, -1.35, 0])


def test_platt_calibration_preserves_order_and_reduces_overprediction():
    from scipy.special import expit
    x = np.repeat([0.2, 1.4], 100)
    y = np.r_[np.arange(100) < 30, np.arange(100) < 60].astype(int)
    a, b = fit_calibration(x, y)
    assert a > 0 and b < 0
    calibrated = expit(a * x + b)
    assert hazard_metrics(y, calibrated)["logloss"] < hazard_metrics(y, expit(x))["logloss"]
    with pytest.raises(ValueError):
        fit_calibration(x, np.zeros_like(y))
