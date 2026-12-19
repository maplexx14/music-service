"""Переобучение ансамбля с 38-м признаком tt_score (Этап 4) и полный бенчмарк скора системы.

Сравнивает на одном и том же хронологическом 20% holdout (``exports/``):
1. Baseline (ручной скор ``recommendation_scoring``).
2. Ансамбль Этапа 1 (37 признаков: ``catboost_ranker.cbm`` + ``modern_rec_ranker.onnx``).
3. Ансамбль Этапа 4 (38 признаков: 37 + сквозная фича ``tt_score`` от динамического
   UserTower + аудио-ItemTower, переобученные CatBoost + PyTorch ModernRecRanker ONNX).
4. Метрики Two-Tower (Static vs Dynamic UserTower + Audio: Recall@20 / @50 / @100).
5. Метрики Diversity Reranker (доля уникальных артистов в топ-20 до и после).
"""
from __future__ import annotations

from collections import deque
import csv
from datetime import datetime, timezone
import json
import math
from pathlib import Path
import random
import shutil
import sys
from typing import Any

import numpy as np

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.diversity import diversity_rerank, primary_artist_key
from app.feedback_labels import FEEDBACK_EVENT_TYPES, OutcomeTracker
from app.rec_features import (
    BIN_COLS,
    CAT_COLS,
    CATBOOST_FEATURE_NAMES,
    CONT_COLS,
    GLOBAL_PRIOR_DEFAULT,
    SESSION_TTL_SECONDS,
    QuantileNormalizer,
    canonical_artist_key,
    canonical_genre_key,
    canonical_item_key,
    canonical_origin_key,
    empty_user_profile,
    extract_candidate_features,
    rank_average_scores,
)


def _parse_ts(raw: str) -> float:
    text = (raw or "").strip()
    if not text:
        return 0.0
    if text.endswith("+00"):
        text = text + ":00"
    elif text.endswith("Z"):
        text = text[:-1] + "+00:00"
    return datetime.fromisoformat(text).timestamp()


def _d_ident(tid: str, src: str, ext: str):
    if tid:
        return f"local:{tid}"
    if src and ext:
        return f"{src}:{ext}"
    return None


def build_stage4_benchmark_dataset(exports_dir: Path, models_dir: Path, prior: float):
    """Собирает хронологический датасет (37 признаков + 38-й tt_score) без утечки из будущего."""
    # Загружаем предвычисленные 64-мерные векторы каталога Two-Tower (Этап 4 с аудио)
    npz_data = np.load(str(models_dir / "two_tower_items.npz"), allow_pickle=True)
    tt_keys = npz_data["item_keys"]
    tt_embs = npz_data["embeddings"].astype(np.float32)
    tt_emb_by_key = {str(k): tt_embs[i] for i, k in enumerate(tt_keys)}

    # Загружаем статичный UserTower (ONNX) для бленда с динамическим вектором
    import onnxruntime as ort
    tt_meta = json.loads((models_dir / "two_tower_meta.json").read_text(encoding="utf-8"))
    tt_user_map = tt_meta.get("user_map") or {}
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    u_sess = ort.InferenceSession(str(models_dir / "two_tower_user.onnx"), sess_options=opts, providers=["CPUExecutionProvider"])

    static_u_cache: dict[str, np.ndarray] = {}
    for uid, uidx in tt_user_map.items():
        static_u_cache[uid] = u_sess.run(None, {"user_idx": np.array([int(uidx)], dtype=np.int64)})[0][0].astype(np.float32)

    tracks_by_id: dict[str, dict[str, Any]] = {}
    ext_to_id: dict[tuple[str, str], str] = {}
    with (exports_dir / "tracks.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            tid = (r.get("id") or "").strip()
            src = (r.get("source") or "").strip().lower()
            ext = (r.get("external_id") or "").strip()
            meta = {
                "source": src,
                "external_id": ext,
                "genre": (r.get("genre") or "").strip(),
                "duration": float(r.get("duration") or 0.0),
                "artist": r.get("artist") or "",
                "title": r.get("title") or "",
            }
            if tid:
                tracks_by_id[tid] = meta
            if src and ext:
                ext_to_id[(src, ext)] = tid

    outcomes: dict[tuple[str, str], OutcomeTracker] = {}
    imp_ts_map: dict[tuple[str, str], float] = {}
    with (exports_dir / "recommendation_events.csv").open(encoding="utf-8") as f:
        events = list(csv.DictReader(f))
    events.sort(key=lambda r: (r["occurred_at"], r["id"]))

    for r in events:
        req = r["request_id"]
        if not req:
            continue
        k = _d_ident(r["track_id"], r["source"], r["external_id"])
        if not k:
            continue
        et = r["event_type"]
        if et == "impression":
            imp_ts_map.setdefault((req, k), _parse_ts(r["occurred_at"]))
        elif et in FEEDBACK_EVENT_TYPES:
            val = float(r["value"]) if r["value"] else None
            outcomes.setdefault((req, k), OutcomeTracker()).add(et, val)

    raw_rows = []
    with (exports_dir / "recommendation_impressions.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r["surface"] != "flow" or not r["request_id"]:
                continue
            req = r["request_id"]
            k = _d_ident(r["track_id"], r["source"], r["external_id"])
            st = outcomes.get((req, k))
            used_k = k
            if st is None and not r["track_id"] and r["source"] and r["external_id"]:
                lid = ext_to_id.get((r["source"].lower(), r["external_id"]))
                if lid:
                    st = outcomes.get((req, f"local:{lid}"))
                    used_k = f"local:{lid}"
            if st is None or st.label is None:
                continue
            ts = imp_ts_map.get((req, used_k)) or imp_ts_map.get((req, k)) or _parse_ts(r["shown_at"])
            raw_rows.append((r["shown_at"], int(r["position"] or 0), ts, r, 1 if st.good else 0))

    raw_rows.sort(key=lambda x: (x[0], x[1]))

    user_profiles: dict[str, dict[str, Any]] = {}
    item_stats: dict[str, list[float]] = {}
    sessions: dict[str, tuple[int, float]] = {}
    recent_pos_vecs: dict[str, deque[np.ndarray]] = {}

    feat_rows: list[dict[str, Any]] = []
    targets: list[int] = []
    baselines: list[float] = []
    artists_list: list[str] = []

    for _shown_str, pos, ts, r, y in raw_rows:
        uid = r["user_id"]
        tid = r["track_id"]
        src = (r["source"] or "").strip().lower()
        ext = (r["external_id"] or "").strip()
        tmeta = tracks_by_id.get(tid) or (tracks_by_id.get(ext_to_id.get((src, ext), "")) if src and ext else None)
        if tmeta and (not src or src == "local") and tmeta["source"] and tmeta["external_id"]:
            src, ext = tmeta["source"], tmeta["external_id"]

        artist = r["artist"] or (tmeta["artist"] if tmeta else "")
        title = r["title"] or (tmeta["title"] if tmeta else "")
        genre = tmeta["genre"] if tmeta else ""
        dur = tmeta["duration"] if tmeta else 0.0
        fdict = json.loads(r["features"]) if r["features"] and r["features"] != "null" else None
        ikey = canonical_item_key(track_id=tid or None, source=src or None, external_id=ext or None, artist=artist, title=title)

        prev_s = sessions.get(uid)
        if prev_s is None or (ts - prev_s[1]) > SESSION_TTL_SECONDS or ts < prev_s[1]:
            step, dt = 0, None
        else:
            step, dt = prev_s[0], max(0.0, ts - prev_s[1])

        # Вычисляем строго каузальный tt_score по динамическому вектору (последние 15 позитивов) + аудио-ItemTower
        i_vec = tt_emb_by_key.get(ikey)
        dq = recent_pos_vecs.get(uid)
        tt_score = 0.0
        if i_vec is not None:
            dyn_vec = None
            if dq:
                vecs = []
                ws = []
                w = 1.0
                for v in reversed(dq):
                    vecs.append(v)
                    ws.append(w)
                    w *= 0.88
                avg = (np.vstack(vecs) * np.asarray(ws, dtype=np.float32)[:, None]).sum(axis=0)
                nrm = float(np.linalg.norm(avg))
                if nrm > 1e-6:
                    dyn_vec = avg / nrm
            s_vec = static_u_cache.get(uid)
            if dyn_vec is not None and s_vec is not None:
                u_vec = 0.70 * dyn_vec + 0.30 * s_vec
                u_vec /= max(float(np.linalg.norm(u_vec)), 1e-6)
            else:
                u_vec = dyn_vec if dyn_vec is not None else s_vec
            if u_vec is not None:
                tt_score = float(np.dot(u_vec, i_vec))

        prof = user_profiles.setdefault(uid, empty_user_profile())
        ist = item_stats.setdefault(ikey, [0, 0.0])
        hr = float(datetime.fromtimestamp(ts, tz=timezone.utc).hour)

        row = extract_candidate_features(
            features_dict=fdict,
            artist=artist,
            title=title,
            genre=genre,
            duration=dur,
            source=src,
            surface="flow",
            position=float(pos),
            hour=hr,
            sess_step=step,
            sess_dt=dt,
            user_profile=prof,
            item_cnt=int(ist[0]),
            item_pos_sum=float(ist[1]),
            prior=prior,
            tt_score=tt_score,
        )
        feat_rows.append(row)
        targets.append(y)
        baselines.append(float(r["score"] or 0.0))
        artists_list.append(artist)

        # Каузальное обновление счётчиков и динамического буфера ПОСЛЕ фиксации признаков
        yf = float(y)
        prof["u"][0] += 1
        prof["u"][1] += yf
        ua = prof["ua"].setdefault(canonical_artist_key(artist), [0, 0.0])
        ua[0] += 1
        ua[1] += yf
        uo = prof["uo"].setdefault(canonical_origin_key((fdict or {}).get("origin"), src), [0, 0.0])
        uo[0] += 1
        uo[1] += yf
        ug = prof["ug"].setdefault(canonical_genre_key(genre), [0, 0.0])
        ug[0] += 1
        ug[1] += yf
        prof["prev_target_2"] = prof["prev_target_1"]
        prof["prev_target_1"] = yf
        ist[0] += 1
        ist[1] += yf
        sessions[uid] = (step + 1, max(ts, prev_s[1] if prev_s else ts))
        if y == 1 and i_vec is not None:
            recent_pos_vecs.setdefault(uid, deque(maxlen=15)).append(i_vec)

    return feat_rows, np.asarray(targets, dtype=np.int64), np.asarray(baselines, dtype=np.float64), artists_list, tt_meta


def main() -> None:
    from catboost import CatBoostClassifier, Pool
    import onnxruntime as ort
    from sklearn.metrics import roc_auc_score
    from sklearn.preprocessing import QuantileTransformer
    import torch
    import torch.nn as nn
    from torch.utils.data import DataLoader, TensorDataset

    random.seed(42)
    np.random.seed(42)
    torch.manual_seed(42)

    exports_dir = BACKEND_DIR.parent.parent / "exports"
    models_dir = BACKEND_DIR / "models"
    meta_path = models_dir / "modern_rec_ranker_meta.json"
    orig_meta = json.loads(meta_path.read_text(encoding="utf-8"))
    prior = float(orig_meta.get("prior", GLOBAL_PRIOR_DEFAULT))

    print("[1/5] Сборка каузального датасета (37 признаков + 38-й tt_score) ...")
    rows, y, baselines, artists_list, tt_meta = build_stage4_benchmark_dataset(exports_dir, models_dir, prior)
    n = len(rows)
    split = int(n * 0.80)
    rows_tr, y_tr = rows[:split], y[:split]
    rows_te, y_te = rows[split:], y[split:]
    base_te = baselines[split:]

    baseline_auc = float(roc_auc_score(y_te, base_te))
    print(f"      n={n} (train={len(y_tr)}, holdout={len(y_te)}) | Baseline ROC-AUC: {baseline_auc:.4f}")

    # ─── 2. Проверка исходного ансамбля Этапа 1 (37 признаков) на том же holdout ───
    print("[2/5] Оценка ансамбля Этапа 1 (37 признаков, текущие модели в models/) ...")
    from app.rec_ensemble import RecEnsembleRanker

    stage1_ranker = RecEnsembleRanker(models_dir=models_dir, threads=2)
    assert stage1_ranker.load_and_warmup(), stage1_ranker._load_error
    s1_ens, s1_cb, s1_nn = stage1_ranker._predict_feature_rows(rows_te)
    s1_cb_auc = float(roc_auc_score(y_te, s1_cb))
    s1_nn_auc = float(roc_auc_score(y_te, s1_nn))
    s1_ens_auc = float(roc_auc_score(y_te, s1_ens))
    print(f"      Этап 1 (37 фич): CatBoost={s1_cb_auc:.4f} | ONNX={s1_nn_auc:.4f} | Ensemble(0.70/0.30)={s1_ens_auc:.4f}")

    # ─── 3. Переобучение ансамбля Этапа 4 с 38-м признаком tt_score ───
    print("[3/5] Переобучение CatBoost + ModernRecRanker ONNX с 38-м признаком tt_score ...")
    cont_cols_38 = list(CONT_COLS) + ["tt_score"]  # 28 непрерывных
    bin_cols_38 = list(BIN_COLS)                   # 6 бинарных
    cat_cols_38 = list(CAT_COLS)                   # 4 категориальных
    # Порядок 38 признаков CatBoost (cat_features = [34, 35, 36, 37])
    cb_cols_38 = list(CATBOOST_FEATURE_NAMES[:33]) + ["tt_score"] + list(CATBOOST_FEATURE_NAMES[33:])
    cb_cat_idx_38 = [34, 35, 36, 37]
    cat_set_38 = set(cb_cat_idx_38)

    def _to_cb_pool(rlist, labels=None):
        data = [
            [str(r.get(c) or "unknown") if i in cat_set_38 else float(r.get(c, 0.0)) for i, c in enumerate(cb_cols_38)]
            for r in rlist
        ]
        return Pool(data, label=labels, cat_features=cb_cat_idx_38)

    val_split = int(len(rows_tr) * 0.85)
    cb_probe = CatBoostClassifier(
        iterations=1600,
        learning_rate=0.03,
        depth=6,
        l2_leaf_reg=6.0,
        eval_metric="AUC",
        random_seed=42,
        thread_count=4,
        verbose=False,
    )
    cb_probe.fit(
        _to_cb_pool(rows_tr[:val_split], y_tr[:val_split]),
        eval_set=_to_cb_pool(rows_tr[val_split:], y_tr[val_split:]),
        early_stopping_rounds=150,
        verbose=False,
    )
    best_iters = max(250, int(cb_probe.get_best_iteration() * 1.1))
    cb_38 = CatBoostClassifier(
        iterations=best_iters,
        learning_rate=0.03,
        depth=6,
        l2_leaf_reg=6.0,
        eval_metric="AUC",
        random_seed=42,
        thread_count=4,
        verbose=False,
    )
    cb_38.fit(_to_cb_pool(rows_tr, y_tr), verbose=False)
    cb_38_te = cb_38.predict_proba(_to_cb_pool(rows_te))[:, 1]
    cb_38_auc = float(roc_auc_score(y_te, cb_38_te))

    # QuantileTransformer для 28 cont_cols (включая tt_score)
    cat_maps = orig_meta["cat_maps"]

    def _extract_nn_arrays(rlist):
        xc = np.array([[float(r.get(c, 0.0)) for c in cont_cols_38] for r in rlist], dtype=np.float64)
        xb = np.array([[float(r.get(c, 0.0)) for c in bin_cols_38] for r in rlist], dtype=np.float32)
        xcat = np.array(
            [
                [
                    int(cat_maps[c].get(str(r.get(c) or "unknown"), cat_maps[c].get("unknown", 0)))
                    for c in cat_cols_38
                ]
                for r in rlist
            ],
            dtype=np.int64,
        )
        return xc, xb, xcat

    xc_tr_raw, xb_tr, xcat_tr = _extract_nn_arrays(rows_tr)
    xc_te_raw, xb_te, xcat_te = _extract_nn_arrays(rows_te)

    qt = QuantileTransformer(n_quantiles=1000, output_distribution="normal", random_state=42)
    qt.fit(xc_tr_raw)
    qt_quantiles = qt.quantiles_.T.tolist()  # shape (28, 1000), совместимо с QuantileNormalizer
    qt_references = qt.references_.tolist()
    qnorm = QuantileNormalizer(qt_quantiles, qt_references, bounds_eps=1e-7)
    xc_tr = qnorm.transform(xc_tr_raw)
    xc_te = qnorm.transform(xc_te_raw)

    cat_dims = [max(cat_maps[c].values()) + 2 for c in cat_cols_38]

    class ModernRecRanker38(nn.Module):
        def __init__(self, n_cont: int, n_bin: int, cat_sizes: list[int], d_model: int = 128) -> None:
            super().__init__()
            self.cat_embs = nn.ModuleList([nn.Embedding(sz, 8) for sz in cat_sizes])
            in_dim = n_cont + n_bin + 8 * len(cat_sizes)
            self.in_proj = nn.Sequential(nn.Linear(in_dim, d_model), nn.LayerNorm(d_model), nn.SiLU())
            self.cross1_u = nn.Linear(d_model, 16, bias=False)
            self.cross1_v = nn.Linear(16, d_model)
            self.cross2_u = nn.Linear(d_model, 16, bias=False)
            self.cross2_v = nn.Linear(16, d_model)
            self.mlp = nn.Sequential(
                nn.LayerNorm(d_model),
                nn.Linear(d_model, d_model * 2),
                nn.SiLU(),
                nn.Dropout(0.25),
                nn.Linear(d_model * 2, d_model),
            )
            self.head = nn.Sequential(nn.LayerNorm(d_model * 2), nn.Dropout(0.15), nn.Linear(d_model * 2, 1))

        def forward(self, x_cont: torch.Tensor, x_bin: torch.Tensor, x_cat: torch.Tensor) -> torch.Tensor:
            embs = [emb(x_cat[:, i]) for i, emb in enumerate(self.cat_embs)]
            h0 = self.in_proj(torch.cat([x_cont, x_bin, *embs], dim=-1))
            hc1 = h0 * self.cross1_v(torch.tanh(self.cross1_u(h0))) + h0
            hc2 = h0 * self.cross2_v(torch.tanh(self.cross2_u(hc1))) + hc1
            hd = h0 + self.mlp(h0)
            return self.head(torch.cat([hc2, hd], dim=-1)).squeeze(-1)

    def _fit_nn(xc_f, xb_f, xcat_f, y_f, xc_v, xb_v, xcat_v, y_v, epochs=24):
        torch.manual_seed(42)
        m = ModernRecRanker38(len(cont_cols_38), len(bin_cols_38), cat_dims, d_model=128)
        opt = torch.optim.AdamW(m.parameters(), lr=1.5e-3, weight_decay=2e-3)
        sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=epochs, eta_min=5e-5)
        bce = nn.BCEWithLogitsLoss()
        ds = TensorDataset(
            torch.from_numpy(xc_f), torch.from_numpy(xb_f), torch.from_numpy(xcat_f),
            torch.from_numpy(y_f.astype(np.float32)),
        )
        loader = DataLoader(ds, batch_size=256, shuffle=True)
        best_auc, best_ep, best_st = -1.0, epochs, None
        for ep in range(1, epochs + 1):
            m.train()
            for bxc, bxb, bxcat, by in loader:
                opt.zero_grad()
                loss = bce(m(bxc, bxb, bxcat), by)
                loss.backward()
                torch.nn.utils.clip_grad_norm_(m.parameters(), 2.0)
                opt.step()
            sched.step()
            if xc_v is not None:
                m.eval()
                with torch.no_grad():
                    vp = m(torch.from_numpy(xc_v), torch.from_numpy(xb_v), torch.from_numpy(xcat_v)).numpy()
                va = float(roc_auc_score(y_v, vp))
                if va > best_auc:
                    best_auc, best_ep = va, ep
                    best_st = {k: v.detach().clone() for k, v in m.state_dict().items()}
        if best_st is not None:
            m.load_state_dict(best_st)
        m.eval()
        return m, best_ep, best_auc

    _, best_ep, val_nn_auc = _fit_nn(
        xc_tr[:val_split], xb_tr[:val_split], xcat_tr[:val_split], y_tr[:val_split],
        xc_tr[val_split:], xb_tr[val_split:], xcat_tr[val_split:], y_tr[val_split:],
        epochs=24,
    )
    nn_38, _, _ = _fit_nn(xc_tr, xb_tr, xcat_tr, y_tr, None, None, None, None, epochs=max(6, best_ep))
    with torch.no_grad():
        nn_38_te = nn_38(torch.from_numpy(xc_te), torch.from_numpy(xb_te), torch.from_numpy(xcat_te)).numpy()
    nn_38_auc = float(roc_auc_score(y_te, nn_38_te))
    ens_38_te = rank_average_scores(cb_38_te, nn_38_te, w_cb=0.70, w_nn=0.30)
    ens_38_auc = float(roc_auc_score(y_te, ens_38_te))
    print(f"      Этап 4 (38 фич + tt_score): CatBoost={cb_38_auc:.4f} | ONNX={nn_38_auc:.4f} | Ensemble(0.70/0.30)={ens_38_auc:.4f}")

    # Сохраняем обновлённый 38-призначный ансамбль (если он >= Этапа 1, иначе оставляем лучший в models/)
    backup_dir = models_dir / "stage1_backup"
    if not backup_dir.exists():
        backup_dir.mkdir(parents=True, exist_ok=True)
        for fname in ("catboost_ranker.cbm", "modern_rec_ranker.onnx", "modern_rec_ranker_meta.json"):
            shutil.copy2(models_dir / fname, backup_dir / fname)

    promoted = ens_38_auc >= s1_ens_auc
    target_dir = models_dir if promoted else (models_dir / "stage4_candidate")
    target_dir.mkdir(parents=True, exist_ok=True)
    cb_38.save_model(str(target_dir / "catboost_ranker.cbm"))
    torch.onnx.export(
        nn_38,
        (
            torch.zeros((2, len(cont_cols_38)), dtype=torch.float32),
            torch.zeros((2, len(bin_cols_38)), dtype=torch.float32),
            torch.zeros((2, len(cat_cols_38)), dtype=torch.long),
        ),
        str(target_dir / "modern_rec_ranker.onnx"),
        input_names=["x_cont", "x_bin", "x_cat"],
        output_names=["logit"],
        dynamic_axes={
            "x_cont": {0: "batch"},
            "x_bin": {0: "batch"},
            "x_cat": {0: "batch"},
            "logit": {0: "batch"},
        },
        opset_version=17,
        dynamo=False,
    )
    meta_38 = {
        **orig_meta,
        "cont_cols": cont_cols_38,
        "bin_cols": bin_cols_38,
        "cat_cols": cat_cols_38,
        "qt_references": qt_references,
        "qt_quantiles": qt_quantiles,
        "qt_bounds_eps": 1e-7,
    }
    (target_dir / "modern_rec_ranker_meta.json").write_text(
        json.dumps(meta_38, ensure_ascii=False), encoding="utf-8"
    )
    print(f"[4/5] Артефакты 38-призначного ансамбля сохранены в {target_dir} (promoted_to_prod={promoted})")

    # ─── 5. Оценка Diversity Reranker (Этап 2): доля уникальных артистов в топ-20 ───
    print("[5/5] Оценка Diversity Reranker (доля уникальных артистов в топ-20 на holdout-окнах) ...")
    best_scores = ens_38_te if promoted else s1_ens
    window_size = 100
    uniq_before_list = []
    uniq_after_list = []
    exp_share_list = []
    for start in range(0, len(rows_te) - window_size, window_size):
        chunk = [
            {
                "idx": i,
                "artist": artists_list[split + i],
                "score": float(best_scores[i]),
                "ua_prev_cnt": int(rows_te[i]["_raw_ua_prev_cnt"]),
                "item_prev_cnt": int(rows_te[i]["_raw_item_prev_cnt"]),
            }
            for i in range(start, start + window_size)
        ]
        raw_top20 = sorted(chunk, key=lambda x: -x["score"])[:20]
        div_top20 = diversity_rerank(
            sorted(chunk, key=lambda x: -x["score"]),
            score_of=lambda x: x["score"],
            artist_of=lambda x: x["artist"],
            is_exploration=lambda x: x["ua_prev_cnt"] == 0 or x["item_prev_cnt"] == 0,
            min_artist_gap=5,
            repeat_penalty=0.12,
            exploration_every=4,
            limit=20,
        )
        uniq_before_list.append(len({primary_artist_key(x["artist"]) for x in raw_top20}) / 20.0)
        uniq_after_list.append(len({primary_artist_key(x["artist"]) for x in div_top20}) / 20.0)
        exp_share_list.append(
            sum(1 for x in div_top20 if x["ua_prev_cnt"] == 0 or x["item_prev_cnt"] == 0) / 20.0
        )

    tt_m = tt_meta.get("metrics") or {}
    summary = {
        "baseline_roc_auc": round(baseline_auc, 4),
        "stage1_37f": {
            "catboost_roc_auc": round(s1_cb_auc, 4),
            "onnx_roc_auc": round(s1_nn_auc, 4),
            "ensemble_roc_auc": round(s1_ens_auc, 4),
        },
        "stage4_38f_tt_score": {
            "catboost_roc_auc": round(cb_38_auc, 4),
            "onnx_roc_auc": round(nn_38_auc, 4),
            "ensemble_roc_auc": round(ens_38_auc, 4),
            "promoted": promoted,
        },
        "two_tower_stage4": tt_m,
        "diversity_top20": {
            "unique_artists_before": round(float(np.mean(uniq_before_list)), 4),
            "unique_artists_after": round(float(np.mean(uniq_after_list)), 4),
            "exploration_share_after": round(float(np.mean(exp_share_list)), 4),
        },
    }
    print("\n=== ИТОГОВЫЙ ОТЧЁТ ОБНОВЛЁННОЙ СИСТЕМЫ ===")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
