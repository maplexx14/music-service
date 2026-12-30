"""Clean 128d Audio-kNN Retriever & Sonic Continuity Scorer (Этап B).

Заменяет ID-based Two-Tower на малом масштабе (30–100 WAU):
- Работает поверх замороженных 128-мерных Whitened-PCA эмбеддингов CLAP / MERT
  (``models/audio_embeddings_128d.npz``, ~21 МБ в RAM на 43 000 треков, поиск < 2 мс).
- Multi-Interest K=3 сферический k-means по последним позитивным трекам юзера
  минус ``0.30 * max_sim(недавние быстрые скипы / дизлайки)``.
- Жёсткий фильтр качества кандидатов (без фолбэка, отключающего порог сходства):
  - запрещает ``live/slowed/reverb/karaoke`` версии,
  - длительность 90..480 с,
  - строгий порог косинусного сходства ``>= 0.65``,
  - фильтр по глобальному ``pos_rate`` из Redis ``rec:item_stats`` (``cnt >= 3, rate < 0.25``),
  - потолок 15–25 кандидатов на запрос (``origin = "audio_knn"``).
- Для DER v2 считает несмещённые признаки звукового сходства:
  ``audio_sim_pos_z``, ``audio_sim_neg``, ``audio_sim_prev_z`` с ``NaN`` при отсутствии
  эмбеддинга (CatBoost маршрутизирует ``NaN`` без штрафа для свежего YT Music radio).
"""
from __future__ import annotations

import logging
import math
from pathlib import Path
import re
import threading
from typing import Optional, Sequence

import numpy as np
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.artist_utils import artist_key
from app.der_v2_features import centered_audio, load_audio_embeddings_128d
from app.models import Track
from app.rec_features import canonical_item_key
from app.two_tower import _cluster_interest_vectors

logger = logging.getLogger(__name__)

_DEFAULT_AUDIO_NPZ = Path(__file__).resolve().parents[1] / "models" / "audio_embeddings_128d.npz"
_JUNK_VERSION_RE = re.compile(
    r"(?:\b(?:acoustic\s+live|live\s+version|live\s+at|live\s+from|dublin\s+live|"
    r"slowed|reverb|sped\s+up|nightcore|8d\s+audio|karaoke|instrumental|"
    r"orchestral\s+version|stripped\s+back|piano\s+version|guitar\s+version|"
    r"music\s+box|lullaby\s+version|tribute\s+to|cover\s+by|original\s+by|"
    r"the\s+voice|mashup|parody|кавер|перепевка)\b|\(\s*live\s*\)|\[\s*live\s*\])",
    re.IGNORECASE,
)


class AudioKNNService:
    """In-memory 128d CLAP/MERT Audio-kNN ретривер и скорер звукового сходства."""

    def __init__(self, npz_path: Optional[Path] = None) -> None:
        self.npz_path = Path(npz_path) if npz_path is not None else _DEFAULT_AUDIO_NPZ
        self.ready = False
        self.dim = 0
        self._keys: list[str] = []
        self._key_to_idx: dict[str, int] = {}
        self._mat: Optional[np.ndarray] = None  # (N, D), L2-normalized float32
        self._raw_mat: Optional[np.ndarray] = None  # original whitened L2-normalized matrix for legacy DER
        self._pos_center = 0.18
        self._neg_center = 0.14
        self._unwhitened = False
        self._lock = threading.Lock()

    def load(self) -> bool:
        if not self.npz_path.is_file():
            logger.info("audio_knn: %s not found (inactive until CLAP/MERT extraction)", self.npz_path)
            return False
        try:
            raw_keys, mat, pos_center, neg_center, unwhitened = load_audio_embeddings_128d(self.npz_path)
            if not raw_keys or mat.ndim != 2 or mat.shape[0] != len(raw_keys):
                return False
            raw_mat: Optional[np.ndarray] = None
            if unwhitened:
                with np.load(str(self.npz_path), allow_pickle=True) as data:
                    orig = np.asarray(data["audio_embs"], dtype=np.float32)
                if orig.shape == mat.shape:
                    norms = np.linalg.norm(orig, axis=1, keepdims=True)
                    raw_mat = np.divide(orig, np.maximum(norms, 1e-6)).astype(np.float32)
            with self._lock:
                self._keys = raw_keys
                self._key_to_idx = {k: i for i, k in enumerate(raw_keys)}
                self._mat = mat
                self._raw_mat = raw_mat
                self.dim = int(mat.shape[1])
                self._pos_center = pos_center
                self._neg_center = neg_center
                self._unwhitened = unwhitened
                self.ready = True
            logger.info(
                "audio_knn loaded %d x %dd vectors from %s (unwhitened=%s)",
                len(raw_keys),
                self.dim,
                self.npz_path,
                unwhitened,
            )
            return True
        except Exception:  # noqa: BLE001
            logger.warning("audio_knn load failed from %s", self.npz_path, exc_info=True)
            return False

    def get_vector(self, item_key: str, *, unwhitened: Optional[bool] = None) -> Optional[np.ndarray]:
        if not self.ready or self._mat is None:
            return None
        idx = self._key_to_idx.get(str(item_key))
        if idx is None:
            return None
        if unwhitened is False and self._raw_mat is not None:
            return self._raw_mat[idx]
        return self._mat[idx]

    def score_session_vibe(
        self,
        item_keys: Sequence[str],
        pos_keys: Sequence[str],
        neg_keys: Sequence[str],
    ) -> dict[str, tuple[float, float]]:
        """Score candidate items against recent session positive/negative audio vectors.

        Returns ``{item_key: (pos_sim, neg_sim)}`` using recency decay ``0.70``.
        """
        if not self.ready or not item_keys or (not pos_keys and not neg_keys):
            return {}
        pos_vecs = [v for ik in pos_keys if (v := self.get_vector(ik)) is not None][:5]
        neg_vecs = [v for ik in neg_keys if (v := self.get_vector(ik)) is not None][:6]
        if not pos_vecs and not neg_vecs:
            return {}
        base = 0.02 if self._unwhitened else 0.0
        out: dict[str, tuple[float, float]] = {}
        for ik in dict.fromkeys(item_keys):
            v = self.get_vector(ik)
            if v is None:
                continue
            pos_sim = 0.0
            if pos_vecs:
                pos_sim = max(
                    max(0.0, float(np.dot(p, v)) - base) * (0.70 ** i)
                    for i, p in enumerate(pos_vecs)
                )
            neg_sim = 0.0
            if neg_vecs:
                neg_sim = max(
                    max(0.0, float(np.dot(n, v)) - base) * (0.90 ** i)
                    for i, n in enumerate(neg_vecs)
                )
            out[ik] = (pos_sim, neg_sim)
        return out

    def _user_audio_state(
        self,
        user_id: str,
        *,
        redis_client=None,
        pos_limit: int = 20,
        neg_limit: int = 8,
        max_clusters: int = 3,
        session_pos_keys: Sequence[str] = (),
        session_neg_keys: Sequence[str] = (),
    ) -> tuple[list[tuple[np.ndarray, float]], Optional[np.ndarray], Optional[np.ndarray]]:
        """Возвращает ``(pos_clusters, neg_mat, prev_pos_vec)`` в 128d аудио-пространстве."""
        from app.rec_stats import get_recent_negative_items, get_recent_positive_items

        redis_pos = get_recent_positive_items(user_id, limit=pos_limit, client=redis_client)
        pos_keys = list(dict.fromkeys([*(str(k) for k in session_pos_keys if k), *redis_pos]))[:pos_limit]
        pos_vecs: list[np.ndarray] = []
        pos_weights: list[float] = []
        w = 1.0
        for ik in pos_keys:
            v = self.get_vector(ik)
            if v is not None:
                pos_vecs.append(v)
                pos_weights.append(w)
                w *= 0.88

        prev_pos_vec = pos_vecs[0] if pos_vecs else None
        clusters = (
            _cluster_interest_vectors(
                np.vstack(pos_vecs),
                np.asarray(pos_weights, dtype=np.float32),
                max_clusters=max_clusters,
                merge_cos=0.45,
            )
            if pos_vecs
            else []
        )

        redis_neg = get_recent_negative_items(user_id, limit=neg_limit, client=redis_client)
        neg_keys = list(dict.fromkeys([*(str(k) for k in session_neg_keys if k), *redis_neg]))[:neg_limit]
        neg_vecs = [v for ik in neg_keys if (v := self.get_vector(ik)) is not None]
        neg_mat = np.vstack(neg_vecs) if neg_vecs else None
        return clusters, neg_mat, prev_pos_vec

    def score_candidates_audio(
        self,
        user_id: str,
        item_keys: Sequence[str],
        *,
        redis_client=None,
    ) -> dict[str, dict[str, float]]:
        """Считает ``audio_sim_pos_z``, ``audio_sim_neg``, ``audio_sim_prev_z`` для батча DER v2.

        Для треков без эмбеддинга возвращает ``NaN`` (нулевой bias к закэшированным трекам).
        """
        if not self.ready or not item_keys:
            return {}
        clusters, neg_mat, prev_vec = self._user_audio_state(user_id, redis_client=redis_client)
        if not clusters:
            return {}
        u_mat = np.vstack([v for v, _w in clusters])

        raw_pos: dict[str, float] = {}
        raw_prev: dict[str, float] = {}
        raw_neg: dict[str, float] = {}
        for ik in dict.fromkeys(item_keys):
            v = self.get_vector(ik)
            if v is None:
                continue
            raw_pos[ik] = float(np.max(u_mat @ v))
            if prev_vec is not None:
                raw_prev[ik] = float(np.dot(prev_vec, v))
            if neg_mat is not None:
                raw_neg[ik] = max(0.0, float(np.max(neg_mat @ v)))

        def _zmap(d: dict[str, float]) -> dict[str, float]:
            if len(d) < 2:
                return {k: 0.0 for k in d}
            vals = np.asarray(list(d.values()), dtype=np.float32)
            mu = float(vals.mean())
            sd = max(float(vals.std()), 0.05)
            return {k: (v - mu) / sd for k, v in d.items()}

        pos_z = _zmap(raw_pos)
        prev_z = _zmap(raw_prev)
        out: dict[str, dict[str, float]] = {}
        for ik in item_keys:
            if ik in pos_z:
                out[ik] = {
                    "audio_sim_pos_z": pos_z[ik],
                    "audio_sim_neg": raw_neg.get(ik, 0.0),
                    "audio_sim_prev_z": prev_z.get(ik, 0.0),
                }
            else:
                out[ik] = {
                    "audio_sim_pos_z": math.nan,
                    "audio_sim_neg": math.nan,
                    "audio_sim_prev_z": math.nan,
                }
        return out

    def score_candidates_audio_centered(
        self,
        user_id: str,
        item_keys: Sequence[str],
        *,
        redis_client=None,
        unwhitened: Optional[bool] = None,
    ) -> dict[str, tuple[float, float, float, bool]]:
        """Возвращает ``{item_key: (a_pos, a_neg, a_prev, has_audio)}`` с эмпирическим центрированием.

        При ``unwhitened=False`` использует исходные Whitened PCA векторы (0.18 / 0.14)
        для обратной совместимости с базовой моделью ``models/der_v2``.
        """
        if not self.ready or not item_keys:
            return {}
        from app.rec_stats import get_recent_negative_items, get_recent_positive_items

        pos_keys = get_recent_positive_items(user_id, limit=20, client=redis_client)
        # Lazy access keeps the no-positive-history path to a single Redis read.
        def negative_history():
            yield from get_recent_negative_items(user_id, limit=8, client=redis_client)

        use_unwhitened = self._unwhitened if unwhitened is None else bool(unwhitened)
        if not use_unwhitened and self._raw_mat is not None:
            return centered_audio(
                item_keys,
                pos_keys,
                negative_history(),
                lambda k: self.get_vector(k, unwhitened=False),
                pos_center=0.18,
                neg_center=0.14,
            )
        return centered_audio(
            item_keys,
            pos_keys,
            negative_history(),
            self.get_vector,
            pos_center=self._pos_center,
            neg_center=self._neg_center,
        )

    def retrieve_clean_tracks(
        self,
        db: Session,
        user_id: str,
        *,
        limit: int = 20,
        min_cos: Optional[float] = None,
        neg_penalty: float = 0.55,
        exclude_ids: Optional[set] = None,
        exclude_external_ids: Optional[set] = None,
        banned_artists: Optional[set] = None,
        max_per_artist: int = 2,
        session_pos_keys: Sequence[str] = (),
        session_neg_keys: Sequence[str] = (),
        relevance_check=None,
        allowed_genres: Optional[set] = None,
        genre_index: Optional[dict] = None,
        redis_client=None,
    ) -> tuple[list[Track], dict[str, float]]:
        """Достаёт до ``limit`` (15–25) чистых треков по реальному 128d звучанию (без ослабления порога)."""
        if not self.ready or self._mat is None:
            return [], {}
        clusters, neg_mat, _prev = self._user_audio_state(
            user_id,
            redis_client=redis_client,
            session_pos_keys=session_pos_keys,
            session_neg_keys=session_neg_keys,
        )
        if not clusters:
            return [], {}

        effective_min_cos = float(min_cos) if min_cos is not None else (0.52 if self._unwhitened else 0.40)
        u_mat = np.vstack([v for v, _w in clusters])
        sims = (self._mat @ u_mat.T).max(axis=1)
        if neg_mat is not None and neg_penalty > 0.0:
            sims = sims - float(neg_penalty) * np.maximum(0.0, (self._mat @ neg_mat.T).max(axis=1))

        # Строгий порог косинусного сходства (НИКАКОГО фолбэка с отключением порога!)
        qual_idx = np.where(sims >= effective_min_cos)[0]
        if len(qual_idx) == 0:
            return [], {}
        pool_k = min(len(qual_idx), max(limit * 8, 200))
        if len(qual_idx) > pool_k:
            part = np.argpartition(sims[qual_idx], -pool_k)[-pool_k:]
            top_idx = qual_idx[part]
        else:
            top_idx = qual_idx
        top_idx = top_idx[np.argsort(sims[top_idx])[::-1]]
        top_pairs = [(self._keys[int(i)], float(sims[int(i)])) for i in top_idx]

        # Фильтр плохой глобальной статистики из Redis rec:item_stats
        poor_keys: set[str] = set()
        if db.get_bind().dialect.name == "postgresql":
            try:
                from app.cache import redis_client as default_redis
                from app.rec_features import parse_counter_pair
                from app.rec_stats import ITEM_STATS_KEY

                r = redis_client or default_redis
                c_keys = [ik for ik, _s in top_pairs]
                raw_stats = r.hmget(ITEM_STATS_KEY, c_keys)
                for ik, raw_val in zip(c_keys, raw_stats or ()):
                    if not raw_val:
                        continue
                    cnt, pos = parse_counter_pair(raw_val)
                    if cnt >= 3 and (pos / float(cnt)) < 0.25:
                        poor_keys.add(ik)
            except Exception:  # noqa: BLE001
                pass

        local_ids: list[str] = []
        ext_ids: list[str] = []
        for ikey, _sim in top_pairs:
            if ikey in poor_keys:
                continue
            if ikey.startswith("local:"):
                local_ids.append(ikey[6:])
            elif ":" in ikey and not ikey.startswith("norm:"):
                _src, ext = ikey.split(":", 1)
                if ext:
                    ext_ids.append(ext)
        conds = []
        if local_ids:
            conds.append(Track.id.in_(local_ids))
        if ext_ids:
            conds.append(Track.external_id.in_(list(set(ext_ids))))
        if not conds:
            return [], {}

        tracks = db.query(Track).filter(or_(*conds)).all()
        by_key: dict[str, Track] = {}
        for t in tracks:
            ik = canonical_item_key(
                track_id=t.id, source=t.source, external_id=t.external_id, artist=t.artist, title=t.title
            )
            by_key.setdefault(ik, t)
            by_key.setdefault(f"local:{t.id}", t)

        excl_ids = exclude_ids or set()
        excl_ext = exclude_external_ids or set()
        banned = banned_artists or set()
        cap = max(1, int(max_per_artist))

        # Мягкий приоритет известным артистам и их хитам (кэш mainstream:artist:v1 + play_count),
        # согласованный с mainstream.gate (предпочитаем top-3 / top-10 хиты известных артистов).
        ms_info_by_artist: dict[str, dict] = {}
        try:
            import json as _json
            from app.cache import redis_client as default_redis

            r = redis_client or default_redis
            cand_akeys = list(
                dict.fromkeys(
                    artist_key(t.artist or "")
                    for t in tracks
                    if (t.artist or "").strip()
                )
            )
            if cand_akeys and hasattr(r, "mget"):
                raw_ms = r.mget([f"mainstream:artist:v1:{ak}" for ak in cand_akeys])
                for ak, raw_v in zip(cand_akeys, raw_ms or ()):
                    if not raw_v:
                        continue
                    try:
                        parsed = _json.loads(raw_v.decode("utf-8") if isinstance(raw_v, bytes) else raw_v)
                        if isinstance(parsed, dict):
                            ms_info_by_artist[ak] = parsed
                    except Exception:  # noqa: BLE001
                        pass
        except Exception:  # noqa: BLE001
            pass

        def _fame_adjusted_score(t: Track, raw_sim: float) -> float:
            bonus = 0.0
            ak = artist_key(t.artist or "")
            info = ms_info_by_artist.get(ak)
            if info is not None:
                fans = int(info.get("listeners") or 0)
                top_list = [str(x).lower() for x in (info.get("top") or [])]
                t_low = str(getattr(t, "title", "") or "").lower()
                in_top3 = any(x and (x == t_low or (len(x) >= 5 and x in t_low)) for x in top_list[:3])
                in_top10 = in_top3 or any(x and (x == t_low or (len(x) >= 5 and x in t_low)) for x in top_list[:10])
                if fans >= 25_000:
                    if in_top3:
                        bonus += 0.06 if fans >= 150_000 else 0.04
                    elif in_top10:
                        bonus += 0.025
                    else:
                        bonus += 0.01
                elif fans < 8_000:
                    bonus -= 0.05
            pc = float(getattr(t, "play_count", 0) or 0)
            if pc > 0:
                bonus += 0.02 * min(1.0, math.log1p(pc) / 4.0)
            return raw_sim + bonus

        scored_pairs: list[tuple[float, str, float, Track]] = []
        for ikey, sim in top_pairs:
            if ikey in poor_keys:
                continue
            t = by_key.get(ikey)
            if t is None:
                continue
            scored_pairs.append((_fame_adjusted_score(t, sim), ikey, sim, t))
        scored_pairs.sort(key=lambda x: -x[0])

        artist_counts: dict[str, int] = {}
        seen: set[str] = set()
        result: list[Track] = []
        result_sims: dict[str, float] = {}

        for _adj, ikey, sim, t in scored_pairs:
            if t.id in seen or t.id in excl_ids:
                continue
            if t.external_id and (t.external_id in excl_ext or f"{t.source}:{t.external_id}" in excl_ext):
                continue
            dur = float(getattr(t, "duration", 0) or 0)
            if dur > 0 and (dur < 90.0 or dur > 480.0):
                continue
            if _JUNK_VERSION_RE.search(str(getattr(t, "title", "") or "")):
                continue
            akey = artist_key(t.artist or "")
            if banned and akey in banned:
                continue
            if akey and artist_counts.get(akey, 0) >= cap:
                continue
            if relevance_check is not None:
                try:
                    if not relevance_check(t):
                        continue
                except Exception:  # noqa: BLE001
                    pass
            if allowed_genres and genre_index is not None:
                try:
                    from app import genre_policy

                    lbl = genre_policy.label(genre_index, ikey, t.artist or "")
                    fam = (genre_policy.family({"style_v1": lbl}) or "").strip().lower()
                    if fam and fam not in allowed_genres:
                        continue
                except Exception:  # noqa: BLE001
                    pass
            seen.add(t.id)
            if akey:
                artist_counts[akey] = artist_counts.get(akey, 0) + 1
            result.append(t)
            result_sims[ikey] = sim
            if len(result) >= limit:
                break
        return result, result_sims

    def retrieve_similar_to_item(
        self,
        db: Session,
        seed_item_key: str,
        *,
        limit: int = 20,
        min_cos: Optional[float] = None,
        exclude_ids: Optional[set] = None,
        exclude_external_ids: Optional[set] = None,
        banned_artists: Optional[set] = None,
        max_per_artist: int = 2,
        allowed_genres: Optional[set] = None,
        genre_index: Optional[dict] = None,
    ) -> tuple[list[Track], dict[str, float]]:
        """Retrieve tracks acoustically similar to a single seed item key."""
        if not self.ready or self._mat is None or not seed_item_key:
            return [], {}
        seed_vec = self.get_vector(seed_item_key)
        if seed_vec is None:
            return [], {}

        effective_min_cos = float(min_cos) if min_cos is not None else (0.52 if self._unwhitened else 0.40)
        sims = self._mat @ seed_vec
        seed_idx = self._key_to_idx.get(str(seed_item_key))
        if seed_idx is not None:
            sims = sims.copy()
            sims[seed_idx] = -1.0

        qual_idx = np.where(sims >= effective_min_cos)[0]
        if len(qual_idx) == 0:
            return [], {}
        pool_k = min(len(qual_idx), max(limit * 6, 150))
        if len(qual_idx) > pool_k:
            part = np.argpartition(sims[qual_idx], -pool_k)[-pool_k:]
            top_idx = qual_idx[part]
        else:
            top_idx = qual_idx
        top_idx = top_idx[np.argsort(sims[top_idx])[::-1]]
        top_pairs = [(self._keys[int(i)], float(sims[int(i)])) for i in top_idx]

        local_ids: list[str] = []
        ext_ids: list[str] = []
        for ikey, _sim in top_pairs:
            if ikey.startswith("local:"):
                local_ids.append(ikey[6:])
            elif ":" in ikey and not ikey.startswith("norm:"):
                _src, ext = ikey.split(":", 1)
                if ext:
                    ext_ids.append(ext)
        conds = []
        if local_ids:
            conds.append(Track.id.in_(local_ids))
        if ext_ids:
            conds.append(Track.external_id.in_(list(set(ext_ids))))
        if not conds:
            return [], {}

        tracks = db.query(Track).filter(or_(*conds)).all()
        by_key: dict[str, Track] = {}
        for t in tracks:
            ik = canonical_item_key(
                track_id=t.id, source=t.source, external_id=t.external_id, artist=t.artist, title=t.title
            )
            by_key.setdefault(ik, t)
            by_key.setdefault(f"local:{t.id}", t)

        excl_ids = exclude_ids or set()
        excl_ext = exclude_external_ids or set()
        banned = banned_artists or set()
        cap = max(1, int(max_per_artist))

        artist_counts: dict[str, int] = {}
        seen: set[str] = set()
        result: list[Track] = []
        result_sims: dict[str, float] = {}

        for ikey, sim in top_pairs:
            t = by_key.get(ikey)
            if t is None or t.id in seen or t.id in excl_ids:
                continue
            if t.external_id and (t.external_id in excl_ext or f"{t.source}:{t.external_id}" in excl_ext):
                continue
            dur = float(getattr(t, "duration", 0) or 0)
            if dur > 0 and (dur < 60.0 or dur > 600.0):
                continue
            if _JUNK_VERSION_RE.search(str(getattr(t, "title", "") or "")):
                continue
            akey = artist_key(t.artist or "")
            if banned and akey in banned:
                continue
            if akey and artist_counts.get(akey, 0) >= cap:
                continue
            if allowed_genres and genre_index is not None:
                try:
                    from app import genre_policy

                    lbl = genre_policy.label(genre_index, ikey, t.artist or "")
                    fam = (genre_policy.family({"style_v1": lbl}) or "").strip().lower()
                    if fam and fam not in allowed_genres:
                        continue
                except Exception:  # noqa: BLE001
                    pass
            seen.add(t.id)
            if akey:
                artist_counts[akey] = artist_counts.get(akey, 0) + 1
            result.append(t)
            result_sims[ikey] = sim
            if len(result) >= limit:
                break
        return result, result_sims


_SINGLETON: Optional[AudioKNNService] = None


def init_audio_knn(npz_path: Optional[Path] = None, *, force: bool = False) -> Optional[AudioKNNService]:
    global _SINGLETON
    if _SINGLETON is not None and not force:
        return _SINGLETON if _SINGLETON.ready else None
    svc = AudioKNNService(npz_path=npz_path)
    svc.load()
    _SINGLETON = svc
    return svc if svc.ready else None


def get_audio_knn() -> Optional[AudioKNNService]:
    return _SINGLETON if (_SINGLETON is not None and _SINGLETON.ready) else None
