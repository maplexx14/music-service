"""Рантайм Two-Tower (Этап 3: отбор кандидатов через UserTower ONNX + pgvector HNSW).

Возможности:
1. Singleton-загрузка ``two_tower_user.onnx``, ``two_tower_item.onnx`` и ``two_tower_meta.json``
   на старте бэкенда / ``flow-warmer`` (``intra_op_num_threads=2`` + warmup).
2. Инференс ``UserTower`` (<1 мс) → поиск топ-100 треков в ``pgvector`` по косинусному
   расстоянию (``emb <=> vector`` с HNSW-индексом ``vector_cosine_ops``).
3. Динамическое пополнение каталога: при загрузке/импорте нового трека прогон
   ``(item_idx=0, artist, genre, duration)`` через ``two_tower_item.onnx`` и запись в ``track_embeddings``.
4. Батч-заливка всего каталога из ``two_tower_items.npz`` в ``track_embeddings``.
"""
from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import json
import logging
import math
import os
from pathlib import Path
import re
import threading
import time
from typing import Any, Optional, Sequence

import numpy as np
from sqlalchemy import and_, or_, select, text
from sqlalchemy.orm import Session

from app.artist_utils import artist_key
from app.models import Track, track_embeddings
from app.rec_features import (
    canonical_artist_key,
    canonical_genre_key,
    canonical_item_key,
)

logger = logging.getLogger(__name__)

_DEFAULT_MODELS_DIR = Path(__file__).resolve().parents[1] / "models"
TWO_TOWER_THREADS = max(1, int(os.getenv("TWO_TOWER_THREADS", "2")))
_TOKEN_CLEAN = re.compile(r"[^\w\s]+", re.UNICODE)


def _text_hash_vec(text: str, dim: int = 512) -> np.ndarray:
    """Signed feature hashing char 3..5-грамм (идентично train_two_tower_v3.py)."""
    cleaned = _TOKEN_CLEAN.sub(" ", (text or "").lower()).strip()
    cleaned = re.sub(r"\s+", " ", cleaned)
    vec = np.zeros(dim, dtype=np.float32)
    if not cleaned:
        return vec
    padded = f" {cleaned} "
    length = len(padded)
    for n in (3, 4, 5):
        if length < n:
            continue
        for i in range(length - n + 1):
            gram = padded[i : i + n]
            h = hashlib.blake2b(gram.encode("utf-8", "ignore"), digest_size=4).digest()
            val = int.from_bytes(h, "little")
            vec[val % dim] += 1.0 if ((val >> 31) & 1) == 0 else -1.0
    norm = float(np.linalg.norm(vec))
    if norm > 1e-6:
        vec /= norm
    return vec


def _is_pgvector_column(db: Session) -> bool:
    """True, если в Postgres колонка ``track_embeddings.emb`` имеет нативный тип ``vector``."""
    if db.get_bind().dialect.name != "postgresql":
        return False
    try:
        udt = db.execute(
            text(
                """
                SELECT udt_name FROM information_schema.columns
                WHERE table_name = 'track_embeddings' AND column_name = 'emb'
                LIMIT 1
                """
            )
        ).scalar()
        return udt == "vector"
    except Exception:  # noqa: BLE001
        return False


def ensure_pgvector_schema(db: Session) -> bool:
    """Апгрейдит ``track_embeddings.emb`` из TEXT в ``vector(64)`` + HNSW, если расширение vector доступно."""
    if db.get_bind().dialect.name != "postgresql":
        return False
    try:
        has_ext = bool(
            db.execute(text("SELECT 1 FROM pg_available_extensions WHERE name = 'vector'")).scalar()
        )
        if not has_ext:
            return False
        db.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        if not _is_pgvector_column(db):
            db.execute(
                text(
                    "ALTER TABLE track_embeddings ALTER COLUMN emb TYPE vector(64) USING emb::vector"
                )
            )
        db.execute(
            text(
                """
                CREATE INDEX IF NOT EXISTS ix_track_embeddings_emb_hnsw
                ON track_embeddings
                USING hnsw (emb vector_cosine_ops)
                """
            )
        )
        db.commit()
        return True
    except Exception:  # noqa: BLE001
        db.rollback()
        logger.warning("two_tower ensure_pgvector_schema failed", exc_info=True)
        return False


def format_pgvector(vec: np.ndarray) -> str:
    """Преобразует 1D float32-вектор в литерал pgvector '[x1,x2,...]'."""
    arr = np.asarray(vec, dtype=np.float32).reshape(-1)
    return "[" + ",".join(f"{float(v):.6f}" for v in arr) + "]"


def parse_pgvector(raw: Any) -> Optional[np.ndarray]:
    if raw is None:
        return None
    if isinstance(raw, np.ndarray):
        return raw.astype(np.float32).reshape(-1)
    text_val = raw.decode("utf-8", "ignore") if isinstance(raw, bytes) else str(raw)
    text_val = text_val.strip()
    if text_val.startswith("[") and text_val.endswith("]"):
        text_val = text_val[1:-1]
    if not text_val:
        return None
    try:
        return np.fromstring(text_val, sep=",", dtype=np.float32)
    except ValueError:
        return None


def _cluster_interest_vectors(
    vecs: np.ndarray,
    weights: np.ndarray,
    *,
    max_clusters: int = 3,
    merge_cos: float = 0.72,
    iters: int = 4,
) -> list[tuple[np.ndarray, float]]:
    """Разбивает недавние позитивные треки пользователя на 1..``max_clusters`` кластеров вкуса.

    Использует взвешенный сферический k-means с farthest-first инициализацией:
    - Первый центр — самый свежий позитивный трек (текущий контекст сессии).
    - Новый кластер добавляется только если есть трек с косинусной близостью
      ``< merge_cos`` ко всем уже выбранным центрам (например, классика vs рок).
    - Возвращает список ``[(unit_centroid, weight_share), ...]`` по убыванию веса.
    """
    n = int(vecs.shape[0])
    if n == 0:
        return []
    norms = np.linalg.norm(vecs, axis=1, keepdims=True)
    unit = vecs / np.maximum(norms, 1e-6)
    w = np.asarray(weights, dtype=np.float32).reshape(-1)
    total_w = float(w.sum()) or 1.0

    k_max = max(1, min(int(max_clusters), n))
    if k_max == 1 or n == 1:
        avg = (unit * w[:, None]).sum(axis=0)
        norm = float(np.linalg.norm(avg))
        if norm <= 1e-6:
            return []
        return [((avg / norm).astype(np.float32), 1.0)]

    # Farthest-first выбор центров (детерминированный)
    centers = [unit[0].copy()]
    for _ in range(1, k_max):
        c_mat = np.vstack(centers)
        max_sim = (unit @ c_mat.T).max(axis=1)
        far_idx = int(np.argmin(max_sim))
        if float(max_sim[far_idx]) >= merge_cos:
            break
        centers.append(unit[far_idx].copy())

    if len(centers) == 1:
        avg = (unit * w[:, None]).sum(axis=0)
        norm = float(np.linalg.norm(avg))
        if norm <= 1e-6:
            return []
        return [((avg / norm).astype(np.float32), 1.0)]

    c_mat = np.vstack(centers)
    assign = np.zeros(n, dtype=np.int64)
    for _ in range(iters):
        assign = np.argmax(unit @ c_mat.T, axis=1)
        new_centers = []
        for ci in range(c_mat.shape[0]):
            mask = assign == ci
            if not np.any(mask):
                continue
            avg = (unit[mask] * w[mask, None]).sum(axis=0)
            norm = float(np.linalg.norm(avg))
            if norm > 1e-6:
                new_centers.append((avg / norm).astype(np.float32))
        if not new_centers:
            break
        c_mat = np.vstack(new_centers)

    assign = np.argmax(unit @ c_mat.T, axis=1)
    out: list[tuple[np.ndarray, float]] = []
    for ci in range(c_mat.shape[0]):
        mask = assign == ci
        if not np.any(mask):
            continue
        cw = float(w[mask].sum()) / total_w
        out.append((c_mat[ci].astype(np.float32), cw))
    out.sort(key=lambda pair: pair[1], reverse=True)
    return out


class TwoTowerService:
    """Потокобезопасный Singleton для UserTower и ItemTower (ONNX Runtime)."""

    def __init__(
        self,
        models_dir: Optional[Path] = None,
        *,
        threads: int = TWO_TOWER_THREADS,
    ) -> None:
        self.models_dir = Path(models_dir or os.getenv("REC_MODELS_DIR") or _DEFAULT_MODELS_DIR)
        self.threads = max(1, int(threads))
        self.emb_dim: int = 64
        self.audio_dim: int = 0
        self.text_dim: int = 0
        self.text_hash_dim: int = 512
        self._text_mean: Optional[np.ndarray] = None
        self._text_proj: Optional[np.ndarray] = None
        self.dynamic_window: int = 15
        self.dynamic_decay: float = 0.88
        self.user_map: dict[str, int] = {}
        self.artist_map: dict[str, int] = {}
        self.genre_map: dict[str, int] = {}
        self.dur_mean: float = 180.0
        self.dur_std: float = 60.0
        self.play_mean: float = 0.0
        self.play_std: float = 1.0
        self.listener_mean: float = 0.0
        self.listener_std: float = 1.0
        self._item_uses_audio: bool = False
        self._item_uses_num_feats: bool = False
        self._item_uses_text: bool = False
        self.user_sess: Any = None
        self.item_sess: Any = None
        self.ready: bool = False
        self._load_error: Optional[str] = None
        self._mem_lock = threading.Lock()
        self._mem_keys: list[str] = []
        self._mem_mat: Optional[np.ndarray] = None
        self._mem_loaded_at: float = 0.0

    def load_and_warmup(self) -> bool:
        started = time.perf_counter()
        u_path = self.models_dir / "two_tower_user.onnx"
        i_path = self.models_dir / "two_tower_item.onnx"
        m_path = self.models_dir / "two_tower_meta.json"

        missing = [p.name for p in (u_path, i_path, m_path) if not p.is_file()]
        if missing:
            self._load_error = f"missing Two-Tower artifacts in {self.models_dir}: {', '.join(missing)}"
            logger.warning("two_tower disabled: %s", self._load_error)
            self.ready = False
            return False

        try:
            import onnxruntime as ort
        except Exception as exc:  # noqa: BLE001
            self._load_error = f"onnxruntime unavailable: {exc}"
            logger.warning("two_tower disabled: %s", self._load_error)
            self.ready = False
            return False

        try:
            meta = json.loads(m_path.read_text(encoding="utf-8"))
            self.emb_dim = int(meta.get("emb_dim", 64))
            self.audio_dim = int(meta.get("audio_dim", 0))
            self.text_dim = int(meta.get("text_dim", 0))
            self.text_hash_dim = int(meta.get("text_hash_dim", 512))
            self.dynamic_window = int(meta.get("dynamic_window", 15))
            self.dynamic_decay = float(meta.get("dynamic_decay", 0.88))
            self.user_map = {str(k): int(v) for k, v in (meta.get("user_map") or {}).items()}
            self.artist_map = {str(k): int(v) for k, v in (meta.get("artist_map") or {}).items()}
            self.genre_map = {str(k): int(v) for k, v in (meta.get("genre_map") or {}).items()}
            ds = meta.get("dur_scaler") or {}
            self.dur_mean = float(ds.get("mean", 180.0))
            self.dur_std = max(1e-3, float(ds.get("std", 60.0)))
            ps = meta.get("play_scaler") or {}
            self.play_mean = float(ps.get("mean", 0.0))
            self.play_std = max(1e-3, float(ps.get("std", 1.0)))
            ls = meta.get("listener_scaler") or {}
            self.listener_mean = float(ls.get("mean", 0.0))
            self.listener_std = max(1e-3, float(ls.get("std", 1.0)))

            tp_path = self.models_dir / "two_tower_text_proj.npz"
            if tp_path.is_file():
                tp = np.load(str(tp_path))
                self._text_mean = np.asarray(tp["text_mean"], dtype=np.float32)
                self._text_proj = np.asarray(tp["text_proj"], dtype=np.float32)
            else:
                self._text_mean = None
                self._text_proj = None

            opts = ort.SessionOptions()
            opts.intra_op_num_threads = self.threads
            opts.inter_op_num_threads = 1
            opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL

            self.user_sess = ort.InferenceSession(str(u_path), sess_options=opts, providers=["CPUExecutionProvider"])
            self.item_sess = ort.InferenceSession(str(i_path), sess_options=opts, providers=["CPUExecutionProvider"])

            # Холостой прогон обеих башен (совместимость v2 и v3)
            self.user_sess.run(None, {"user_idx": np.array([0], dtype=np.int64)})
            item_input_names = {inp.name for inp in self.item_sess.get_inputs()}
            self._item_uses_audio = "audio_emb" in item_input_names
            self._item_uses_num_feats = "num_feats" in item_input_names
            self._item_uses_text = "text_emb" in item_input_names
            warmup_item_feed: dict[str, np.ndarray] = {
                "item_idx": np.array([0], dtype=np.int64),
                "artist_idx": np.array([0], dtype=np.int64),
                "genre_idx": np.array([0], dtype=np.int64),
            }
            if self._item_uses_num_feats:
                warmup_item_feed["num_feats"] = np.zeros((1, 4), dtype=np.float32)
            else:
                warmup_item_feed["duration_scaled"] = np.array([[0.0]], dtype=np.float32)
            if self._item_uses_audio:
                adim = self.audio_dim or 16
                warmup_item_feed["audio_emb"] = np.zeros((1, adim), dtype=np.float32)
            if self._item_uses_text:
                tdim = self.text_dim or 32
                warmup_item_feed["text_emb"] = np.zeros((1, tdim), dtype=np.float32)
            self.item_sess.run(None, warmup_item_feed)

            self.ready = True
            self._load_error = None
            logger.info(
                "two_tower loaded & warmed up in %.1f ms (users=%d, artists=%d, genres=%d)",
                (time.perf_counter() - started) * 1000.0,
                len(self.user_map),
                len(self.artist_map),
                len(self.genre_map),
            )
            return True
        except Exception as exc:  # noqa: BLE001
            self._load_error = str(exc)
            logger.exception("two_tower failed to load")
            self.ready = False
            return False

    def _scale_duration(self, duration: Optional[float]) -> float:
        d = min(1200.0, max(0.0, float(duration or 0.0)))
        if d <= 0.0:
            d = self.dur_mean
        return float((d - self.dur_mean) / self.dur_std)

    def encode_user(self, user_id: str) -> Optional[np.ndarray]:
        """Возвращает 64-мерный L2-нормированный вектор пользователя (<1 мс) или None для холодного юзера."""
        if not self.ready:
            return None
        uidx = self.user_map.get(str(user_id))
        if not uidx:
            return None
        out = self.user_sess.run(None, {"user_idx": np.array([uidx], dtype=np.int64)})[0]
        return np.asarray(out[0], dtype=np.float32)

    def _encode_cold_start_preferences(
        self,
        db: Session,
        user_id: str,
        *,
        max_clusters: int = 3,
    ) -> list[tuple[np.ndarray, float]]:
        """Холодный старт THUN: строит векторы интересов из онбординга (preferred_artists / preferred_genres)."""
        if not self.ready:
            return []
        try:
            from app.models import User

            user = db.get(User, user_id)
        except Exception:  # noqa: BLE001
            return []
        if user is None:
            return []

        pref_artists = [str(a).strip() for a in (getattr(user, "preferred_artists", None) or []) if str(a).strip()][:10]
        pref_genres = [str(g).strip() for g in (getattr(user, "preferred_genres", None) or []) if str(g).strip()][:6]
        if not pref_artists and not pref_genres:
            return []

        default_genre = pref_genres[0] if pref_genres else None
        vecs: list[np.ndarray] = []
        weights: list[float] = []
        for art in pref_artists:
            v = self.encode_item(artist=art, genre=default_genre, duration=200.0)
            if v is not None and float(np.linalg.norm(v)) > 1e-6:
                vecs.append(v)
                weights.append(1.0)
        for gen in pref_genres:
            v = self.encode_item(artist=None, genre=gen, duration=200.0)
            if v is not None and float(np.linalg.norm(v)) > 1e-6:
                vecs.append(v)
                weights.append(0.75)
        if not vecs:
            return []
        return _cluster_interest_vectors(
            np.vstack(vecs),
            np.asarray(weights, dtype=np.float32),
            max_clusters=max_clusters,
        )

    def encode_user_multi_interest(
        self,
        db: Session,
        user_id: str,
        *,
        redis_client=None,
        dynamic_weight: float = 0.70,
        max_clusters: int = 3,
    ) -> list[tuple[np.ndarray, float]]:
        """Multi-Interest UserTower: 1..``max_clusters`` векторов интересов пользователя.

        Не усредняет полярные жанры (например, классику и рок) в один «средний» вектор:
        выделяет отдельные кластеры из последних позитивов и мягко подмешивает
        статичный вектор с учётом ``dynamic_weight`` (ползунок «Опора на недавнее»).
        Для холодных пользователей (<5 позитивов и без статичного профиля) строит
        стартовые векторы из онбординга (preferred_artists / preferred_genres).
        """
        from app.rec_stats import get_recent_positive_items

        static_vec = self.encode_user(user_id)
        recent_keys = get_recent_positive_items(
            user_id, limit=self.dynamic_window, client=redis_client
        )
        clusters: list[tuple[np.ndarray, float]] = []
        pos_count = 0
        if recent_keys:
            rows = db.execute(
                select(track_embeddings.c.item_key, track_embeddings.c.emb).where(
                    track_embeddings.c.item_key.in_(recent_keys)
                )
            ).all()
            emb_by_key = {}
            for ik, raw in rows:
                arr = parse_pgvector(raw)
                if arr is not None and arr.shape == (self.emb_dim,):
                    emb_by_key[str(ik)] = arr
            vecs = []
            weights = []
            w = 1.0
            for ik in recent_keys:
                v = emb_by_key.get(ik)
                if v is not None:
                    vecs.append(v)
                    weights.append(w)
                    w *= self.dynamic_decay
            pos_count = len(vecs)
            if vecs:
                clusters = _cluster_interest_vectors(
                    np.vstack(vecs),
                    np.asarray(weights, dtype=np.float32),
                    max_clusters=max_clusters,
                )

        if clusters and static_vec is not None:
            # Чем выше dynamic_weight (ползунок «Опора на недавнее»), тем чётче разделены кластеры;
            # при низком recent сильнее подмешиваем глобальный статичный профиль.
            alpha = min(1.0, max(0.35, float(dynamic_weight)))
            blended_clusters: list[tuple[np.ndarray, float]] = []
            for c_vec, cw in clusters:
                b = alpha * c_vec + (1.0 - alpha) * static_vec
                norm = float(np.linalg.norm(b))
                if norm > 1e-6:
                    blended_clusters.append(((b / norm).astype(np.float32), cw))
            if blended_clusters:
                return blended_clusters
        if clusters:
            if static_vec is None and pos_count < 5:
                cold = self._encode_cold_start_preferences(db, user_id, max_clusters=max_clusters)
                if cold:
                    # До 5 позитивов мягко дополняем стартовым профилем онбординга
                    merged = [(v, cw * 0.65) for v, cw in clusters] + [(v, cw * 0.35) for v, cw in cold]
                    merged.sort(key=lambda pair: pair[1], reverse=True)
                    return merged[:max_clusters]
            return clusters
        if static_vec is not None:
            return [(static_vec, 1.0)]
        return self._encode_cold_start_preferences(db, user_id, max_clusters=max_clusters)

    def encode_user_dynamic(
        self,
        db: Session,
        user_id: str,
        *,
        redis_client=None,
        dynamic_weight: float = 0.70,
    ) -> Optional[np.ndarray]:
        """Динамический UserTower (Этап 4): одиночный вектор (основной кластер / бленд)."""
        interests = self.encode_user_multi_interest(
            db,
            user_id,
            redis_client=redis_client,
            dynamic_weight=dynamic_weight,
            max_clusters=1,
        )
        return interests[0][0] if interests else None

    def _encode_text_emb(self, artist: Optional[str], title: Optional[str], album: Optional[str]) -> np.ndarray:
        tdim = self.text_dim or 32
        if self._text_mean is None or self._text_proj is None:
            return np.zeros((1, tdim), dtype=np.float32)
        h = _text_hash_vec(f"{artist or ''} {title or ''} {album or ''}", dim=self.text_hash_dim).reshape(1, -1)
        proj = (h - self._text_mean) @ self._text_proj
        norm = float(np.linalg.norm(proj))
        if norm > 1e-6:
            proj /= norm
        return proj.astype(np.float32)

    def encode_item(
        self,
        *,
        artist: Optional[str],
        title: Optional[str] = None,
        album: Optional[str] = None,
        genre: Optional[str] = None,
        duration: Optional[float] = None,
        play_count: Optional[float] = 0.0,
        listener_count: Optional[float] = 0.0,
        item_idx: int = 0,
        acoustic_features: Any = None,
        audio_emb: Optional[np.ndarray] = None,
    ) -> Optional[np.ndarray]:
        """Кодирует новый трек через ``two_tower_item.onnx`` (поддерживает сигнатуры v2 и v3)."""
        if not self.ready:
            return None
        a_idx = self.artist_map.get(canonical_artist_key(artist), 0)
        g_idx = self.genre_map.get(canonical_genre_key(genre), 0)
        d_scaled = self._scale_duration(duration)
        feed: dict[str, np.ndarray] = {
            "item_idx": np.array([int(item_idx)], dtype=np.int64),
            "artist_idx": np.array([a_idx], dtype=np.int64),
            "genre_idx": np.array([g_idx], dtype=np.int64),
        }
        avec: Optional[np.ndarray] = None
        if self._item_uses_audio or self._item_uses_num_feats:
            adim = self.audio_dim or 16
            if audio_emb is not None:
                avec = np.asarray(audio_emb, dtype=np.float32).reshape(1, adim)
            else:
                from scripts.extract_audio_embeddings import acoustic_features_to_vec16
                avec = acoustic_features_to_vec16(acoustic_features, duration=float(duration or 0.0)).reshape(1, adim)
        if self._item_uses_num_feats:
            has_audio = 1.0 if (avec is not None and float(np.linalg.norm(avec)) > 1e-6) else 0.0
            lp = (math.log1p(max(0.0, float(play_count or 0.0))) - self.play_mean) / self.play_std
            ll = (math.log1p(max(0.0, float(listener_count or 0.0))) - self.listener_mean) / self.listener_std
            feed["num_feats"] = np.array([[d_scaled, lp, ll, has_audio]], dtype=np.float32)
        else:
            feed["duration_scaled"] = np.array([[d_scaled]], dtype=np.float32)
        if self._item_uses_audio and avec is not None:
            feed["audio_emb"] = avec
        if self._item_uses_text:
            feed["text_emb"] = self._encode_text_emb(artist, title, album)
        out = self.item_sess.run(None, feed)[0]
        return np.asarray(out[0], dtype=np.float32)

    def _fetch_recent_negative_matrix(
        self,
        db: Session,
        user_id: str,
        *,
        redis_client=None,
        limit: int = 8,
    ) -> Optional[np.ndarray]:
        """Возвращает матрицу (M, D) L2-нормированных векторов недавно скипнутых треков в сессии."""
        from app.rec_stats import get_recent_negative_items

        neg_keys = get_recent_negative_items(user_id, limit=limit, client=redis_client)
        if not neg_keys:
            return None
        rows = db.execute(
            select(track_embeddings.c.item_key, track_embeddings.c.emb).where(
                track_embeddings.c.item_key.in_(neg_keys)
            )
        ).all()
        vecs = []
        for _ik, raw in rows:
            arr = parse_pgvector(raw)
            if arr is not None and arr.shape == (self.emb_dim,):
                norm = float(np.linalg.norm(arr))
                if norm > 1e-6:
                    vecs.append((arr / norm).astype(np.float32))
        if not vecs:
            return None
        return np.vstack(vecs)

    def score_candidates_tt(
        self,
        db: Session,
        user_id: str,
        item_keys: Sequence[str],
        *,
        redis_client=None,
        dynamic_weight: float = 0.70,
        max_clusters: int = 3,
        neg_penalty: float = 0.25,
    ) -> dict[str, float]:
        """Считает ``tt_score`` (38-й признак DER): max по кластерам интересов минус штраф за близость к недавним скипам."""
        if not self.ready or not item_keys:
            return {}
        interests = self.encode_user_multi_interest(
            db,
            user_id,
            redis_client=redis_client,
            dynamic_weight=dynamic_weight,
            max_clusters=max_clusters,
        )
        if not interests:
            return {}
        u_mat = np.vstack([v for v, _w in interests])  # (K, D)
        emb_dim = int(u_mat.shape[1])
        neg_mat = (
            self._fetch_recent_negative_matrix(db, user_id, redis_client=redis_client)
            if neg_penalty > 0.0
            else None
        )
        unique_keys = list(dict.fromkeys(k for k in item_keys if k and k != "unknown"))
        if not unique_keys:
            return {}
        rows = db.execute(
            select(track_embeddings.c.item_key, track_embeddings.c.emb).where(
                track_embeddings.c.item_key.in_(unique_keys)
            )
        ).all()
        out: dict[str, float] = {}
        for ik, raw in rows:
            arr = parse_pgvector(raw)
            if arr is not None and arr.shape == (emb_dim,):
                sim = float(np.max(u_mat @ arr))
                if neg_mat is not None:
                    neg_sim = max(0.0, float(np.max(neg_mat @ arr)))
                    sim -= float(neg_penalty) * neg_sim
                out[str(ik)] = sim
        return out

    def retrieve_top_k_keys(
        self,
        db: Session,
        user_id: str,
        *,
        limit: int = 100,
        dynamic_weight: float = 0.70,
        max_clusters: int = 3,
    ) -> list[tuple[str, float]]:
        """Возвращает топ-``limit`` ``(item_key, cosine_sim)`` из ``track_embeddings`` по всем кластерам интересов."""
        interests = self.encode_user_multi_interest(
            db, user_id, dynamic_weight=dynamic_weight, max_clusters=max_clusters
        )
        if not interests:
            return []

        lim = max(1, int(limit))
        k_clusters = len(interests)

        if _is_pgvector_column(db):
            best_by_key: dict[str, float] = {}
            for u_vec, share in interests:
                per_lim = max(max(1, lim // (2 * k_clusters)), int(round(lim * share)) + 5)
                qvec = format_pgvector(u_vec)
                rows = db.execute(
                    text(
                        """
                        SELECT item_key, 1.0 - (emb <=> CAST(:qvec AS vector)) AS sim
                        FROM track_embeddings
                        ORDER BY emb <=> CAST(:qvec AS vector)
                        LIMIT :lim
                        """
                    ),
                    {"qvec": qvec, "lim": per_lim},
                ).all()
                for ikey, sim in rows:
                    k_str = str(ikey)
                    s_val = float(sim)
                    if k_str not in best_by_key or s_val > best_by_key[k_str]:
                        best_by_key[k_str] = s_val
            ranked = sorted(best_by_key.items(), key=lambda kv: kv[1], reverse=True)
            return ranked[:lim]

        # Fallback для postgres:15-alpine (emb TEXT) и SQLite-тестов:
        # кэшируем матрицу векторов в памяти (TTL 10 мин) -> multi-interest top-K за <2 мс.
        emb_dim = int(interests[0][0].shape[0])
        now_m = time.monotonic()
        with self._mem_lock:
            cache_valid = (
                self._mem_mat is not None
                and len(self._mem_keys) > 0
                and (now_m - self._mem_loaded_at) < 600.0
                and db.get_bind().dialect.name == "postgresql"
            )
            if cache_valid:
                keys = self._mem_keys
                mat = self._mem_mat
            else:
                keys = []
                mat = None

        if mat is None:
            rows = db.execute(select(track_embeddings.c.item_key, track_embeddings.c.emb)).all()
            if not rows:
                return []
            vecs: list[np.ndarray] = []
            for ikey, raw_emb in rows:
                arr = parse_pgvector(raw_emb)
                if arr is not None and arr.shape == (emb_dim,):
                    keys.append(str(ikey))
                    vecs.append(arr)
            if not vecs:
                return []
            mat = np.vstack(vecs)
            if db.get_bind().dialect.name == "postgresql":
                with self._mem_lock:
                    self._mem_keys = keys
                    self._mem_mat = mat
                    self._mem_loaded_at = now_m

        u_mat = np.vstack([v for v, _w in interests])  # (K, D)
        all_sims = mat @ u_mat.T  # (N, K)
        # Отталкиваем кандидатов, слишком похожих на недавно скипнутые в этой сессии треки
        neg_mat = self._fetch_recent_negative_matrix(db, user_id)
        if neg_mat is not None:
            neg_pen = 0.25 * np.maximum(0.0, (mat @ neg_mat.T).max(axis=1))
            all_sims = all_sims - neg_pen[:, None]
        if k_clusters == 1:
            sims = all_sims[:, 0]
            k = min(lim, len(keys))
            top_idx = np.argpartition(sims, -k)[-k:]
            top_idx = top_idx[np.argsort(sims[top_idx])[::-1]]
            return [(keys[i], float(sims[i])) for i in top_idx]

        # Берём пропорциональную квоту из каждого кластера (с минимальным полом для минорных жанров),
        # затем объединяем по максимальному сходству.
        max_sims = all_sims.max(axis=1)
        picked_indices: set[int] = set()
        min_quota = max(1, lim // (2 * k_clusters))
        for ci, (_u_vec, share) in enumerate(interests):
            quota = min(len(keys), max(min_quota, int(round(lim * share)) + 5))
            col = all_sims[:, ci]
            c_idx = np.argpartition(col, -quota)[-quota:]
            picked_indices.update(int(i) for i in c_idx)

        ordered = sorted(picked_indices, key=lambda i: float(max_sims[i]), reverse=True)
        return [(keys[i], float(max_sims[i])) for i in ordered[:lim]]

    def retrieve_candidate_tracks(
        self,
        db: Session,
        user_id: str,
        *,
        limit: int = 100,
        exclude_ids: Optional[set] = None,
        exclude_external_ids: Optional[set] = None,
        banned_artists: Optional[set] = None,
        familiar_artists: Optional[set] = None,
        max_per_artist: int = 3,
        min_novel_share: float = 0.5,
        dynamic_weight: float = 0.70,
        min_sim: float = 0.35,
        filter_poor_items: bool = True,
    ) -> tuple[list[Track], dict[str, float]]:
        """Достаёт до ``limit`` треков-кандидатов из ``pgvector`` и резолвит их в ``Track``."""
        novel_share = min(1.0, max(0.0, float(min_novel_share)))
        pool_k = max(limit * 6, 400) if (familiar_artists and novel_share > 0.0) else max(limit * 3, limit + 100)
        top_pairs = self.retrieve_top_k_keys(db, user_id, limit=pool_k, dynamic_weight=dynamic_weight)
        if not top_pairs:
            return [], {}

        # Отсеиваем низкое сходство и треки с плохим глобальным pos_rate (cnt >= 3, rate < 0.25)
        poor_keys: set[str] = set()
        if filter_poor_items and db.get_bind().dialect.name == "postgresql":
            try:
                from app.cache import redis_client
                from app.rec_features import parse_counter_pair
                from app.rec_stats import ITEM_STATS_KEY

                cand_keys = [ikey for ikey, _s in top_pairs]
                raw_stats = redis_client.hmget(ITEM_STATS_KEY, cand_keys)
                for ikey, raw_val in zip(cand_keys, raw_stats or ()):
                    if not raw_val:
                        continue
                    cnt, pos = parse_counter_pair(raw_val)
                    if cnt >= 3 and (pos / float(cnt)) < 0.25:
                        poor_keys.add(ikey)
            except Exception:  # noqa: BLE001
                pass

        filtered_pairs = [
            (ikey, sim)
            for ikey, sim in top_pairs
            if ikey not in poor_keys and (min_sim <= 0.0 or sim >= min_sim)
        ]
        # Мягкий фолбэк: если строгий порог отрезал почти всё (например, в тестах), ослабляем min_sim
        if len(filtered_pairs) < min(limit, len(top_pairs)):
            filtered_pairs = [(ikey, sim) for ikey, sim in top_pairs if ikey not in poor_keys] or top_pairs

        local_ids: list[str] = []
        ext_pairs: list[tuple[str, str]] = []
        sim_by_key: dict[str, float] = {}
        for ikey, sim in filtered_pairs:
            sim_by_key[ikey] = sim
            if ikey.startswith("local:"):
                local_ids.append(ikey[6:])
            elif ":" in ikey and not ikey.startswith("norm:"):
                src, ext = ikey.split(":", 1)
                if src and ext:
                    ext_pairs.append((src, ext))

        conditions = []
        if local_ids:
            conditions.append(Track.id.in_(local_ids))
        if ext_pairs:
            ext_ids_only = list({ext for _src, ext in ext_pairs})
            conditions.append(Track.external_id.in_(ext_ids_only))
        if not conditions:
            return [], {}

        tracks = db.query(Track).filter(or_(*conditions)).all()
        by_key: dict[str, Track] = {}
        for t in tracks:
            ikey = canonical_item_key(
                track_id=t.id,
                source=t.source,
                external_id=t.external_id,
                artist=t.artist,
                title=t.title,
            )
            by_key.setdefault(ikey, t)
            by_key.setdefault(f"local:{t.id}", t)

        excl_ids = exclude_ids or set()
        excl_ext = exclude_external_ids or set()
        banned = banned_artists or set()
        familiar = {artist_key(a) for a in (familiar_artists or ()) if a}
        cap = max(1, int(max_per_artist))

        novel_items: list[tuple[Track, str, float]] = []
        familiar_items: list[tuple[Track, str, float]] = []
        artist_counts: dict[str, int] = {}
        seen_track_ids: set[str] = set()
        for ikey, sim in filtered_pairs:
            t = by_key.get(ikey)
            if t is None or t.id in seen_track_ids or t.id in excl_ids:
                continue
            if t.external_id and (t.external_id in excl_ext or f"{t.source}:{t.external_id}" in excl_ext):
                continue
            akey = artist_key(t.artist or "")
            if banned and akey in banned:
                continue
            if akey and artist_counts.get(akey, 0) >= cap:
                continue
            seen_track_ids.add(t.id)
            if akey:
                artist_counts[akey] = artist_counts.get(akey, 0) + 1
            if familiar and akey and akey not in familiar:
                novel_items.append((t, ikey, sim))
            else:
                familiar_items.append((t, ikey, sim))

        if familiar and novel_items and novel_share > 0.0:
            novel_quota = min(len(novel_items), int(round(limit * novel_share)))
            chosen = novel_items[:novel_quota]
            rem = limit - len(chosen)
            if rem > 0:
                chosen.extend(familiar_items[:rem])
            rem = limit - len(chosen)
            if rem > 0:
                chosen.extend(novel_items[novel_quota : novel_quota + rem])
        else:
            chosen = (novel_items + familiar_items)[:limit]

        result = [t for t, _ikey, _sim in chosen]
        result_sims = {ikey: sim for _t, ikey, sim in chosen}
        return result, result_sims


def upsert_item_vector(db: Session, item_key: str, vec: np.ndarray, *, commit: bool = False) -> None:
    """Записывает один 64-мерный вектор в ``track_embeddings``."""
    now = datetime.now(timezone.utc)
    vec_str = format_pgvector(vec)
    use_pgvector = _is_pgvector_column(db)
    if use_pgvector:
        db.execute(
            text(
                """
                INSERT INTO track_embeddings (item_key, emb, updated_at)
                VALUES (:item_key, CAST(:emb AS vector), :updated_at)
                ON CONFLICT (item_key) DO UPDATE
                SET emb = EXCLUDED.emb, updated_at = EXCLUDED.updated_at
                """
            ),
            {"item_key": item_key, "emb": vec_str, "updated_at": now},
        )
    elif db.get_bind().dialect.name == "postgresql":
        db.execute(
            text(
                """
                INSERT INTO track_embeddings (item_key, emb, updated_at)
                VALUES (:item_key, :emb, :updated_at)
                ON CONFLICT (item_key) DO UPDATE
                SET emb = EXCLUDED.emb, updated_at = EXCLUDED.updated_at
                """
            ),
            {"item_key": item_key, "emb": vec_str, "updated_at": now},
        )
    else:
        from sqlalchemy.dialects.sqlite import insert as sqlite_insert

        stmt = sqlite_insert(track_embeddings).values(
            item_key=item_key, emb=vec_str, updated_at=now
        )
        stmt = stmt.on_conflict_do_update(
            index_elements=[track_embeddings.c.item_key],
            set_={"emb": stmt.excluded.emb, "updated_at": stmt.excluded.updated_at},
        )
        db.execute(stmt)
    if commit:
        db.commit()


def upsert_track_embedding(
    db: Session,
    track: Track,
    *,
    service: Optional[TwoTowerService] = None,
    commit: bool = False,
) -> bool:
    """Динамическое пополнение каталога: прогоняет новый трек (item_idx=0) через ItemTower и пишет в pgvector."""
    svc = service or get_two_tower()
    if svc is None or not svc.ready:
        return False
    item_key = canonical_item_key(
        track_id=getattr(track, "id", None),
        source=getattr(track, "source", None),
        external_id=getattr(track, "external_id", None),
        artist=getattr(track, "artist", None),
        title=getattr(track, "title", None),
    )
    if item_key == "unknown":
        return False
    vec = svc.encode_item(
        artist=getattr(track, "artist", None),
        title=getattr(track, "title", None),
        album=getattr(track, "album", None),
        genre=getattr(track, "genre", None),
        duration=getattr(track, "duration", 0),
        play_count=getattr(track, "play_count", 0),
        listener_count=getattr(track, "unique_listener_count", 0),
        item_idx=0,
        acoustic_features=getattr(track, "acoustic_features", None),
    )
    if vec is None:
        return False
    try:
        upsert_item_vector(db, item_key, vec, commit=commit)
        return True
    except Exception:  # noqa: BLE001 — индексация не должна ронять загрузку трека
        logger.warning("two_tower upsert_track_embedding failed key=%s", item_key, exc_info=True)
        return False


def sync_npz_to_pgvector(db: Session, npz_path: Path, *, batch_size: int = 1000) -> int:
    """Батч-заливка векторов всего каталога из ``two_tower_items.npz`` в ``track_embeddings``."""
    data = np.load(str(npz_path), allow_pickle=True)
    item_keys = data["item_keys"]
    embeddings = data["embeddings"]
    n = len(item_keys)
    if n == 0:
        return 0

    now = datetime.now(timezone.utc)
    ensure_pgvector_schema(db)
    use_pgvector = _is_pgvector_column(db)
    dialect = db.get_bind().dialect.name
    inserted = 0

    for start in range(0, n, batch_size):
        end = min(n, start + batch_size)
        rows = [
            {
                "item_key": str(item_keys[i]),
                "emb": format_pgvector(embeddings[i]),
                "updated_at": now,
            }
            for i in range(start, end)
            if str(item_keys[i])
        ]
        if not rows:
            continue
        if use_pgvector:
            db.execute(
                text(
                    """
                    INSERT INTO track_embeddings (item_key, emb, updated_at)
                    VALUES (:item_key, CAST(:emb AS vector), :updated_at)
                    ON CONFLICT (item_key) DO UPDATE
                    SET emb = EXCLUDED.emb, updated_at = EXCLUDED.updated_at
                    """
                ),
                rows,
            )
        elif dialect == "postgresql":
            db.execute(
                text(
                    """
                    INSERT INTO track_embeddings (item_key, emb, updated_at)
                    VALUES (:item_key, :emb, :updated_at)
                    ON CONFLICT (item_key) DO UPDATE
                    SET emb = EXCLUDED.emb, updated_at = EXCLUDED.updated_at
                    """
                ),
                rows,
            )
        else:
            from sqlalchemy.dialects.sqlite import insert as sqlite_insert

            stmt = sqlite_insert(track_embeddings).values(rows)
            stmt = stmt.on_conflict_do_update(
                index_elements=[track_embeddings.c.item_key],
                set_={"emb": stmt.excluded.emb, "updated_at": stmt.excluded.updated_at},
            )
            db.execute(stmt)
        db.commit()
        inserted += len(rows)

    return inserted


_tt_lock = threading.Lock()
_tt_instance: Optional[TwoTowerService] = None


def init_two_tower(models_dir: Optional[Path] = None, *, force: bool = False) -> TwoTowerService:
    """Инициализирует (или перезагружает после переобучения) Singleton Two-Tower."""
    global _tt_instance
    with _tt_lock:
        if _tt_instance is None or force:
            inst = TwoTowerService(models_dir=models_dir)
            if os.getenv("TWO_TOWER_DISABLED", "").lower() not in ("1", "true", "yes"):
                inst.load_and_warmup()
            _tt_instance = inst
        return _tt_instance


def get_two_tower() -> Optional[TwoTowerService]:
    if _tt_instance is not None and _tt_instance.ready:
        return _tt_instance
    return None
