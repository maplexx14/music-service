"""Управление режимом выкатки новой рекомендательной системы (Этапы 1–4).

Переменные окружения:
- ``REC_V2_MODE``: ``"shadow"`` (по умолчанию на проде) | ``"active"`` | ``"off"``.
- ``REC_V2_ACTIVE_USERNAMES``: список username через запятую, для которых система
  включена в активном режиме (по умолчанию ``"founder"``).
- ``REC_V2_ACTIVE_USERS``: список user_id (UUID или ``"1"``) через запятую для
  активного режима.

Поведение:
- ``"active"`` — Two-Tower (топ-100 pgvector) + 38-призначный батч-ансамбль +
  Diversity Reranker реально формируют выдачу.
- ``"shadow"`` — пользователь получает прежнюю выдачу, а скоры ансамбля и
  ``tt_score`` логируются в ``recommendation_impressions.features["shadow_v2"]``
  для онлайн-сравнения без риска для продакшена.
- ``"off"`` — новая система не вызывается.
"""
from __future__ import annotations

import os
from typing import Literal, Optional

RolloutMode = Literal["active", "shadow", "off"]


def _parse_csv_lower(raw: str) -> frozenset[str]:
    return frozenset(part.strip().lower() for part in (raw or "").split(",") if part.strip())


def rec_v2_mode_for_user(
    user_id: Optional[str],
    username: Optional[str] = None,
) -> RolloutMode:
    """Определяет режим работы новой рекомендательной системы для конкретного пользователя."""
    global_mode = (os.getenv("REC_V2_MODE", "shadow") or "shadow").strip().lower()
    if global_mode == "off":
        return "off"
    if global_mode == "active":
        return "active"

    active_users = _parse_csv_lower(os.getenv("REC_V2_ACTIVE_USERS", "1"))
    active_usernames = _parse_csv_lower(os.getenv("REC_V2_ACTIVE_USERNAMES", "founder"))

    uid_norm = (str(user_id) if user_id is not None else "").strip().lower()
    uname_norm = (username or "").strip().lower()
    if (uid_norm and uid_norm in active_users) or (uname_norm and uname_norm in active_usernames):
        return "active"

    return "shadow"
