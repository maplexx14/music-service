"""Единая разметка исхода показа: «хорошо», «плохо» или нейтрально.

Раньше правила жили в нескольких местах и расходились. Популяционный сигнал
волны считал позитивом любой ``listen``/``play``, а фронт шлёт ``listen`` при
КАЖДОМ уходе с трека, в том числе сразу после скипа. На проде (2026-10-01)
так «понравившимися» выглядели 88% треков волны против 11% по честной метке,
и у 2469 из 3219 треков один и тот же юзер был одновременно «за» и «против».

Правила (события одной позиции или одного юзера по треку, по времени):

* явная оценка главнее поведения: последний из like/unlike и dislike/undislike
  решает, если он в силе (лайк — хорошо, дизлайк — плохо);
* иначе дослушивание до ``GOOD_COMPLETION`` — хорошо;
* иначе скип или уход раньше ``BAD_COMPLETION`` — плохо;
* остальное (25–55%, ``play`` без ``listen``) — нейтрально.

Внутри «хорошо» — две ступени (правило владельца, 2026-10-14): от 55%
трек понравился, от ``STRONG_COMPLETION`` (80%) — понравился очень, как
лайк. Сильный исход весит больше в награде источника и в обучении ранкера.
"""
from __future__ import annotations

from collections import defaultdict
from typing import Any, Callable, Iterable, Mapping, Optional

GOOD_COMPLETION = 0.55
STRONG_COMPLETION = 0.8
BAD_COMPLETION = 0.25
FEEDBACK_EVENT_TYPES = ("listen", "like", "unlike", "skip", "dislike", "undislike")

_EXPLICIT = {"like": "good", "unlike": None, "dislike": "bad", "undislike": None}


def _norm_pos(value: Any) -> Optional[int]:
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def track_identities(
    *,
    track_id: Any = None,
    source: Any = None,
    external_id: Any = None,
    ext_to_local: Optional[Mapping[tuple[str, str], str]] = None,
    local_to_ext: Optional[Mapping[str, tuple[str, str]]] = None,
) -> set[str]:
    """Return all normalized identities for a track across local/provider IDs."""
    idents: set[str] = set()
    tid = str(track_id).strip() if track_id is not None else ""
    src = str(source).strip().lower() if source is not None else ""
    ext = str(external_id).strip() if external_id is not None else ""
    if tid:
        idents.add(f"local:{tid}")
        if local_to_ext is not None:
            mapped_ext = local_to_ext.get(tid)
            if mapped_ext and mapped_ext[0] and mapped_ext[1]:
                m_src = str(mapped_ext[0]).strip().lower()
                m_ext = str(mapped_ext[1]).strip()
                idents.add(f"{m_src}:{m_ext}")
    if src and ext:
        idents.add(f"{src}:{ext}")
        if ext_to_local is not None:
            mapped_tid = ext_to_local.get((src, ext))
            if mapped_tid:
                idents.add(f"local:{str(mapped_tid).strip()}")
    return idents


class FeedbackEventIndex:
    """Chronological index of feedback events keyed by slot and positionless fallback."""

    __slots__ = ("by_slot", "by_request_no_pos")

    def __init__(self) -> None:
        self.by_slot: dict[tuple[str, str, str, int], list[tuple[int, Any, set[str]]]] = defaultdict(list)
        self.by_request_no_pos: dict[tuple[str, str, str], list[tuple[int, Any, set[str]]]] = defaultdict(list)

    def match_events(
        self,
        *,
        user_id: Any,
        surface: Any,
        request_id: Any,
        position: Any = None,
        track_id: Any = None,
        source: Any = None,
        external_id: Any = None,
        ext_to_local: Optional[Mapping[tuple[str, str], str]] = None,
        local_to_ext: Optional[Mapping[str, tuple[str, str]]] = None,
    ) -> list[Any]:
        """Return matching feedback events in their original chronological order."""
        req = str(request_id).strip() if request_id is not None else ""
        if not req:
            return []
        uid = str(user_id) if user_id is not None else ""
        surf = str(surface or "").strip().lower()
        delivery_idents = track_identities(
            track_id=track_id,
            source=source,
            external_id=external_id,
            ext_to_local=ext_to_local,
            local_to_ext=local_to_ext,
        )
        if not delivery_idents:
            return []
        pos = _norm_pos(position)
        candidates: list[tuple[int, Any, set[str]]] = []
        if pos is not None:
            candidates.extend(self.by_slot.get((uid, surf, req, pos), ()))
        candidates.extend(self.by_request_no_pos.get((uid, surf, req), ()))
        if surf:
            candidates.extend(self.by_request_no_pos.get((uid, "", req), ()))
        if not candidates:
            return []
        matched = [
            (order_idx, ev)
            for order_idx, ev, ev_idents in candidates
            if ev_idents & delivery_idents
        ]
        if not matched:
            return []
        if len(matched) > 1:
            matched.sort(key=lambda pair: pair[0])
        return [ev for _idx, ev in matched]

    def outcome_for(
        self,
        *,
        user_id: Any,
        surface: Any,
        request_id: Any,
        position: Any = None,
        track_id: Any = None,
        source: Any = None,
        external_id: Any = None,
        ext_to_local: Optional[Mapping[tuple[str, str], str]] = None,
        local_to_ext: Optional[Mapping[str, tuple[str, str]]] = None,
        event_type_of: Callable[[Any], str],
        value_of: Callable[[Any], Any],
    ) -> Optional[tuple["OutcomeTracker", list[Any]]]:
        """Merge all matching feedback events for a delivery into one OutcomeTracker."""
        events = self.match_events(
            user_id=user_id,
            surface=surface,
            request_id=request_id,
            position=position,
            track_id=track_id,
            source=source,
            external_id=external_id,
            ext_to_local=ext_to_local,
            local_to_ext=local_to_ext,
        )
        if not events:
            return None
        tracker = OutcomeTracker()
        for ev in events:
            tracker.add(event_type_of(ev), value_of(ev))
        return tracker, events


def index_feedback_events(
    events: Iterable[Any],
    *,
    user_id_of: Callable[[Any], Any],
    surface_of: Callable[[Any], Any],
    request_id_of: Callable[[Any], Any],
    position_of: Callable[[Any], Any],
    track_id_of: Callable[[Any], Any],
    source_of: Callable[[Any], Any],
    external_id_of: Callable[[Any], Any],
    event_type_of: Callable[[Any], str],
    ext_to_local: Optional[Mapping[tuple[str, str], str]] = None,
    local_to_ext: Optional[Mapping[str, tuple[str, str]]] = None,
) -> FeedbackEventIndex:
    """Index chronologically sorted feedback events by slot and positionless fallback."""
    index = FeedbackEventIndex()
    for order_idx, ev in enumerate(events):
        et = str(event_type_of(ev) or "").strip().lower()
        if et not in FEEDBACK_EVENT_TYPES:
            continue
        req = str(request_id_of(ev) or "").strip()
        if not req:
            continue
        ev_idents = track_identities(
            track_id=track_id_of(ev),
            source=source_of(ev),
            external_id=external_id_of(ev),
            ext_to_local=ext_to_local,
            local_to_ext=local_to_ext,
        )
        if not ev_idents:
            continue
        uid = str(user_id_of(ev)) if user_id_of(ev) is not None else ""
        surf = str(surface_of(ev) or "").strip().lower()
        pos = _norm_pos(position_of(ev))
        entry = (order_idx, ev, ev_idents)
        if pos is not None:
            index.by_slot[(uid, surf, req, pos)].append(entry)
        else:
            index.by_request_no_pos[(uid, surf, req)].append(entry)
    return index


class OutcomeTracker:
    """Копит события одной позиции; события подавать в порядке времени."""

    __slots__ = ("explicit", "completion", "skipped")

    def __init__(self) -> None:
        self.explicit: Optional[str] = None
        self.completion: Optional[float] = None
        self.skipped = False

    def add(self, event_type: str, value=None) -> None:
        if event_type in _EXPLICIT:
            if event_type in ("unlike", "undislike"):
                # Снятие оценки отменяет только свою же оценку: unlike после
                # дизлайка дизлайк не трогает.
                cancelled = "good" if event_type == "unlike" else "bad"
                if self.explicit == cancelled:
                    self.explicit = None
            else:
                self.explicit = _EXPLICIT[event_type]
        elif event_type == "skip":
            self.skipped = True
        elif event_type == "listen" and value is not None:
            self.completion = max(self.completion or 0.0, float(value))

    @property
    def label(self) -> Optional[str]:
        if self.explicit is not None:
            return self.explicit
        if self.completion is not None and self.completion >= GOOD_COMPLETION:
            return "good"
        if self.skipped or (self.completion is not None and self.completion < BAD_COMPLETION):
            return "bad"
        return None

    @property
    def good(self) -> bool:
        return self.label == "good"

    @property
    def strong(self) -> bool:
        """Очень понравился: лайк или дослушивание до ``STRONG_COMPLETION``."""
        if self.explicit is not None:
            return self.explicit == "good"
        return self.completion is not None and self.completion >= STRONG_COMPLETION

    @property
    def bad(self) -> bool:
        return self.label == "bad"
