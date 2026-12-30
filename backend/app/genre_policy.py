"""Genre estimates are separate from provider metadata and source quotas."""
from collections import Counter, defaultdict
import hashlib
from functools import lru_cache
import json
import os
from pathlib import Path
import re

from app.rec_features import canonical_item_key


def artist_name(name):
    return re.split(r',|\s+(?:feat\.?|ft\.?|&|x)\s+', (name or '').casefold().replace('ё','е'))[0].strip().removesuffix(' - topic')


@lru_cache(maxsize=2)
def load_index(path=None):
    path = Path(path or os.environ.get('BOLT_GENRE_INDEX') or Path(__file__).resolve().parents[1]/'models/genre_index.json')
    if not path.is_file():
        return {}
    if path.suffix == ".sqlite":
        from app.genre_catalog import Index
        return Index(path)
    index = json.loads(path.read_text(encoding="utf-8"))
    if index.get('version') != 1:
        raise ValueError('Unsupported genre index')
    return index


FEATURES = ["style_known", "style_likes", "style_dislikes", "style_artists", "style_penalty"]
MIN_CONF = .65


def label(index, key, artist):
    if hasattr(index, 'lookup'):
        return index.delta.get(key) or index.lookup('tracks', key) or index.lookup('artists', artist_name(artist))
    return index.get('tracks', {}).get(key) or index.get('artists', {}).get(artist_name(artist))


class Profile:
    """One current explicit verdict per provider track, irrespective of retries."""
    def __init__(self, index):
        self.index = index
        self.current = {}
        self.like = Counter()
        self.dislike = Counter()
        self.rejected = defaultdict(Counter)
        self.seen = defaultdict(set)
        self.interests = Counter()
        self.diverse = False

    def update(self, key, artist, event):
        info = label(self.index, key, artist)
        if not info or info[3] < MIN_CONF:
            return
        family = info[0][0]
        if event in ('listen', 'skip', 'impression'):
            self.seen[family].add(key)
            return
        old = self.current.get(key)
        if event in ('unlike', 'undislike'):
            if not old or old[0] != event[2:]:
                return
        elif event not in ('like','dislike'):
            return
        if old:
            kind, g, a = self.current.pop(key)
            if kind == 'like':
                self.like[g] -= 1
            else:
                self.dislike[g] -= 1
                self.rejected[g][a] -= 1
                if not self.rejected[g][a]:
                    del self.rejected[g][a]
        if event in ('like','dislike'):
            a = artist_name(artist)
            self.current[key] = (event, family, a)
            if event == 'like':
                self.like[family] += 1
            else:
                self.dislike[family] += 1
                self.rejected[family][a] += 1

    def features(self, key, artist):
        info = label(self.index, key, artist)
        if not info or info[3] < MIN_CONF:
            return [0.] * len(FEATURES)
        g = info[0][0]
        bad, good = self.dislike[g], self.like[g]
        artists = len(self.rejected[g])
        support = max(len(self.seen[g]), good + bad)
        # Multiple independent artists required. No genre is permanently excluded.
        # Smooth both the rejection rate and the balance of explicit votes.
        # Missing exposure history is weaker evidence than measured rejection.
        measured = min(1., len(self.seen[g]) / max(1, bad))
        rejection = bad / (12 + support)
        balance = bad / (4 + bad + 2*good)
        penalty = (rejection * balance) ** .5 * (.5 + .5*measured) if artists >= 2 else 0.
        return [1., min(good,100)/100, min(bad,100)/100, min(artists,20)/20, penalty]

    def annotate(self, features, key, artist):
        info = label(self.index, key, artist)
        if info:
            features['style_v1'] = info
        features['style_inputs'] = self.features(key, artist)
        features['style_diverse'] = self.diverse


def family(row):
    info = row.get("style_v1")
    return info[0][0] if info and info[3] >= MIN_CONF else None


def rerank(
    pool,
    get,
    previous=(),
    *,
    diverse=True,
    strength=1.,
    lock_first=False,
    window=6,
    kind=None,
    negative=True,
    active_moods=(),
    avoid_families=(),
):
    """Stable bounded rerank. Never inject unknown tracks as a diversity reward."""
    remaining = list(pool)
    result = []
    tail = list(previous)[-6:]
    active_set = set(active_moods or ())
    avoid_set = set(avoid_families or ())
    while remaining:
        def cost(i):
            row = get(remaining[i])
            g = family(row)
            penalty = (row.get("style_inputs") or [0])[-1]
            repeat = 0.
            if diverse and g and g not in active_set:
                repeat = 3.5 if tail[-2:] == [g, g] else 0
            session_avoid = 2.5 if (g and g in avoid_set) else 0.
            return i + strength*((4*penalty if negative else 0)+repeat+session_avoid)
        best = 0
        if not (lock_first and not result) and family(get(remaining[0])):
            choices = [i for i in range(min(window,len(remaining))) if family(get(remaining[i]))
                       and (kind is None or kind(remaining[i]) == kind(remaining[0]))]
            best = min(choices,key=cost)
        chosen = remaining.pop(best)
        result.append(chosen)
        g = family(get(chosen))
        if g:
            tail = (tail+[g])[-6:]
    return result

ACTIONS = ("impression", "skip", "listen", "like", "unlike", "dislike", "undislike")


def arm(uid):
    mode = os.getenv("BOLT_GENRE_MODE", "shadow")
    if mode == "experiment":
        bucket = hashlib.sha256(f"styles-v1:{uid}".encode()).digest()[0]
        return ("control", "negative", "spacing", "active")[bucket % 4]
    return mode if mode in ("control", "negative", "spacing", "active") else "shadow"


def online_profile(db, uid, events, track, liked_playlist, collection, dislikes, prefs):
    index = load_index()
    if not index:
        return None
    from sqlalchemy import select
    from app.models import playlist_tracks
    if hasattr(index, 'refresh'):
        index.refresh()
    profile = Profile(index)
    c = events.c
    rows = db.execute(select(
        c.track_id, c.source, c.external_id, c.artist, c.event_type,
        track.source, track.external_id, track.artist
    ).select_from(events.outerjoin(track.__table__, c.track_id == track.id)).where(
        c.user_id == uid, c.event_type.in_(ACTIONS)
    ).order_by(c.occurred_at, c.id))
    for tid, src, ext, artist, event, local_src, local_ext, local_artist in rows:
        if local_src and local_ext:
            src, ext = local_src, local_ext
        key = canonical_item_key(track_id=tid, source=src, external_id=ext)
        if key != "unknown":
            profile.update(key, artist or local_artist, event)

    def keys(rows):
        for tid, artist, _, src, ext, _ in rows:
            yield canonical_item_key(track_id=tid, source=src, external_id=ext), artist

    for key, artist in dict(keys(collection)).items():
        info = label(index, key, artist)
        if info and info[3] >= MIN_CONF:
            profile.interests[info[0][0]] += 1
    if liked_playlist is not None:
        liked_ids = set(db.execute(select(playlist_tracks.c.track_id).where(
            playlist_tracks.c.playlist_id == liked_playlist
        )).scalars())
        for key, artist in keys(r for r in collection if r[0] in liked_ids):
            if key not in profile.current:
                profile.update(key, artist, "like")
    for key, artist in keys(dislikes):
        profile.update(key, artist, "dislike")
    profile.diverse = len(prefs) != 1 and sum(n >= 2 for n in profile.interests.values()) >= 2
    return profile


def candidate_key(item):
    get = item.get if isinstance(item, dict) else lambda k: getattr(item, k, None)
    return canonical_item_key(track_id=get("id"), source=get("source"), external_id=get("external_id"))


def reserve(items, count, profile, artist_of):
    """Replace at most two duplicate families within the same retrieval quota."""
    if not profile or not profile.diverse or count < 3 or len(items) <= count:
        return items[:count]

    def group(item):
        info = label(profile.index, candidate_key(item), artist_of(item))
        return family({"style_v1": info})

    result = items[:count]
    groups = list(map(group, result))
    freq = Counter(groups)
    added = 0
    for item in items[count:count + 50]:
        g = group(item)
        if not g or freq[g] or profile.interests[g] < 2:
            continue
        slot = next((i for i in reversed(range(count)) if groups[i] and freq[groups[i]] > 2), None)
        if slot is None:
            break
        freq[groups[slot]] -= 1
        freq[g] += 1
        result[slot], groups[slot] = item, g
        added += 1
        if added == 2:
            break
    return result

