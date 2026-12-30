"""Point-in-time replay of recommendation deliveries and listener feedback."""
from __future__ import annotations

from collections import Counter, defaultdict, deque
import csv
from datetime import datetime, timezone
from itertools import chain
import json
import math
from operator import itemgetter
from pathlib import Path
from typing import Any

import numpy as np

from app.der_v2_features import centered_audio, feature_row, normalize_batch, read_snapshot
from app.feedback_labels import (
    FEEDBACK_EVENT_TYPES, GOOD_COMPLETION, STRONG_COMPLETION, OutcomeTracker, index_feedback_events,
)
from app.lang import script_of
from app import genre_policy
from app.rec_features import (
    OUTCOME_TRACKER_TTL, RECENT_NEG_MAXLEN, RECENT_NEG_TTL, RECENT_POS_MAXLEN,
    SESSION_TTL_SECONDS, USER_PROFILE_TTL, canonical_artist_key, canonical_item_key, canonical_origin_key,
)


def _parse_ts(raw: str) -> float:
    value = (raw or "").strip()
    if not value:
        return 0.0
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return (dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)).timestamp()


def _graded_target(
    tracker: OutcomeTracker, *, has_fast_skip: bool, has_dislike: bool = False, has_like: bool = False,
) -> tuple[float, float, int]:
    """Final explicit state wins, including removals and reversals."""
    if tracker.explicit == "bad" or has_dislike:
        return 0.0, 5.0, 1
    if tracker.explicit == "good" or has_like:
        return 4.0, 2.0, 0
    if tracker.completion is not None and tracker.completion >= STRONG_COMPLETION:
        return 3.0, 1.2, 0
    if tracker.completion is not None and tracker.completion >= GOOD_COMPLETION:
        return 2.0, 1.0, 0
    return (0.0, 2.5, 1) if has_fast_skip else (0.5, 0.8, 0)


def _load_audio_128d(npz_path: Path | None) -> dict[str, np.ndarray]:
    if not npz_path or not npz_path.is_file():
        return {}
    with np.load(str(npz_path), allow_pickle=True) as data:
        keys = data["item_keys"]
        embs = np.asarray(data["audio_embs"], dtype=np.float32)
    embs /= np.maximum(np.linalg.norm(embs, axis=1, keepdims=True), 1e-6)
    return dict(zip(map(str, keys), embs, strict=True))


def _load_audio_128d_with_centers(npz_path: Path | None) -> tuple[dict[str, np.ndarray], float, float]:
    if not npz_path or not npz_path.is_file():
        return {}, 0.18, 0.14
    from app.der_v2_features import load_audio_embeddings_128d

    keys, embs, pos_center, neg_center, _unwhitened = load_audio_embeddings_128d(npz_path)
    return dict(zip(keys, embs, strict=True)), pos_center, neg_center


def _fast(event_type, value):
    return event_type == "skip" and (value is None or value < 0.15)


class _History:
    """Replay the deltas and TTLs in rec_stats.record_feedback_event without Redis."""

    def __init__(self):
        self.trackers = {}
        self.counts = defaultdict(lambda: [0, 0])
        self.skips = Counter()
        self.positive = defaultdict(lambda: deque(maxlen=RECENT_POS_MAXLEN))
        self.negative = defaultdict(lambda: deque(maxlen=RECENT_NEG_MAXLEN))
        self.pos_expiry = Counter()
        self.neg_expiry = Counter()

    def apply(self, event):
        ts, _, uid, req, item, artist, origin, script, kind, value = event
        if item == "unknown":
            return
        key = uid, req, item
        previous = self.trackers.get(key)
        if previous is None or ts - previous[2] >= OUTCOME_TRACKER_TTL:
            tracker, skipped = OutcomeTracker(), False
        else:
            tracker, skipped, _ = previous
        old = tracker.label
        tracker.add(kind, value)
        new = tracker.label
        fast = kind == "dislike" or _fast(kind, value)
        self.trackers[key] = tracker, skipped or fast, ts
        if fast and not skipped and new == "bad" and artist != "unknown":
            self.skips[uid, artist] += 1
        if new == old:
            return
        for counter in (("ua", uid, artist), ("uo", uid, origin), ("us", uid, script), ("item", item)):
            pair = self.counts[counter]
            pair[0] += int(new is not None) - int(old is not None)
            pair[1] += int(new == "good") - int(old == "good")
        if new == "good":
            if self.pos_expiry[uid] <= ts:
                self.positive[uid].clear()
            self.positive[uid].appendleft(item)
            self.pos_expiry[uid] = ts + USER_PROFILE_TTL
            self.negative[uid] = deque((k for k in self.negative[uid] if k != item), maxlen=RECENT_NEG_MAXLEN)
        elif new == "bad":
            if self.neg_expiry[uid] <= ts:
                self.negative[uid].clear()
            self.negative[uid].appendleft(item)
            self.neg_expiry[uid] = ts + RECENT_NEG_TTL

    def audio(self, ts, uid, items, vectors, *, pos_center: float = 0.18, neg_center: float = 0.14):
        if not vectors or ts >= self.pos_expiry[uid]:
            return {}
        neg = self.negative[uid] if ts < self.neg_expiry[uid] else ()
        return centered_audio(
            items, self.positive[uid], neg, vectors.get, pos_center=pos_center, neg_center=neg_center,
        )


def _legacy_z(detail: dict) -> float | None:
    # Old DER v2 records stored rounded score components with beta=.35, gamma=1.
    # Never use the final DER score on its own as the Flow feature.
    values = [detail.get(k) for k in ("der_v2", "ranker", "hazard")]
    if all(isinstance(v, (int, float)) and math.isfinite(v) for v in values):
        score, ranker, hazard = values
        return float(score - 0.35 * ranker + max(0.0, hazard - 0.35))
    return None


def _read_rows(folder, table, extra):
    with (folder / (table + ".csv")).open(encoding="utf-8-sig", newline="") as stream:
        yield from chain(csv.DictReader(stream), (extra or {}).get(table, ()))


def _index(rows, ext_to_local, local_to_ext):
    events = []
    for e in rows:
        kind = (e.get("event_type") or "").strip().lower()
        if kind not in FEEDBACK_EVENT_TYPES or not e.get("request_id"):
            continue
        ev = {key: (e.get(key) or "").strip() for key in
              ("id", "user_id", "surface", "request_id", "position", "track_id", "source", "external_id")}
        ts = _parse_ts(e.get("occurred_at"))
        if ts <= 0:
            continue
        ev.update(event_type=kind, ts=ts, value=float(e["value"]) if e.get("value") else None)
        events.append(ev)
    events.sort(key=itemgetter("ts", "id"))
    return index_feedback_events(
        events, ext_to_local=ext_to_local, local_to_ext=local_to_ext,
        **{key + "_of": itemgetter(key) for key in (
            "user_id", "surface", "request_id", "position", "track_id", "source", "external_id", "event_type"
        )},
    )


def _read_batches(folder, extra, style_events=None):
    tracks, ext_to_local, local_to_ext = {}, {}, {}
    for track in _read_rows(folder, "tracks", extra):
        tid = track["id"].strip()
        pair = (track.get("source") or "").lower().strip(), (track.get("external_id") or "").strip()
        tracks[tid] = (_parse_ts(track.get("created_at")), float(track.get("duration") or 0),
                       track.get("artist"), track.get("title"))
        if tid and all(pair):
            ext_to_local[pair] = tid
            local_to_ext[tid] = pair

    if style_events is not None:
        for e in _read_rows(folder, "recommendation_events", extra):
            kind = e.get("event_type")
            if kind not in genre_policy.ACTIONS:
                continue
            tid = e.get("track_id")
            src, ext = local_to_ext.get(tid, (e.get("source"), e.get("external_id")))
            artist = e.get("artist") or tracks.get(tid or ext_to_local.get((src, ext)), (0, 0, ""))[2]
            key = canonical_item_key(track_id=tid, source=src, external_id=ext)
            at = _parse_ts(e.get("occurred_at"))
            if at > 0 and key != "unknown":
                style_events.append((at, e.get("id") or "", e["user_id"], key, artist, kind))
        style_events.sort(key=itemgetter(0, 1), reverse=True)

    index = _index(_read_rows(folder, "recommendation_events", extra), ext_to_local, local_to_ext)
    batches = defaultdict(list)
    timeline = []
    seen = set()
    for r in _read_rows(folder, "recommendation_impressions", extra):
        uid, req = r["user_id"].strip(), (r.get("request_id") or "").strip()
        surface = (r.get("surface") or "").lower().strip()
        ts = _parse_ts(r.get("shown_at"))
        if not req or ts <= 0:
            continue
        src, ext = (r.get("source") or "").lower().strip(), (r.get("external_id") or "").strip()
        tid = (r.get("track_id") or "").strip()
        events = index.match_events(
            user_id=uid, request_id=req, surface=surface, position=r.get("position"),
            track_id=tid, source=src, external_id=ext, ext_to_local=ext_to_local, local_to_ext=local_to_ext,
        )
        if not events and surface != "flow":
            continue
        created, duration, artist, title = tracks.get(tid or ext_to_local.get((src, ext)), (0, 0, "", ""))
        if created > ts:
            # Catalogue import may be later than an external delivery.
            duration, artist, title = 0, "", ""
        elif tid in local_to_ext and (not src or src == "local" or not ext):
            src, ext = local_to_ext[tid]
        artist, title = r.get("artist") or artist or "", r.get("title") or title or ""
        features = json.loads(r.get("features") or "{}") or {}
        detail = features.get("shadow_v2") or features
        item = canonical_item_key(track_id=tid, source=src, external_id=ext, artist=artist, title=title)
        ak = canonical_artist_key(artist)
        origin = canonical_origin_key(features.get("origin"), src)
        script = str(features.get("script") or "other").strip().lower() or "other"
        update_script = script if script in ("lat", "cyr") else script_of(artist, title) or "other"
        tracker = OutcomeTracker()
        fast, outcome_ts = False, ts
        for ev in events:
            # Positionless fallbacks can match a repeated song. Count a reaction once.
            if id(ev) in seen or ev["ts"] < ts:
                continue
            seen.add(id(ev))
            kind, value = ev["event_type"], ev["value"]
            tracker.add(kind, value)
            fast |= _fast(kind, value)
            outcome_ts = max(outcome_ts, ev["ts"])
            timeline.append((ev["ts"], ev["id"], uid, req, item, ak, origin, update_script, kind, value))
        if surface != "flow":
            continue
        rel, weight, hazard = (_graded_target(tracker, has_fast_skip=fast)
                               if tracker.label is not None else (None, None, None))
        visible = str(r.get("visible", "true")).lower() in ("t", "1", "true")
        meta = dict(user_id=uid, request_id=req, position=int(r.get("position") or 0),
                    shown_ts=ts, outcome_ts=outcome_ts, visible=visible, rel=rel, weight=weight, hazard=hazard,
                    style_snapshot=features.get("style_inputs"), style_v1=features.get("style_v1"),
                    artist=artist, item=item, origin=origin, collection=bool(features.get("in_collection")),
                    rescue=features.get("rescue"), novel=bool(features.get("novel")), mode=features.get("rec_v2_mode"))
        # Retain only the fields needed for reconstruction, not the catalogue or complete log.
        candidate = dict(duration=duration, title=title, features={
            k: features[k] for k in ("components", "hit", "novel", "fresh_cluster", "proximity") if k in features
        })
        batches[uid, req].append((meta, candidate, item, ak, origin, script, float(r.get("score") or 0),
                                  read_snapshot(detail), _legacy_z(detail)))
    timeline.sort(key=itemgetter(0, 1))
    return batches, timeline


def build_der_v2_dataset(
    exports_dir: Path,
    *,
    audio_128d_npz: Path | None = None,
    include_unlabelled: bool = False,
    extra: dict | None = None,
    genre_index: dict | None = None,
) -> tuple[list[list[Any]], list[dict[str, Any]]]:
    """Normalize on the entire request before any outcome/visibility filter."""
    style_events = []
    batches, timeline = _read_batches(exports_dir, extra, style_events if genre_index else None)
    vectors, pos_center, neg_center = _load_audio_128d_with_centers(audio_128d_npz)
    order = sorted((min(row[0]["shown_ts"] for row in rows), uid, req)
                   for (uid, req), rows in batches.items())
    state = _History()
    profiles = defaultdict(lambda: genre_policy.Profile(genre_index))
    cursor = 0
    X, meta = [], []
    for ts, uid, req in order:
        while style_events and style_events[-1][0] < ts:
            _, _, owner, key, artist, kind = style_events.pop()
            profiles[owner].update(key, artist, kind)
        while cursor < len(timeline) and timeline[cursor][0] < ts:
            state.apply(timeline[cursor])
            cursor += 1
        rows = sorted(batches.pop((uid, req)), key=lambda row: row[0]["position"])
        z = normalize_batch([row[6] for row in rows])
        sounds = state.audio(ts, uid, [row[2] for row in rows], vectors, pos_center=pos_center, neg_center=neg_center)
        for i, (m, candidate, item, artist, origin, script, _, logged, legacy_z) in enumerate(rows):
            if m["rel"] is None and not include_unlabelled:
                continue
            if logged is not None:
                values, source = logged, "snapshot"
            else:
                source = "legacy" if legacy_z is not None else "delivered"
                values = feature_row(
                    candidate, legacy_z if legacy_z is not None else z[i], origin=origin, script=script,
                    artist_stats=state.counts["ua", uid, artist], fast_skips=state.skips[uid, artist],
                    origin_stats=state.counts["uo", uid, origin], script_stats=state.counts["us", uid, script],
                    item_stats=state.counts["item", item], audio=sounds.get(item, (0.0, 0.0, 0.0)),
                )
            m.update(batch_ts=ts, group_id=f"{uid}:{int(ts // SESSION_TTL_SECONDS)}", flow_z=values[0],
                     delivered_z=float(z[i]), feature_source=source)
            if genre_index:
                profile = profiles[uid]
                if not m.get("style_v1"):
                    m["style_v1"] = genre_policy.label(genre_index, item, m["artist"])
                m["style_inputs"] = m["style_snapshot"] or profile.features(item, m["artist"])
                m["style_diverse"] = sum(n >= 2 for n in profile.like.values()) >= 2
                values = values + m["style_inputs"]
            X.append(values)
            meta.append(m)
    return X, meta
