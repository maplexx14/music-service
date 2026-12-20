"""Управление режимом выкатки THUNDER (THUN + DER, Этапы 1–4).

Архитектура и нейминг:
- **THUN** (Two-tower Hybrid User-track Network) — ``thun-v3`` (Multi-Interest K=3 +
  аудио-эмбеддинги + текстовые признаки + hard negatives + популярность).
- **DER** (Deep Ensemble Ranker) — ``der-v1`` (MLP ``modern_rec_ranker.onnx`` + CatBoost).
- **THUNDER** (``thun-v3+der-v1``) — полный двухэтапный конвейер с Diversity Reranker.

Переменные окружения:
- ``REC_V2_MODE``:
  - ``"ab"`` — детерминированный sticky A/B-тест по ``user_id`` (доля ``REC_V2_AB_RATIO``
    попадает в ``treatment`` → ``"active"``, остальные в ``control`` → ``"shadow"``);
    пользователи из allowlist (``founder``) всегда остаются в ``forced_active``.
  - ``"shadow"`` — все в ``"shadow"``, кроме allowlist (``founder`` → ``"active"``).
  - ``"active"`` — THUNDER включён для всех.
  - ``"off"`` — THUNDER не вызывается.
- ``REC_V2_AB_RATIO``: доля пользователей в treatment-ветке при ``REC_V2_MODE=ab``
  (по умолчанию ``0.5`` — 50/50).
- ``REC_V2_AB_SALT``: соль хэша для разбиения A/B (по умолчанию ``"rec-v2-ab-7d-16"``).
- ``REC_V2_ACTIVE_USERNAMES``: список username через запятую для принудительного
  активного режима (по умолчанию ``"founder"``).
- ``REC_V2_ACTIVE_USERS``: список user_id (UUID или ``"1"``) через запятую.

Поведение:
- ``"active"`` — THUN (топ-100) + 38-призначный DER + Diversity Reranker реально формируют выдачу.
- ``"shadow"`` — пользователь получает прежнюю выдачу (control), а скоры THUNDER
  логируются в ``recommendation_impressions.features["shadow_v2"]``.
- ``"off"`` — THUNDER не вызывается.
"""
from __future__ import annotations

import hashlib
import os
from typing import Literal, Optional

RolloutMode = Literal["active", "shadow", "off"]

# Официальные идентификаторы моделей и конвейера THUNDER (THUN + DER)
RETRIEVER_NAME = "THUN"
RETRIEVER_VERSION = "thun-v3"
RANKER_NAME = "DER"
RANKER_VERSION = "der-v1"
PIPELINE_NAME = "THUNDER"
PIPELINE_VERSION = "thun-v3+der-v1"


def _parse_csv_lower(raw: str) -> frozenset[str]:
    return frozenset(part.strip().lower() for part in (raw or "").split(",") if part.strip())


def _parse_ratio(raw: str, default: float = 0.5) -> float:
    try:
        val = float(raw)
    except (TypeError, ValueError):
        return default
    if val != val:  # NaN
        return default
    return min(1.0, max(0.0, val))


def _ab_hash_unit(user_id: str, salt: str) -> float:
    digest = hashlib.blake2b(f"{salt}:{user_id}".encode("utf-8"), digest_size=8).digest()
    return int.from_bytes(digest, "big") / float(1 << 64)


def rec_v2_assignment_for_user(
    user_id: Optional[str],
    username: Optional[str] = None,
) -> tuple[RolloutMode, str]:
    """Возвращает ``(mode, bucket)`` для пользователя.

    ``bucket`` пишется в ``recommendation_impressions.features["rec_v2_bucket"]``
    для чистого A/B-анализа (``treatment`` vs ``control``, отдельно от ``forced_active``).
    """
    global_mode = (os.getenv("REC_V2_MODE", "shadow") or "shadow").strip().lower()
    if global_mode == "off":
        return "off", "off"
    if global_mode == "active":
        return "active", "global_active"

    active_users = _parse_csv_lower(os.getenv("REC_V2_ACTIVE_USERS", "1"))
    active_usernames = _parse_csv_lower(os.getenv("REC_V2_ACTIVE_USERNAMES", "founder"))

    uid_norm = (str(user_id) if user_id is not None else "").strip().lower()
    uname_norm = (username or "").strip().lower()
    if (uid_norm and uid_norm in active_users) or (uname_norm and uname_norm in active_usernames):
        return "active", "forced_active"

    if global_mode == "ab":
        ratio = _parse_ratio(os.getenv("REC_V2_AB_RATIO", "0.5"), default=0.5)
        salt = (os.getenv("REC_V2_AB_SALT", "rec-v2-ab-7d-16") or "rec-v2-ab-7d-16").strip()
        key = uid_norm or uname_norm
        if key and _ab_hash_unit(key, salt) < ratio:
            return "active", "treatment"
        return "shadow", "control"

    return "shadow", "global_shadow"


def rec_v2_mode_for_user(
    user_id: Optional[str],
    username: Optional[str] = None,
) -> RolloutMode:
    """Определяет режим работы новой рекомендательной системы для конкретного пользователя."""
    mode, _bucket = rec_v2_assignment_for_user(user_id, username)
    return mode
