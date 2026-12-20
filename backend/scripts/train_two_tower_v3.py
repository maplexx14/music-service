"""Обучение и сравнение Two-Tower v3 (Этап 4+) на том же хронологическом 20% holdout.

Что добавлено поверх ``two-tower-v2-audio-dynamic``:
1. **Hard negatives из реальных скипов/дизлайков** — контрастивная потеря учитывает
   не только in-batch случайные негативы, но и треки, которые конкретный пользователь
   явно пропустил или дизлайкнул (``hinge / softplus margin loss``).
2. **Популярность на входе ItemTower** — ``log1p(play_count)`` и ``log1p(unique_listener_count)``,
   нормированные по каталогу (работает и для холодных треков без ``item_idx``).
3. **Компактные текстовые эмбеддинги ``title + artist + album`` (32d)** —
   хэшированный char n-gram (3–5) вектор + SVD/L2-norm (устойчив к кириллице,
   транслиту, опечаткам и пустому ``genre``).
4. **Индикатор наличия аудио + 16d аудио-эмбеддинг** (не теряем разницу между
   «аудио не анализировалось» и «нулевой сигнал»).

Сравнивает напрямую с ``two-tower-v2-audio-dynamic``:
- Static Recall@20 / @50 / @100
- Dynamic Recall@20 / @50 / @100
И сохраняет артефакты в ``models/two_tower_v3_candidate/`` (либо в ``models/`` при ``--promote``).
"""
from __future__ import annotations

import argparse
from collections import deque
import csv
import hashlib
import json
import math
from pathlib import Path
import random
import re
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

EMB_DIM = 64
TEXT_HASH_DIM = 512
TEXT_EMB_DIM = 32
DYNAMIC_RECENT_WINDOW = 15
DYNAMIC_DECAY = 0.88

_TOKEN_CLEAN = re.compile(r"[^\w\s]+", re.UNICODE)


def _text_hash_vec(text: str, dim: int = TEXT_HASH_DIM) -> np.ndarray:
    """Детерминированный signed feature-hashing для char 3..5-грамм (кириллица + латиница)."""
    cleaned = _TOKEN_CLEAN.sub(" ", (text or "").lower()).strip()
    cleaned = re.sub(r"\s+", " ", cleaned)
    vec = np.zeros(dim, dtype=np.float32)
    if not cleaned:
        return vec
    padded = f" {cleaned} "
    # Char 3..5-grams (подстроки ловят общие корни, коллабы и вариации названий)
    length = len(padded)
    for n in (3, 4, 5):
        if length < n:
            continue
        for i in range(length - n + 1):
            gram = padded[i : i + n]
            h = hashlib.blake2b(gram.encode("utf-8", "ignore"), digest_size=4).digest()
            val = int.from_bytes(h, "little")
            idx = val % dim
            sign = 1.0 if ((val >> 31) & 1) == 0 else -1.0
            vec[idx] += sign
    norm = float(np.linalg.norm(vec))
    if norm > 1e-6:
        vec /= norm
    return vec


def _load_audio_map(npz_path: Optional[Path]) -> dict[str, np.ndarray]:
    if npz_path is None or not npz_path.is_file():
        return {}
    data = np.load(str(npz_path), allow_pickle=True)
    keys = data["item_keys"]
    embs = data["audio_embs"]
    return {str(k): np.asarray(embs[i], dtype=np.float32) for i, k in enumerate(keys)}


def _load_v3_from_exports(exports_dir: Path, audio_map: dict[str, np.ndarray]):
    catalog: dict[str, dict[str, Any]] = {}
    tracks_by_id: dict[str, dict[str, Any]] = {}
    ext_to_id: dict[tuple[str, str], str] = {}
    zero_audio = np.zeros(AUDIO_EMB_DIM, dtype=np.float32)

    with (exports_dir / "tracks.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            tid = (r.get("id") or "").strip()
            src = (r.get("source") or "").strip().lower()
            ext = (r.get("external_id") or "").strip()
            raw_artist = r.get("artist") or ""
            raw_title = r.get("title") or ""
            raw_album = r.get("album") or ""
            artist = canonical_artist_key(raw_artist)
            genre = canonical_genre_key(r.get("genre"))
            try:
                duration = max(0.0, float(r.get("duration") or 0.0))
            except (TypeError, ValueError):
                duration = 0.0
            try:
                play_count = max(0.0, float(r.get("play_count") or 0.0))
            except (TypeError, ValueError):
                play_count = 0.0
            try:
                listener_count = max(0.0, float(r.get("unique_listener_count") or 0.0))
            except (TypeError, ValueError):
                listener_count = 0.0
            ikey = canonical_item_key(
                track_id=tid or None,
                source=src or None,
                external_id=ext or None,
                artist=raw_artist,
                title=raw_title,
            )
            avec = audio_map.get(ikey)
            if avec is None:
                avec = acoustic_features_to_vec16(r.get("acoustic_features"), duration=duration)
            meta = {
                "item_key": ikey,
                "artist": artist,
                "genre": genre,
                "duration": duration,
                "play_count": play_count,
                "listener_count": listener_count,
                "text": f"{raw_artist} {raw_title} {raw_album}",
                "audio_emb": avec,
                "has_audio": 1.0 if float(np.linalg.norm(avec)) > 1e-6 else 0.0,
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

            raw_artist = r.get("artist") or ""
            raw_title = r.get("title") or ""
            ikey = canonical_item_key(
                track_id=tid or None,
                source=src or None,
                external_id=ext or None,
                artist=raw_artist,
                title=raw_title,
            )
            if ikey == "unknown":
                continue
            if ikey not in catalog:
                avec = tmeta["audio_emb"] if tmeta else audio_map.get(ikey, zero_audio)
                catalog[ikey] = {
                    "item_key": ikey,
                    "artist": canonical_artist_key(raw_artist),
                    "genre": tmeta["genre"] if tmeta else "unknown",
                    "duration": tmeta["duration"] if tmeta else 180.0,
                    "play_count": tmeta["play_count"] if tmeta else 0.0,
                    "listener_count": tmeta["listener_count"] if tmeta else 0.0,
                    "text": f"{raw_artist} {raw_title}",
                    "audio_emb": avec,
                    "has_audio": 1.0 if float(np.linalg.norm(avec)) > 1e-6 else 0.0,
                }
            interactions.append((r.get("shown_at") or "", uid, ikey, bool(st.good)))

    interactions.sort(key=lambda x: x[0])
    return catalog, interactions


def _weighted_recent_vector(recent_indices: deque[int], cat_embs: np.ndarray, decay: float = DYNAMIC_DECAY) -> Optional[np.ndarray]:
    if not recent_indices:
        return None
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


def main() -> None:
    parser = argparse.ArgumentParser(description="Train and evaluate Two-Tower v3")
    parser.add_argument("--exports-dir", type=Path, default=BACKEND_DIR.parent.parent / "exports")
    parser.add_argument("--audio-npz", type=Path, default=BACKEND_DIR / "models" / "audio_embeddings.npz")
    parser.add_argument("--out-dir", type=Path, default=BACKEND_DIR / "models" / "two_tower_v3_candidate")
    parser.add_argument("--epochs", type=int, default=30)
    parser.add_argument("--batch-size", type=int, default=256)
    parser.add_argument("--lr", type=float, default=2e-3)
    parser.add_argument("--temperature", type=float, default=0.07)
    parser.add_argument("--hard-neg-weight", type=float, default=0.35)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--export", action="store_true", help="Обучить финальную модель на 100% данных и экспортировать ONNX/NPZ/meta")
    args = parser.parse_args()

    import torch
    import torch.nn as nn
    import torch.nn.functional as F
    from torch.utils.data import DataLoader, TensorDataset

    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)

    audio_map = _load_audio_map(args.audio_npz)
    catalog, interactions = _load_v3_from_exports(args.exports_dir, audio_map)

    positives = [(ts, u, ik) for ts, u, ik, good in interactions if good]
    split = int(len(positives) * 0.80)
    train_pos = positives[:split]
    test_pos = positives[split:]
    cutoff_ts = positives[split][0] if test_pos else ""

    # Только негативы СТРОГО до cutoff_ts для честной оценки без утечки
    train_negs_by_user: dict[str, list[str]] = {}
    all_negs_by_user: dict[str, list[str]] = {}
    for ts, u, ik, good in interactions:
        if good:
            continue
        all_negs_by_user.setdefault(u, []).append(ik)
        if not cutoff_ts or ts < cutoff_ts:
            train_negs_by_user.setdefault(u, []).append(ik)

    all_items = sorted(catalog.keys())
    all_users = sorted({u for _, u, _ in positives})
    all_artists = sorted({m["artist"] for m in catalog.values() if m["artist"]})
    all_genres = sorted({m["genre"] for m in catalog.values() if m["genre"]})

    user_map = {u: i + 1 for i, u in enumerate(all_users)}
    artist_map = {a: i + 1 for i, a in enumerate(all_artists)}
    genre_map = {g: i + 1 for i, g in enumerate(all_genres)}
    item_map = {ik: i + 1 for i, ik in enumerate(all_items)}

    # Числовые признаки: duration + log1p(play_count) + log1p(listener_count) + has_audio
    durs = np.array([min(1200.0, max(0.0, float(m["duration"]))) for m in catalog.values()], dtype=np.float64)
    nz_durs = durs[durs > 0]
    dur_mean = float(nz_durs.mean()) if len(nz_durs) > 0 else 180.0
    dur_std = float(nz_durs.std()) if len(nz_durs) > 1 and nz_durs.std() > 1e-3 else 60.0

    lplays = np.array([math.log1p(max(0.0, float(m["play_count"]))) for m in catalog.values()], dtype=np.float64)
    lp_mean = float(lplays.mean())
    lp_std = max(1e-3, float(lplays.std()))

    llist = np.array([math.log1p(max(0.0, float(m["listener_count"]))) for m in catalog.values()], dtype=np.float64)
    ll_mean = float(llist.mean())
    ll_std = max(1e-3, float(llist.std()))

    def _num_vec(m: dict[str, Any]) -> list[float]:
        d = min(1200.0, max(0.0, float(m["duration"] or 0.0)))
        if d <= 0.0:
            d = dur_mean
        return [
            float((d - dur_mean) / dur_std),
            float((math.log1p(max(0.0, float(m["play_count"]))) - lp_mean) / lp_std),
            float((math.log1p(max(0.0, float(m["listener_count"]))) - ll_mean) / ll_std),
            float(m.get("has_audio", 0.0)),
        ]

    # Компактная текстовая проекция title+artist+album -> 32d (PCA/SVD по случайному поднабору каталога)
    print(f"[1/4] Построение текстовых эмбеддингов (title+artist+album -> {TEXT_EMB_DIM}d) для {len(all_items)} треков ...")
    hash_mat = np.vstack([_text_hash_vec(catalog[k]["text"]) for k in all_items]).astype(np.float32)
    sample_idx = np.random.choice(len(all_items), size=min(8000, len(all_items)), replace=False)
    sample_mat = hash_mat[sample_idx]
    text_mean = sample_mat.mean(axis=0, keepdims=True)
    _, _, vt = np.linalg.svd(sample_mat - text_mean, full_matrices=False)
    text_proj = vt[:TEXT_EMB_DIM].T.astype(np.float32)  # (512, 32)
    text_embs_all = (hash_mat - text_mean) @ text_proj
    text_norms = np.linalg.norm(text_embs_all, axis=1, keepdims=True)
    text_embs_all = np.divide(text_embs_all, np.maximum(text_norms, 1e-6)).astype(np.float32)

    # Предвычисляем массивы всего каталога (для быстрого сэмплирования hard negatives и инференса)
    cat_item_idx = np.array([item_map[k] for k in all_items], dtype=np.int64)
    cat_artist_idx = np.array([artist_map.get(catalog[k]["artist"], 0) for k in all_items], dtype=np.int64)
    cat_genre_idx = np.array([genre_map.get(catalog[k]["genre"], 0) for k in all_items], dtype=np.int64)
    cat_num = np.array([_num_vec(catalog[k]) for k in all_items], dtype=np.float32)
    cat_audio = np.vstack([catalog[k]["audio_emb"] for k in all_items]).astype(np.float32)

    # Собираем 1-based? нет, 0-based индекс в массивах каталога
    item_to_row = {k: i for i, k in enumerate(all_items)}

    class UserTowerV3(nn.Module):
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
            return F.normalize(e + 0.5 * self.net(e), p=2, dim=-1)

    class ItemTowerV3(nn.Module):
        def __init__(self, num_items: int, num_artists: int, num_genres: int, emb_dim: int = EMB_DIM) -> None:
            super().__init__()
            self.item_emb = nn.Embedding(num_items + 1, 48, padding_idx=0)
            self.artist_emb = nn.Embedding(num_artists + 1, 48, padding_idx=0)
            self.genre_emb = nn.Embedding(num_genres + 1, 12, padding_idx=0)
            self.num_proj = nn.Linear(4, 16)
            self.audio_proj = nn.Sequential(nn.Linear(AUDIO_EMB_DIM, 24), nn.LayerNorm(24), nn.SiLU())
            self.text_proj = nn.Sequential(nn.Linear(TEXT_EMB_DIM, 32), nn.LayerNorm(32), nn.SiLU())
            in_dim = 48 + 48 + 12 + 16 + 24 + 32
            self.mlp = nn.Sequential(
                nn.Linear(in_dim, 160),
                nn.LayerNorm(160),
                nn.SiLU(),
                nn.Dropout(0.20),
                nn.Linear(160, emb_dim),
            )

        def forward(
            self,
            item_idx: torch.Tensor,
            artist_idx: torch.Tensor,
            genre_idx: torch.Tensor,
            num_feats: torch.Tensor,
            audio_emb: torch.Tensor,
            text_emb: torch.Tensor,
        ) -> torch.Tensor:
            h = torch.cat(
                [
                    self.item_emb(item_idx),
                    self.artist_emb(artist_idx),
                    self.genre_emb(genre_idx),
                    self.num_proj(num_feats),
                    self.audio_proj(audio_emb),
                    self.text_proj(text_emb),
                ],
                dim=-1,
            )
            return F.normalize(self.mlp(h), p=2, dim=-1)

    def _fit_v3(pairs: list[tuple[str, str, str]], negs_map: dict[str, list[str]]):
        u_arr = np.array([user_map.get(u, 0) for _, u, _ in pairs], dtype=np.int64)
        pos_rows = np.array([item_to_row[ik] for _, _, ik in pairs], dtype=np.int64)
        # Для каждой пары заранее привязываем список 0-based индексов явных негативов юзера
        neg_lists = [
            [item_to_row[nik] for nik in negs_map.get(u, []) if nik in item_to_row]
            for _, u, _ in pairs
        ]
        n_pairs = len(pairs)
        order_idx = np.arange(n_pairs)

        u_tower = UserTowerV3(len(user_map), EMB_DIM)
        i_tower = ItemTowerV3(len(all_items), len(artist_map), len(genre_map), EMB_DIM)
        optimizer = torch.optim.AdamW(
            list(u_tower.parameters()) + list(i_tower.parameters()),
            lr=args.lr,
            weight_decay=2e-4,
        )
        scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs, eta_min=1e-4)

        t_item_idx = torch.from_numpy(cat_item_idx)
        t_artist_idx = torch.from_numpy(cat_artist_idx)
        t_genre_idx = torch.from_numpy(cat_genre_idx)
        t_num = torch.from_numpy(cat_num)
        t_audio = torch.from_numpy(cat_audio)
        t_text = torch.from_numpy(text_embs_all)

        rng = np.random.default_rng(args.seed)
        bs = min(args.batch_size, n_pairs)

        for _ep in range(args.epochs):
            u_tower.train()
            i_tower.train()
            rng.shuffle(order_idx)
            for start in range(0, n_pairs, bs):
                b_idx = order_idx[start : start + bs]
                if len(b_idx) < 2:
                    continue
                bu = torch.from_numpy(u_arr[b_idx])
                p_r = pos_rows[b_idx]
                bi = t_item_idx[p_r]
                drop_mask = torch.rand(bi.shape) < 0.35
                bi_in = bi.masked_fill(drop_mask, 0)

                u_vec = u_tower(bu)
                p_vec = i_tower(bi_in, t_artist_idx[p_r], t_genre_idx[p_r], t_num[p_r], t_audio[p_r], t_text[p_r])

                # In-batch InfoNCE loss
                logits = torch.matmul(u_vec, p_vec.T) / args.temperature
                targets = torch.arange(len(b_idx), dtype=torch.long)
                loss_infonce = F.cross_entropy(logits, targets)

                # Hard-negative margin loss по реальным скипам/дизлайкам каждого пользователя
                hn_rows = []
                hn_mask = []
                for idx_in_pairs in b_idx:
                    nl = neg_lists[idx_in_pairs]
                    if nl:
                        hn_rows.append(nl[int(rng.integers(0, len(nl)))])
                        hn_mask.append(1.0)
                    else:
                        hn_rows.append(0)
                        hn_mask.append(0.0)
                hn_r = np.asarray(hn_rows, dtype=np.int64)
                hn_m = torch.tensor(hn_mask, dtype=torch.float32)
                h_i = t_item_idx[hn_r]
                h_drop = torch.rand(h_i.shape) < 0.35
                n_vec = i_tower(h_i.masked_fill(h_drop, 0), t_artist_idx[hn_r], t_genre_idx[hn_r], t_num[hn_r], t_audio[hn_r], t_text[hn_r])

                pos_sim = (u_vec * p_vec).sum(dim=-1)
                neg_sim = (u_vec * n_vec).sum(dim=-1)
                # Хотим pos_sim - neg_sim >= 0.25
                loss_hn = (F.softplus((neg_sim - pos_sim + 0.25) / 0.15) * hn_m).sum() / hn_m.sum().clamp_min(1.0)

                loss = loss_infonce + args.hard_neg_weight * loss_hn
                optimizer.zero_grad()
                loss.backward()
                torch.nn.utils.clip_grad_norm_(list(u_tower.parameters()) + list(i_tower.parameters()), 2.0)
                optimizer.step()
            scheduler.step()

        u_tower.eval()
        i_tower.eval()
        return u_tower, i_tower

    def _encode_catalog(i_tower: ItemTowerV3) -> np.ndarray:
        n_cat = len(all_items)
        embs = np.empty((n_cat, EMB_DIM), dtype=np.float32)
        chunk = 2048
        with torch.no_grad():
            for start in range(0, n_cat, chunk):
                end = min(n_cat, start + chunk)
                embs[start:end] = i_tower(
                    torch.from_numpy(cat_item_idx[start:end]),
                    torch.from_numpy(cat_artist_idx[start:end]),
                    torch.from_numpy(cat_genre_idx[start:end]),
                    torch.from_numpy(cat_num[start:end]),
                    torch.from_numpy(cat_audio[start:end]),
                    torch.from_numpy(text_embs_all[start:end]),
                ).numpy()
        return embs

    print(f"[2/4] Обучение Two-Tower v3 (train={len(train_pos)}, holdout={len(test_pos)}, catalog={len(all_items)}) ...")
    u_eval, i_eval = _fit_v3(train_pos, train_negs_by_user)
    cat_embs_eval = _encode_catalog(i_eval)

    # Инициализируем историю последних 15 позитивов каждого пользователя по train_pos
    recent_pos: dict[str, deque[int]] = {}
    for _, u, ik in train_pos:
        if ik in item_to_row:
            recent_pos.setdefault(u, deque(maxlen=DYNAMIC_RECENT_WINDOW)).append(item_to_row[ik])

    train_users = {u for _, u, _ in train_pos}
    with torch.no_grad():
        static_user_vecs = {
            u: u_eval(torch.tensor([user_map[u]], dtype=torch.long)).numpy()[0]
            for u in train_users
        }

    # Оцениваем Static и Dynamic + популярность-бленд (альфа=0.0 — чистый косинус, без трюков)
    static_hits = [0, 0, 0]
    dyn_hits = [0, 0, 0]
    dyn_only_hits = [0, 0, 0]
    total_static = 0
    total_dyn = 0

    for _, u, ik in test_pos:
        if ik not in item_to_row:
            continue
        target_idx = item_to_row[ik]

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

        dq = recent_pos.setdefault(u, deque(maxlen=DYNAMIC_RECENT_WINDOW))
        dyn_vec = _weighted_recent_vector(dq, cat_embs_eval)
        if dyn_vec is not None:
            # Чистый динамический вектор (100% последние лайки)
            do_scores = cat_embs_eval @ dyn_vec
            do_top100 = np.argpartition(do_scores, -100)[-100:]
            do_top100 = do_top100[np.argsort(do_scores[do_top100])[::-1]]
            if target_idx in do_top100[:20]:
                dyn_only_hits[0] += 1
            if target_idx in do_top100[:50]:
                dyn_only_hits[1] += 1
            if target_idx in do_top100:
                dyn_only_hits[2] += 1

            # Бленд 0.70 dynamic + 0.30 static (как в проде)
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

        dq.append(target_idx)

    metrics = {
        "static_recall_at_20": round(static_hits[0] / max(1, total_static), 4),
        "static_recall_at_50": round(static_hits[1] / max(1, total_static), 4),
        "static_recall_at_100": round(static_hits[2] / max(1, total_static), 4),
        "dynamic_only_recall_at_20": round(dyn_only_hits[0] / max(1, total_dyn), 4),
        "dynamic_only_recall_at_50": round(dyn_only_hits[1] / max(1, total_dyn), 4),
        "dynamic_only_recall_at_100": round(dyn_only_hits[2] / max(1, total_dyn), 4),
        "dynamic_blend_recall_at_20": round(dyn_hits[0] / max(1, total_dyn), 4),
        "dynamic_blend_recall_at_50": round(dyn_hits[1] / max(1, total_dyn), 4),
        "dynamic_blend_recall_at_100": round(dyn_hits[2] / max(1, total_dyn), 4),
        "n_static": total_static,
        "n_dynamic": total_dyn,
    }
    print("[3/4] Результаты Two-Tower v3 (на том же хронологическом 20% holdout):")
    print(json.dumps(metrics, indent=2))
    print(f"      (Для сравнения v2: static=0.0117/0.0314/0.0790 | dynamic_blend=0.0244/0.0528/0.0920)")

    # Сохраняем кандидата и метрики
    args.out_dir.mkdir(parents=True, exist_ok=True)
    (args.out_dir / "two_tower_v3_metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"[4/4] Метрики сохранены в {args.out_dir / 'two_tower_v3_metrics.json'}")

    if args.export:
        import onnxruntime as ort

        print(f"[EXPORT] Финальное обучение Two-Tower v3 на всех {len(positives)} позитивных парах ...")
        u_final, i_final = _fit_v3(positives, all_negs_by_user)
        cat_embs_final = _encode_catalog(i_final)

        user_onnx = args.out_dir / "two_tower_user.onnx"
        item_onnx = args.out_dir / "two_tower_item.onnx"
        items_npz = args.out_dir / "two_tower_items.npz"
        text_proj_npz = args.out_dir / "two_tower_text_proj.npz"
        meta_json = args.out_dir / "two_tower_meta.json"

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
                torch.zeros((2, 4), dtype=torch.float32),
                torch.zeros((2, AUDIO_EMB_DIM), dtype=torch.float32),
                torch.zeros((2, TEXT_EMB_DIM), dtype=torch.float32),
            ),
            str(item_onnx),
            input_names=["item_idx", "artist_idx", "genre_idx", "num_feats", "audio_emb", "text_emb"],
            output_names=["item_emb"],
            dynamic_axes={
                "item_idx": {0: "batch"},
                "artist_idx": {0: "batch"},
                "genre_idx": {0: "batch"},
                "num_feats": {0: "batch"},
                "audio_emb": {0: "batch"},
                "text_emb": {0: "batch"},
                "item_emb": {0: "batch"},
            },
            opset_version=17,
            dynamo=False,
        )

        # Быстрая валидация экспортированных ONNX-сессий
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
                "num_feats": np.zeros((1, 4), dtype=np.float32),
                "audio_emb": np.zeros((1, AUDIO_EMB_DIM), dtype=np.float32),
                "text_emb": np.zeros((1, TEXT_EMB_DIM), dtype=np.float32),
            },
        )[0]
        assert u_out.shape == (1, EMB_DIM) and i_out.shape == (1, EMB_DIM)

        np.savez_compressed(
            str(items_npz),
            item_keys=np.array(all_items, dtype=object),
            embeddings=cat_embs_final.astype(np.float32),
        )
        np.savez_compressed(
            str(text_proj_npz),
            text_mean=text_mean.astype(np.float32),
            text_proj=text_proj.astype(np.float32),
        )

        meta = {
            "version": "two-tower-v3-hn-pop-text",
            "emb_dim": EMB_DIM,
            "audio_dim": AUDIO_EMB_DIM,
            "text_dim": TEXT_EMB_DIM,
            "text_hash_dim": TEXT_HASH_DIM,
            "dynamic_window": DYNAMIC_RECENT_WINDOW,
            "dynamic_decay": DYNAMIC_DECAY,
            "user_map": user_map,
            "artist_map": artist_map,
            "genre_map": genre_map,
            "dur_scaler": {"mean": round(dur_mean, 4), "std": round(dur_std, 4)},
            "play_scaler": {"mean": round(lp_mean, 4), "std": round(lp_std, 4)},
            "listener_scaler": {"mean": round(ll_mean, 4), "std": round(ll_std, 4)},
            "metrics": {
                "catalog_size": len(all_items),
                "n_positives": len(positives),
                **metrics,
            },
        }
        meta_json.write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
        print(
            f"[EXPORT] Готово: {user_onnx.name} ({user_onnx.stat().st_size/1024:.1f} KB), "
            f"{item_onnx.name} ({item_onnx.stat().st_size/1024:.1f} KB), "
            f"{items_npz.name} ({items_npz.stat().st_size/1024:.1f} KB), "
            f"{text_proj_npz.name} ({text_proj_npz.stat().st_size/1024:.1f} KB), "
            f"{meta_json.name} ({meta_json.stat().st_size/1024:.1f} KB)"
        )


if __name__ == "__main__":
    main()
