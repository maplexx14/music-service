"""Обучение и экспорт Two-Tower модели отбора кандидатов (Этап 3 + Этап 4).

Этап 4 добавляет:
- Аудио-эмбеддинги (``audio_emb (B, 16)`` из ``audio_embeddings.npz`` / ``Track.acoustic_features``)
  непосредственно на вход ``ItemTower`` (``two_tower_item.onnx``).
- Динамический ``UserTower``: усреднение векторов последних 15–20 лайкнутых/дослушанных треков
  пользователя (с экспоненциальным затуханием), обновляемое мгновенно после каждого действия
  в сессии — сравнивается со статичным ``UserTower`` на хронологическом holdout.

Артефакты (в ``models/``):
- ``two_tower_user.onnx`` — статичный UserTower (``user_idx (B,) int64`` -> ``user_emb (B, 64)``)
- ``two_tower_item.onnx`` — ItemTower с аудио (``item_idx``, ``artist_idx``, ``genre_idx``,
  ``duration_scaled``, ``audio_emb (B, 16)`` -> ``item_emb (B, 64)``)
- ``two_tower_items.npz`` — предвычисленные 64-мерные векторы всего каталога
- ``two_tower_meta.json`` — словари, ``dur_scaler``, ``audio_dim: 16``, метрики ``Recall@20/@50/@100``.
"""
from __future__ import annotations

import argparse
from collections import deque
import csv
import json
import logging
from pathlib import Path
import random
import sys
from typing import Any, Optional

import numpy as np

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.feedback_labels import FEEDBACK_EVENT_TYPES, OutcomeTracker
from app.rec_features import (
    canonical_artist_key,
    canonical_genre_key,
    canonical_item_key,
)
from scripts.extract_audio_embeddings import AUDIO_EMB_DIM, acoustic_features_to_vec16

logger = logging.getLogger("train_two_tower")

EMB_DIM = 64
DYNAMIC_RECENT_WINDOW = 15
DYNAMIC_DECAY = 0.88


def _load_audio_map(npz_path: Optional[Path]) -> dict[str, np.ndarray]:
    if npz_path is None or not npz_path.is_file():
        return {}
    data = np.load(str(npz_path), allow_pickle=True)
    keys = data["item_keys"]
    embs = data["audio_embs"]
    return {str(k): np.asarray(embs[i], dtype=np.float32) for i, k in enumerate(keys)}


def _load_from_exports(
    exports_dir: Path,
    audio_map: dict[str, np.ndarray],
) -> tuple[dict[str, dict[str, Any]], list[tuple[str, str, str, bool]]]:
    catalog: dict[str, dict[str, Any]] = {}
    tracks_by_id: dict[str, dict[str, Any]] = {}
    ext_to_id: dict[tuple[str, str], str] = {}
    zero_audio = np.zeros(AUDIO_EMB_DIM, dtype=np.float32)

    with (exports_dir / "tracks.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            tid = (r.get("id") or "").strip()
            src = (r.get("source") or "").strip().lower()
            ext = (r.get("external_id") or "").strip()
            artist = canonical_artist_key(r.get("artist"))
            genre = canonical_genre_key(r.get("genre"))
            try:
                duration = max(0.0, float(r.get("duration") or 0.0))
            except (TypeError, ValueError):
                duration = 0.0
            ikey = canonical_item_key(
                track_id=tid or None,
                source=src or None,
                external_id=ext or None,
                artist=r.get("artist"),
                title=r.get("title"),
            )
            avec = audio_map.get(ikey)
            if avec is None:
                avec = acoustic_features_to_vec16(r.get("acoustic_features"), duration=duration)
            meta = {
                "item_key": ikey,
                "artist": artist,
                "genre": genre,
                "duration": duration,
                "audio_emb": avec,
            }
            if ikey != "unknown":
                catalog[ikey] = meta
            if tid:
                tracks_by_id[tid] = {**meta, "source": src, "external_id": ext}
            if src and ext:
                ext_to_id[(src, ext)] = tid

    outcomes: dict[tuple[str, str], OutcomeTracker] = {}
    with (exports_dir / "recommendation_events.csv").open(encoding="utf-8") as f:
        events = list(csv.DictReader(f))
    events.sort(key=lambda r: (r.get("occurred_at") or "", r.get("id") or ""))

    for r in events:
        et = r.get("event_type") or ""
        req = (r.get("request_id") or "").strip()
        if et not in FEEDBACK_EVENT_TYPES or not req:
            continue
        tid = (r.get("track_id") or "").strip()
        src = (r.get("source") or "").strip().lower()
        ext = (r.get("external_id") or "").strip()
        aliases = set()
        if tid:
            aliases.add(f"local:{tid}")
        if src and ext:
            aliases.add(f"{src}:{ext}")
            mapped = ext_to_id.get((src, ext))
            if mapped:
                aliases.add(f"local:{mapped}")
        val = float(r["value"]) if r.get("value") else None
        for a in aliases:
            outcomes.setdefault((req, a), OutcomeTracker()).add(et, val)

    interactions: list[tuple[str, str, str, bool]] = []
    with (exports_dir / "recommendation_impressions.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            req = (r.get("request_id") or "").strip()
            uid = (r.get("user_id") or "").strip()
            if not req or not uid:
                continue
            tid = (r.get("track_id") or "").strip()
            src = (r.get("source") or "").strip().lower()
            ext = (r.get("external_id") or "").strip()
            tmeta = tracks_by_id.get(tid)
            if tmeta is None and src and ext:
                mid = ext_to_id.get((src, ext))
                if mid:
                    tmeta = tracks_by_id.get(mid)
            if tmeta and (not src or src == "local") and tmeta["source"] and tmeta["external_id"]:
                src, ext = tmeta["source"], tmeta["external_id"]

            probe = []
            if src and ext:
                probe.append(f"{src}:{ext}")
            if tid:
                probe.append(f"local:{tid}")
            if src and ext and (src, ext) in ext_to_id:
                probe.append(f"local:{ext_to_id[(src, ext)]}")

            st = None
            for a in probe:
                if (req, a) in outcomes:
                    st = outcomes[(req, a)]
                    break
            if st is None or st.label is None:
                continue

            ikey = canonical_item_key(
                track_id=tid or None,
                source=src or None,
                external_id=ext or None,
                artist=r.get("artist"),
                title=r.get("title"),
            )
            if ikey == "unknown":
                continue
            if ikey not in catalog:
                catalog[ikey] = {
                    "item_key": ikey,
                    "artist": canonical_artist_key(r.get("artist")),
                    "genre": tmeta["genre"] if tmeta else "unknown",
                    "duration": tmeta["duration"] if tmeta else 180.0,
                    "audio_emb": tmeta["audio_emb"] if tmeta else audio_map.get(ikey, zero_audio),
                }
            interactions.append((r.get("shown_at") or "", uid, ikey, bool(st.good)))

    interactions.sort(key=lambda x: x[0])
    return catalog, interactions


def _load_from_db(audio_map: dict[str, np.ndarray]) -> tuple[dict[str, dict[str, Any]], list[tuple[str, str, str, bool]]]:
    from sqlalchemy import select
    from app.database import SessionLocal
    from app.models import Track, recommendation_events, recommendation_impressions

    catalog: dict[str, dict[str, Any]] = {}
    tracks_by_id: dict[str, dict[str, Any]] = {}
    ext_to_id: dict[tuple[str, str], str] = {}
    zero_audio = np.zeros(AUDIO_EMB_DIM, dtype=np.float32)

    with SessionLocal() as db:
        for tid, src, ext, artist, title, genre, duration, ac_feat in db.execute(
            select(
                Track.id, Track.source, Track.external_id,
                Track.artist, Track.title, Track.genre, Track.duration, Track.acoustic_features,
            )
        ).all():
            tid_s = str(tid)
            src_s = (src or "").strip().lower()
            ext_s = (ext or "").strip()
            ikey = canonical_item_key(
                track_id=tid_s, source=src_s or None, external_id=ext_s or None,
                artist=artist, title=title,
            )
            dur_val = max(0.0, float(duration or 0.0))
            avec = audio_map.get(ikey)
            if avec is None:
                avec = acoustic_features_to_vec16(ac_feat, duration=dur_val)
            meta = {
                "item_key": ikey,
                "artist": canonical_artist_key(artist),
                "genre": canonical_genre_key(genre),
                "duration": dur_val,
                "audio_emb": avec,
            }
            if ikey != "unknown":
                catalog[ikey] = meta
            tracks_by_id[tid_s] = {**meta, "source": src_s, "external_id": ext_s}
            if src_s and ext_s:
                ext_to_id[(src_s, ext_s)] = tid_s

        outcomes: dict[tuple[str, str], OutcomeTracker] = {}
        for req, tid, src, ext, et, val in db.execute(
            select(
                recommendation_events.c.request_id,
                recommendation_events.c.track_id,
                recommendation_events.c.source,
                recommendation_events.c.external_id,
                recommendation_events.c.event_type,
                recommendation_events.c.value,
            )
            .where(
                recommendation_events.c.request_id.is_not(None),
                recommendation_events.c.event_type.in_(FEEDBACK_EVENT_TYPES),
            )
            .order_by(recommendation_events.c.occurred_at, recommendation_events.c.id)
        ).all():
            tid_s = str(tid) if tid else ""
            src_s = (src or "").strip().lower()
            ext_s = (ext or "").strip()
            aliases = set()
            if tid_s:
                aliases.add(f"local:{tid_s}")
            if src_s and ext_s:
                aliases.add(f"{src_s}:{ext_s}")
                mapped = ext_to_id.get((src_s, ext_s))
                if mapped:
                    aliases.add(f"local:{mapped}")
            for a in aliases:
                outcomes.setdefault((req, a), OutcomeTracker()).add(et, val)

        interactions: list[tuple[str, str, str, bool]] = []
        for shown_at, uid, req, tid, src, ext, artist, title in db.execute(
            select(
                recommendation_impressions.c.shown_at,
                recommendation_impressions.c.user_id,
                recommendation_impressions.c.request_id,
                recommendation_impressions.c.track_id,
                recommendation_impressions.c.source,
                recommendation_impressions.c.external_id,
                recommendation_impressions.c.artist,
                recommendation_impressions.c.title,
            )
            .where(recommendation_impressions.c.request_id.is_not(None))
            .order_by(recommendation_impressions.c.shown_at, recommendation_impressions.c.position)
        ).all():
            tid_s = str(tid) if tid else ""
            src_s = (src or "").strip().lower()
            ext_s = (ext or "").strip()
            tmeta = tracks_by_id.get(tid_s)
            if tmeta is None and src_s and ext_s:
                mid = ext_to_id.get((src_s, ext_s))
                if mid:
                    tmeta = tracks_by_id.get(mid)
            if tmeta and (not src_s or src_s == "local") and tmeta["source"] and tmeta["external_id"]:
                src_s, ext_s = tmeta["source"], tmeta["external_id"]

            probe = []
            if src_s and ext_s:
                probe.append(f"{src_s}:{ext_s}")
            if tid_s:
                probe.append(f"local:{tid_s}")
            if src_s and ext_s and (src_s, ext_s) in ext_to_id:
                probe.append(f"local:{ext_to_id[(src_s, ext_s)]}")

            st = None
            for a in probe:
                if (req, a) in outcomes:
                    st = outcomes[(req, a)]
                    break
            if st is None or st.label is None:
                continue

            ikey = canonical_item_key(
                track_id=tid_s or None, source=src_s or None, external_id=ext_s or None,
                artist=artist, title=title,
            )
            if ikey == "unknown":
                continue
            if ikey not in catalog:
                catalog[ikey] = {
                    "item_key": ikey,
                    "artist": canonical_artist_key(artist),
                    "genre": tmeta["genre"] if tmeta else "unknown",
                    "duration": tmeta["duration"] if tmeta else 180.0,
                    "audio_emb": tmeta["audio_emb"] if tmeta else audio_map.get(ikey, zero_audio),
                }
            interactions.append((shown_at.isoformat() if shown_at else "", str(uid), ikey, bool(st.good)))

    return catalog, interactions


def _weighted_recent_vector(recent_indices: deque[int], cat_embs: np.ndarray, decay: float = DYNAMIC_DECAY) -> Optional[np.ndarray]:
    if not recent_indices:
        return None
    # newest first (правый конец deque — самый свежий трек)
    vecs = []
    weights = []
    w = 1.0
    for idx in reversed(recent_indices):
        vecs.append(cat_embs[idx])
        weights.append(w)
        w *= decay
    w_arr = np.asarray(weights, dtype=np.float32)[:, None]
    avg = (np.vstack(vecs) * w_arr).sum(axis=0)
    norm = float(np.linalg.norm(avg))
    if norm > 1e-6:
        avg /= norm
    return avg


def train_and_export_two_tower(
    *,
    catalog: dict[str, dict[str, Any]],
    interactions: list[tuple[str, str, str, bool]],
    out_dir: Path,
    epochs: int = 25,
    batch_size: int = 256,
    lr: float = 2e-3,
    temperature: float = 0.07,
) -> dict[str, Any]:
    import onnxruntime as ort
    import torch
    import torch.nn as nn
    import torch.nn.functional as F
    from torch.utils.data import DataLoader, TensorDataset

    random.seed(42)
    np.random.seed(42)
    torch.manual_seed(42)

    positives = [(ts, u, ik) for ts, u, ik, good in interactions if good]
    if len(positives) < 20:
        raise RuntimeError(f"Not enough positive interactions to train Two-Tower: {len(positives)}")

    split = int(len(positives) * 0.80)
    train_pos = positives[:split]
    test_pos = positives[split:]

    all_users = sorted({u for _, u, _ in positives})
    all_artists = sorted({m["artist"] for m in catalog.values() if m["artist"]})
    all_genres = sorted({m["genre"] for m in catalog.values() if m["genre"]})
    all_items = sorted(catalog.keys())

    user_map = {u: i + 1 for i, u in enumerate(all_users)}
    artist_map = {a: i + 1 for i, a in enumerate(all_artists)}
    genre_map = {g: i + 1 for i, g in enumerate(all_genres)}
    item_map = {ik: i + 1 for i, ik in enumerate(all_items)}

    durs = np.array([min(1200.0, max(0.0, float(m["duration"]))) for m in catalog.values()], dtype=np.float64)
    nonzero_durs = durs[durs > 0]
    dur_mean = float(nonzero_durs.mean()) if len(nonzero_durs) > 0 else 180.0
    dur_std = float(nonzero_durs.std()) if len(nonzero_durs) > 1 and nonzero_durs.std() > 1e-3 else 60.0

    def scale_dur(val: float) -> float:
        d = min(1200.0, max(0.0, float(val or 0.0)))
        if d <= 0.0:
            d = dur_mean
        return float((d - dur_mean) / dur_std)

    class UserTower(nn.Module):
        def __init__(self, num_users: int, emb_dim: int = EMB_DIM) -> None:
            super().__init__()
            self.user_emb = nn.Embedding(num_users + 1, emb_dim, padding_idx=0)
            self.net = nn.Sequential(
                nn.Linear(emb_dim, emb_dim),
                nn.LayerNorm(emb_dim),
                nn.SiLU(),
                nn.Linear(emb_dim, emb_dim),
            )

        def forward(self, user_idx: torch.Tensor) -> torch.Tensor:
            e = self.user_emb(user_idx)
            out = e + 0.5 * self.net(e)
            return F.normalize(out, p=2, dim=-1)

    class ItemTower(nn.Module):
        """ItemTower (Этап 4): item_idx + artist + genre + duration + audio_emb (16d)."""

        def __init__(self, num_items: int, num_artists: int, num_genres: int, emb_dim: int = EMB_DIM) -> None:
            super().__init__()
            self.item_emb = nn.Embedding(num_items + 1, 48, padding_idx=0)
            self.artist_emb = nn.Embedding(num_artists + 1, 48, padding_idx=0)
            self.genre_emb = nn.Embedding(num_genres + 1, 16, padding_idx=0)
            self.dur_proj = nn.Linear(1, 16)
            self.audio_proj = nn.Sequential(
                nn.Linear(AUDIO_EMB_DIM, 32),
                nn.LayerNorm(32),
                nn.SiLU(),
            )
            self.mlp = nn.Sequential(
                nn.Linear(48 + 48 + 16 + 16 + 32, 128),
                nn.LayerNorm(128),
                nn.SiLU(),
                nn.Dropout(0.15),
                nn.Linear(128, emb_dim),
            )

        def forward(
            self,
            item_idx: torch.Tensor,
            artist_idx: torch.Tensor,
            genre_idx: torch.Tensor,
            duration_scaled: torch.Tensor,
            audio_emb: torch.Tensor,
        ) -> torch.Tensor:
            h = torch.cat(
                [
                    self.item_emb(item_idx),
                    self.artist_emb(artist_idx),
                    self.genre_emb(genre_idx),
                    self.dur_proj(duration_scaled),
                    self.audio_proj(audio_emb),
                ],
                dim=-1,
            )
            return F.normalize(self.mlp(h), p=2, dim=-1)

    zero_audio = np.zeros(AUDIO_EMB_DIM, dtype=np.float32)

    def _encode_pairs(pairs: list[tuple[str, str, str]]):
        u_arr = np.array([user_map.get(u, 0) for _, u, _ in pairs], dtype=np.int64)
        i_arr = np.array([item_map.get(ik, 0) for _, _, ik in pairs], dtype=np.int64)
        a_arr = np.array([artist_map.get(catalog[ik]["artist"], 0) for _, _, ik in pairs], dtype=np.int64)
        g_arr = np.array([genre_map.get(catalog[ik]["genre"], 0) for _, _, ik in pairs], dtype=np.int64)
        d_arr = np.array([[scale_dur(catalog[ik]["duration"])] for _, _, ik in pairs], dtype=np.float32)
        au_arr = np.vstack([catalog[ik].get("audio_emb", zero_audio) for _, _, ik in pairs]).astype(np.float32)
        return u_arr, i_arr, a_arr, g_arr, d_arr, au_arr

    def _fit_model(pairs: list[tuple[str, str, str]], n_epochs: int):
        u_arr, i_arr, a_arr, g_arr, d_arr, au_arr = _encode_pairs(pairs)
        ds = TensorDataset(
            torch.from_numpy(u_arr),
            torch.from_numpy(i_arr),
            torch.from_numpy(a_arr),
            torch.from_numpy(g_arr),
            torch.from_numpy(d_arr),
            torch.from_numpy(au_arr),
        )
        loader = DataLoader(ds, batch_size=min(batch_size, len(ds)), shuffle=True, drop_last=False)

        u_tower = UserTower(len(user_map), EMB_DIM)
        i_tower = ItemTower(len(item_map), len(artist_map), len(genre_map), EMB_DIM)
        optimizer = torch.optim.AdamW(
            list(u_tower.parameters()) + list(i_tower.parameters()),
            lr=lr,
            weight_decay=1e-4,
        )
        scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=n_epochs, eta_min=1e-4)

        for _ep in range(n_epochs):
            u_tower.train()
            i_tower.train()
            for bu, bi, ba, bg, bd, bau in loader:
                if bu.shape[0] < 2:
                    continue
                drop_mask = torch.rand(bi.shape) < 0.30
                bi_in = bi.masked_fill(drop_mask, 0)

                u_vec = u_tower(bu)
                i_vec = i_tower(bi_in, ba, bg, bd, bau)
                logits = torch.matmul(u_vec, i_vec.T) / temperature
                targets = torch.arange(bu.shape[0], dtype=torch.long)
                loss = F.cross_entropy(logits, targets)

                optimizer.zero_grad()
                loss.backward()
                torch.nn.utils.clip_grad_norm_(
                    list(u_tower.parameters()) + list(i_tower.parameters()), 2.0
                )
                optimizer.step()
            scheduler.step()

        u_tower.eval()
        i_tower.eval()
        return u_tower, i_tower

    def _compute_catalog_embeddings(i_tower: ItemTower) -> np.ndarray:
        n_cat = len(all_items)
        embs = np.empty((n_cat, EMB_DIM), dtype=np.float32)
        chunk = 2048
        with torch.no_grad():
            for start in range(0, n_cat, chunk):
                keys = all_items[start : start + chunk]
                bi = torch.tensor([item_map[k] for k in keys], dtype=torch.long)
                ba = torch.tensor([artist_map.get(catalog[k]["artist"], 0) for k in keys], dtype=torch.long)
                bg = torch.tensor([genre_map.get(catalog[k]["genre"], 0) for k in keys], dtype=torch.long)
                bd = torch.tensor([[scale_dur(catalog[k]["duration"])] for k in keys], dtype=torch.float32)
                bau = torch.from_numpy(
                    np.vstack([catalog[k].get("audio_emb", zero_audio) for k in keys]).astype(np.float32)
                )
                embs[start : start + len(keys)] = i_tower(bi, ba, bg, bd, bau).numpy()
        return embs

    # 1. Офлайн-оценка: Статичный vs Динамический UserTower (+ аудио в ItemTower) на 20% holdout
    print(f"[1/3] Оценка Two-Tower (Этап 4 с аудио + динамическим UserTower, catalog={len(all_items)}) ...")
    u_eval, i_eval = _fit_model(train_pos, n_epochs=epochs)
    cat_embs_eval = _compute_catalog_embeddings(i_eval)

    # Инициализируем историю последних 15 позитивов каждого пользователя по train_pos
    recent_pos: dict[str, deque[int]] = {}
    for _, u, ik in train_pos:
        if ik in item_map:
            recent_pos.setdefault(u, deque(maxlen=DYNAMIC_RECENT_WINDOW)).append(item_map[ik] - 1)

    train_users = {u for _, u, _ in train_pos}
    static_hits = [0, 0, 0]
    dyn_hits = [0, 0, 0]
    total_static = 0
    total_dyn = 0

    with torch.no_grad():
        static_user_vecs = {
            u: u_eval(torch.tensor([user_map[u]], dtype=torch.long)).numpy()[0]
            for u in train_users
        }

    # Проходим хронологически по test_pos: динамический вектор обновляется после каждого действия!
    for _, u, ik in test_pos:
        if ik not in item_map:
            continue
        target_idx = item_map[ik] - 1

        # Статичный UserTower (только для пользователей из train)
        if u in static_user_vecs:
            s_scores = cat_embs_eval @ static_user_vecs[u]
            s_top100 = np.argpartition(s_scores, -100)[-100:]
            s_top100 = s_top100[np.argsort(s_scores[s_top100])[::-1]]
            total_static += 1
            if target_idx in s_top100[:20]:
                static_hits[0] += 1
            if target_idx in s_top100[:50]:
                static_hits[1] += 1
            if target_idx in s_top100:
                static_hits[2] += 1

        # Динамический UserTower (работает и для новых пользователей после 1-го лайка в сессии!)
        dq = recent_pos.setdefault(u, deque(maxlen=DYNAMIC_RECENT_WINDOW))
        dyn_vec = _weighted_recent_vector(dq, cat_embs_eval)
        if dyn_vec is not None:
            if u in static_user_vecs:
                blended = 0.70 * dyn_vec + 0.30 * static_user_vecs[u]
                blended /= max(float(np.linalg.norm(blended)), 1e-6)
            else:
                blended = dyn_vec
            d_scores = cat_embs_eval @ blended
            d_top100 = np.argpartition(d_scores, -100)[-100:]
            d_top100 = d_top100[np.argsort(d_scores[d_top100])[::-1]]
            total_dyn += 1
            if target_idx in d_top100[:20]:
                dyn_hits[0] += 1
            if target_idx in d_top100[:50]:
                dyn_hits[1] += 1
            if target_idx in d_top100:
                dyn_hits[2] += 1

        # Мгновенно обновляем буфер последних 15 лайков/дослушиваний после действия
        dq.append(target_idx)

    s_r20 = static_hits[0] / max(1, total_static)
    s_r50 = static_hits[1] / max(1, total_static)
    s_r100 = static_hits[2] / max(1, total_static)
    d_r20 = dyn_hits[0] / max(1, total_dyn)
    d_r50 = dyn_hits[1] / max(1, total_dyn)
    d_r100 = dyn_hits[2] / max(1, total_dyn)
    print(f"      Static  UserTower: Recall@20={s_r20:.4f} | Recall@50={s_r50:.4f} | Recall@100={s_r100:.4f} (n={total_static})")
    print(f"      Dynamic UserTower: Recall@20={d_r20:.4f} | Recall@50={d_r50:.4f} | Recall@100={d_r100:.4f} (n={total_dyn})")

    # 2. Финальное обучение на 100% позитивов
    print(f"[2/3] Финальное обучение Two-Tower на всех {len(positives)} позитивных парах ...")
    u_final, i_final = _fit_model(positives, n_epochs=epochs)
    cat_embs_final = _compute_catalog_embeddings(i_final)

    # 3. Экспорт в ONNX + NPZ + JSON
    print(f"[3/3] Экспорт ONNX, NPZ и JSON в {out_dir} ...")
    out_dir.mkdir(parents=True, exist_ok=True)
    user_onnx = out_dir / "two_tower_user.onnx"
    item_onnx = out_dir / "two_tower_item.onnx"
    items_npz = out_dir / "two_tower_items.npz"
    meta_json = out_dir / "two_tower_meta.json"

    torch.onnx.export(
        u_final,
        (torch.tensor([1, 0], dtype=torch.long),),
        str(user_onnx),
        input_names=["user_idx"],
        output_names=["user_emb"],
        dynamic_axes={"user_idx": {0: "batch"}, "user_emb": {0: "batch"}},
        opset_version=17,
        dynamo=False,
    )
    torch.onnx.export(
        i_final,
        (
            torch.tensor([1, 0], dtype=torch.long),
            torch.tensor([1, 0], dtype=torch.long),
            torch.tensor([1, 0], dtype=torch.long),
            torch.tensor([[0.0], [0.0]], dtype=torch.float32),
            torch.zeros((2, AUDIO_EMB_DIM), dtype=torch.float32),
        ),
        str(item_onnx),
        input_names=["item_idx", "artist_idx", "genre_idx", "duration_scaled", "audio_emb"],
        output_names=["item_emb"],
        dynamic_axes={
            "item_idx": {0: "batch"},
            "artist_idx": {0: "batch"},
            "genre_idx": {0: "batch"},
            "duration_scaled": {0: "batch"},
            "audio_emb": {0: "batch"},
            "item_emb": {0: "batch"},
        },
        opset_version=17,
        dynamo=False,
    )

    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    u_sess = ort.InferenceSession(str(user_onnx), sess_options=opts, providers=["CPUExecutionProvider"])
    i_sess = ort.InferenceSession(str(item_onnx), sess_options=opts, providers=["CPUExecutionProvider"])
    u_out = u_sess.run(None, {"user_idx": np.array([1], dtype=np.int64)})[0]
    i_out = i_sess.run(
        None,
        {
            "item_idx": np.array([0], dtype=np.int64),
            "artist_idx": np.array([1], dtype=np.int64),
            "genre_idx": np.array([1], dtype=np.int64),
            "duration_scaled": np.array([[0.0]], dtype=np.float32),
            "audio_emb": np.zeros((1, AUDIO_EMB_DIM), dtype=np.float32),
        },
    )[0]
    assert u_out.shape == (1, EMB_DIM) and i_out.shape == (1, EMB_DIM)

    np.savez_compressed(
        str(items_npz),
        item_keys=np.array(all_items, dtype=object),
        embeddings=cat_embs_final.astype(np.float32),
    )

    meta = {
        "version": "two-tower-v2-audio-dynamic",
        "emb_dim": EMB_DIM,
        "audio_dim": AUDIO_EMB_DIM,
        "dynamic_window": DYNAMIC_RECENT_WINDOW,
        "dynamic_decay": DYNAMIC_DECAY,
        "user_map": user_map,
        "artist_map": artist_map,
        "genre_map": genre_map,
        "dur_scaler": {"mean": round(dur_mean, 4), "std": round(dur_std, 4)},
        "metrics": {
            "catalog_size": len(all_items),
            "n_positives": len(positives),
            "static_recall_at_20": round(s_r20, 4),
            "static_recall_at_50": round(s_r50, 4),
            "static_recall_at_100": round(s_r100, 4),
            "dynamic_recall_at_20": round(d_r20, 4),
            "dynamic_recall_at_50": round(d_r50, 4),
            "dynamic_recall_at_100": round(d_r100, 4),
        },
    }
    meta_json.write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    return meta["metrics"]


def main() -> None:
    parser = argparse.ArgumentParser(description="Train Stage 4 Two-Tower (audio + dynamic UserTower)")
    parser.add_argument("--exports-dir", type=Path, default=BACKEND_DIR.parent.parent / "exports")
    parser.add_argument("--from-db", action="store_true")
    parser.add_argument("--out-dir", type=Path, default=BACKEND_DIR / "models")
    parser.add_argument("--audio-npz", type=Path, default=BACKEND_DIR / "models" / "audio_embeddings.npz")
    parser.add_argument("--epochs", type=int, default=25)
    parser.add_argument("--sync-pgvector", action="store_true")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    audio_map = _load_audio_map(args.audio_npz)
    if args.from_db:
        catalog, interactions = _load_from_db(audio_map)
    else:
        catalog, interactions = _load_from_exports(args.exports_dir, audio_map)

    train_and_export_two_tower(
        catalog=catalog,
        interactions=interactions,
        out_dir=args.out_dir,
        epochs=args.epochs,
    )

    if args.sync_pgvector:
        from app.database import SessionLocal
        from app.two_tower import sync_npz_to_pgvector

        with SessionLocal() as db:
            synced = sync_npz_to_pgvector(db, args.out_dir / "two_tower_items.npz")
        logger.info("Synced %d vectors to pgvector track_embeddings", synced)


if __name__ == "__main__":
    main()
