import random

from app import flow_session, learned_ranker


def _pool(artists):
    return [{"id": index, "artist": artist} for index, artist in enumerate(artists)]


def _select(pool, features, session=None, arm="session", **kwargs):
    return flow_session.select(
        pool,
        limit=kwargs.pop("limit", 4),
        arm=arm,
        identity_of=lambda item: item["id"],
        artist_of=lambda item: item["artist"],
        features=features,
        session=session,
        rng=kwargs.pop("rng", random.Random(5)),
        **kwargs,
    )


def test_parse_session_keeps_known_codes_and_tail():
    events = flow_session.parse_session("n1,x2,cytmusic:ab,,s3")
    assert events == [("n", "1"), ("c", "ytmusic:ab"), ("s", "3")]
    many = ",".join(f"s{i}" for i in range(100))
    assert len(flow_session.parse_session(many)) == flow_session.SESSION_MAX_EVENTS


def test_control_arm_keeps_precomputed_order():
    pool = _pool(["a", "b", "c", "d", "e"])
    chosen, extra = _select(pool, {}, arm="control", limit=3)
    assert [item["id"] for item in chosen] == [0, 1, 2]
    assert all(row == {"arm": "control"} for row in extra.values())


def test_skip_before_sound_pushes_the_artist_down():
    """Скип до звука — отказ по названию и обложке: артист уходит вниз."""
    meta = {"9": {"artist": "a"}}
    state = flow_session.SessionState(flow_session.parse_session("n9"), meta.get)
    pool = _pool(["a", "b", "c", "d", "e", "f"])
    chosen, extra = _select(pool, {}, state, rng=random.Random(1), limit=4)
    assert "a" not in [item["artist"] for item in chosen]
    assert all(row["arm"] == "session" for row in extra.values())


def test_session_prefers_the_origin_the_listener_accepts():
    meta = {
        "1": {"artist": "x", "origin": "local", "novel": True},
        "2": {"artist": "y", "origin": "local", "novel": True},
        "3": {"artist": "z", "origin": "liked", "novel": False},
    }
    state = flow_session.SessionState(flow_session.parse_session("s1,s2,c3"), meta.get)
    pool = _pool(["l1", "l2", "l3", "k1", "k2", "k3"])
    features = {
        index: {"origin": "local" if index < 3 else "liked", "novel": index < 3}
        for index in range(6)
    }
    no_explore = random.Random(0)
    no_explore.random = lambda: 0.99
    chosen, _extra = _select(pool, features, state, rng=no_explore, limit=3)
    assert [item["artist"] for item in chosen] == ["k1", "k2", "k3"]


def test_without_signals_session_arm_keeps_order():
    pool = _pool(["a", "b", "c", "d"])
    rng = random.Random(0)
    rng.random = lambda: 0.99  # без разведки
    chosen, _extra = _select(pool, {}, flow_session.SessionState([], {}.get), rng=rng)
    assert [item["id"] for item in chosen] == [0, 1, 2, 3]


def test_session_arm_keeps_artist_gap_with_previous_portion():
    """Переставленный по сессии пул разносит артистов и на стыке порций."""
    meta = {"9": {"artist": "z"}}
    state = flow_session.SessionState(flow_session.parse_session("s9"), meta.get)
    pool = _pool(["z", "a", "a", "b", "c", "d", "e"])
    rng = random.Random(0)
    rng.random = lambda: 0.99
    chosen, _extra = _select(pool, {}, state, rng=rng, previous_artists=["a"])
    artists = [item["artist"] for item in chosen]
    assert artists[0] != "a"
    assert artists.count("a") <= 1


def test_without_session_terms_pool_order_is_kept_as_interleaved():
    pool = _pool(["a", "b", "c", "d", "e"])
    rng = random.Random(0)
    rng.random = lambda: 0.99
    chosen, _extra = _select(
        pool, {}, flow_session.SessionState([], {}.get), rng=rng, previous_artists=["a"]
    )
    assert [item["id"] for item in chosen] == [0, 1, 2, 3]


def test_exploration_logs_propensity():
    pool = _pool([f"a{i}" for i in range(10)])
    rng = random.Random(0)
    rng.random = lambda: 0.0  # каждое место — разведка
    chosen, extra = _select(pool, {}, flow_session.SessionState([], {}.get), rng=rng, limit=3)
    explored = [row for row in extra.values() if row.get("explore")]
    assert len(explored) == 3
    assert all(0 < row["propensity"] <= flow_session.EXPLORE_RATE for row in explored)


def test_learned_scores_reorder_session_arm():
    pool = _pool(["a", "b", "c", "d"])
    features = {index: {"components": {"affinity": float(index)}} for index in range(4)}
    rng = random.Random(0)
    rng.random = lambda: 0.99
    chosen, extra = _select(
        pool,
        features,
        flow_session.SessionState([], {}.get),
        rng=rng,
        learned=lambda f: 0.8 * f["components"]["affinity"],
        limit=2,
    )
    assert [item["artist"] for item in chosen] == ["d", "c"]
    assert "learned" in extra[3]


def test_neighbours_of_liked_artist_go_up():
    meta = {"1": {"artist": "seed"}}
    state = flow_session.SessionState(flow_session.parse_session("l1"), meta.get)
    pool = _pool(["a", "b", "c", "d", "near"])
    rng = random.Random(0)
    rng.random = lambda: 0.99
    chosen, _extra = _select(pool, {}, state, rng=rng, neighbours={"near"}, limit=3)
    assert "near" in [item["artist"] for item in chosen]
    assert state.positive_artists == ["seed"]


def test_auc_basics():
    assert learned_ranker.auc([0.1, 0.2, 0.9, 0.8], [0, 0, 1, 1]) == 1.0
    assert learned_ranker.auc([0.5, 0.5], [0, 1]) == 0.5


def test_ranker_learns_a_predictive_feature_and_rejects_noise():
    rng = random.Random(3)
    samples = []
    for index in range(1200):
        affinity = rng.random()
        origin = rng.choice(["liked", "local"])
        p = 0.05 + 0.5 * affinity + (0.2 if origin == "liked" else 0.0)
        samples.append(
            ({"components": {"affinity": affinity}, "origin": origin}, int(rng.random() < p), index)
        )
    model = learned_ranker.train(samples)
    assert model is not None and model["auc"] > 0.65
    score = learned_ranker.scorer(model)
    high = score({"components": {"affinity": 0.9}, "origin": "liked"})
    low = score({"components": {"affinity": 0.1}, "origin": "local"})
    assert high > low

    noise = [
        ({"components": {"affinity": rng.random()}}, int(rng.random() < 0.3), index)
        for index in range(1200)
    ]
    assert learned_ranker.train(noise) is None


def test_ranker_rejected_when_no_better_than_manual_score():
    # Исход зависит только от суммы компонент — ручной скор уже знает всё,
    # модели нечего добавить.
    rng = random.Random(5)
    samples = []
    for index in range(1200):
        affinity = rng.random()
        samples.append(({"components": {"affinity": affinity}}, int(rng.random() < 0.1 + 0.6 * affinity), index))
    assert learned_ranker.train(samples) is None


def test_ranker_needs_enough_rows():
    samples = [({"components": {"affinity": 1.0}}, 1, i) for i in range(50)]
    assert learned_ranker.train(samples) is None


def test_samples_skip_neutral_and_unscored_rows():
    from datetime import datetime, timezone

    now = datetime.now(timezone.utc)
    rows = [
        {"good": True, "strong": True, "bad": False, "features": {"components": {"a": 1}}, "shown_at": now},
        {"good": True, "strong": False, "bad": False, "features": {"components": {"a": 1}}, "shown_at": now},
        {"good": False, "bad": True, "features": {"components": {"a": 1}}, "shown_at": now},
        {"good": False, "bad": False, "features": {"components": {"a": 1}}, "shown_at": now},
        {"good": True, "bad": False, "features": {}, "shown_at": now},
    ]
    samples = learned_ranker.samples_from_outcomes(rows)
    assert [(label, weight) for _f, label, _a, weight in samples] == [
        (1, learned_ranker.STRONG_WEIGHT), (1, 1.0), (0, 1.0),
    ]


def test_weighted_auc_counts_pairs_by_weight():
    # Хороший выше одного плохого и ниже другого: без весов 0.5; нижний
    # плохой весит 3 — три пары из четырёх упорядочены верно.
    assert learned_ranker.auc([0.3, 0.5, 0.7], [0, 1, 0]) == 0.5
    assert learned_ranker.auc([0.3, 0.5, 0.7], [0, 1, 0], [3.0, 1.0, 1.0]) == 0.75


def _heavy_and_light_users(light_users, light_rows, light_outcome, seed=7):
    """Тяжёлый юзер (своя модель) любит кириллицу и слушает последним, как
    владелец на проде; у лёгких исход решает light_outcome(features, rng)."""
    rng = random.Random(seed)

    def features():
        return {
            "components": {"affinity": rng.random()},
            "origin": rng.choice(["liked", "local"]),
            **({"script": "cyr"} if rng.random() < 0.5 else {}),
        }

    per_user = {}
    moment = 0
    for user_id in range(2, 2 + light_users):
        rows = []
        for _ in range(light_rows):
            row = features()
            rows.append((row, int(light_outcome(row, rng)), moment))
            moment += 1
        per_user[user_id] = rows
    heavy = []
    for _ in range(2000):
        row = features()
        heavy.append((row, int(rng.random() < (0.6 if row.get("script") == "cyr" else 0.05)), moment))
        moment += 1
    per_user[1] = heavy
    return per_user


def test_global_model_follows_users_without_their_own_model():
    """Глобальная модель — для юзеров без своей: тяжёлый юзер её не перевешивает."""
    per_user = _heavy_and_light_users(
        4, 150, lambda row, rng: rng.random() < (0.5 if row["origin"] == "liked" else 0.05)
    )
    model = learned_ranker.train_global(per_user)
    assert model is not None
    score = learned_ranker.scorer(model)
    liked_latin = score({"components": {"affinity": 0.5}, "origin": "liked"})
    local_cyrillic = score({"components": {"affinity": 0.5}, "origin": "local", "script": "cyr"})
    assert liked_latin > local_cyrillic


def test_global_model_rejected_when_it_helps_only_the_heavy_user():
    # У лёгких юзеров исход случайный: модель, выученная на тяжёлом, им
    # ничего не даёт — значит, глобальной модели нет, а не его вкус всем.
    per_user = _heavy_and_light_users(8, 500, lambda row, rng: rng.random() < 0.3)
    assert learned_ranker.train_global(per_user) is None
    assert learned_ranker.train(per_user[1]) is not None


def test_global_model_needs_enough_outcomes_to_check_on():
    # Лёгких юзеров мало: в отложенной части меньше MIN_HOLDOUT_CLASS хороших.
    per_user = _heavy_and_light_users(
        1, 40, lambda row, rng: rng.random() < (0.5 if row["origin"] == "liked" else 0.05)
    )
    assert learned_ranker.train_global(per_user) is None


def test_artist_proximity_ranks_neighbours_of_favorites(monkeypatch):
    import asyncio

    from app import mainstream
    from app.routers import flow

    async def similar(artist):
        return {"anchor": ["Near", "Far"] + [f"x{i}" for i in range(40)]}.get(artist, [])

    monkeypatch.setattr(mainstream, "cached_similar_artists", similar)
    proximity = asyncio.run(flow._artist_proximity(["anchor"], fetch=False, timeout=1.0))
    assert proximity["anchor"] == 1.0
    assert proximity["near"] == 1.0
    assert proximity["far"] < proximity["near"]
    assert "x35" not in proximity  # дальше _PROXIMITY_NEIGHBOURS


def test_delivery_cap_replaces_extra_genre_hits():
    pool = _pool(["g1", "g2", "g3", "a", "b", "c"])
    features = {i: {"origin": "genre" if i < 3 else "radio"} for i in range(6)}
    for arm in ("control", "session"):
        rng = random.Random(0)
        rng.random = lambda: 0.99
        chosen, _extra = _select(
            pool, features, flow_session.SessionState([], {}.get), arm=arm, rng=rng, limit=4,
            capped=lambda item: features[item["id"]]["origin"] == "genre", capped_max=2,
        )
        assert sum(1 for item in chosen if item["artist"].startswith("g")) == 2
        assert len(chosen) == 4


def test_delivery_cap_is_soft_when_nothing_else():
    pool = _pool(["g1", "g2", "g3", "g4"])
    chosen, _extra = _select(
        pool, {}, arm="control", limit=4, capped=lambda item: True, capped_max=1,
    )
    assert len(chosen) == 4


def test_collab_with_a_familiar_member_is_familiar():
    from app.routers.flow import _artist_affinity

    weights = {"gigi d'agostino": 4.0, "journey": 2.0}
    assert _artist_affinity("Dynoro, Gigi D'Agostino", weights) == 4.0
    assert _artist_affinity("Journey feat. Steve Perry", weights) == 2.0
    assert _artist_affinity("Journey", weights) == 2.0
    assert _artist_affinity("Muse", weights) is None


def test_favorite_catalog_prefers_the_artists_hits():
    """Любимый артист отдаёт в основном хиты, глубокие треки — изредка."""
    from types import SimpleNamespace

    from app.routers.flow import _popular_first_shuffle

    pool = [SimpleNamespace(id=i, play_count=1000 - i) for i in range(40)]
    top = deep = 0
    for context in range(300):
        order = _popular_first_shuffle(pool, f"ctx{context}", "s", lambda t: t.id)
        assert sorted(t.id for t in order) == list(range(40))
        top += sum(1 for t in order[:10] if t.id < 10)
        deep += sum(1 for t in order[:10] if t.id >= 20)
    assert top / 3000 > 0.6
    assert 0 < deep / 3000 < 0.15
    # Детерминирован контекстом.
    first = _popular_first_shuffle(pool, "same", "s", lambda t: t.id)
    assert first == _popular_first_shuffle(pool, "same", "s", lambda t: t.id)


def test_delivery_novel_cap_and_same_class_exploration():
    pool = _pool([f"n{i}" for i in range(5)] + [f"f{i}" for i in range(5)])
    features = {i: {"novel": i < 5} for i in range(10)}
    chosen, _extra = _select(pool, features, arm="control", limit=4, novel_max=1)
    assert sum(1 for item in chosen if features[item["id"]]["novel"]) == 1
    rng = random.Random(0)
    rng.random = lambda: 0.0  # каждое место — разведка
    chosen, extra = _select(
        pool, features, flow_session.SessionState([], {}.get), rng=rng, limit=4, novel_max=1
    )
    assert sum(1 for item in chosen if features[item["id"]]["novel"]) == 1
    assert any(row.get("explore") for row in extra.values())


def test_delivery_liked_cap_holds_when_ranker_prefers_likes():
    # Пул на несколько выдач с квотой лайков на весь пул: ранкер тянет лайки
    # вперёд, а в выдачу их проходит не больше liked_max.
    pool = _pool([f"l{i}" for i in range(4)] + [f"f{i}" for i in range(6)])
    features = {i: ({"origin": "liked"} if i < 4 else {"origin": "favorite"}) for i in range(10)}
    for arm in ("control", "session"):
        rng = random.Random(0)
        rng.random = lambda: 0.0  # каждое место — разведка
        chosen, _extra = _select(
            pool, features, flow_session.SessionState([], {}.get),
            arm=arm, rng=rng, limit=6, liked_max=1,
        )
        assert sum(1 for item in chosen if features[item["id"]]["origin"] == "liked") == 1


def _kinds_pool(kinds):
    pool = _pool([f"{kind}{index}" for index, kind in enumerate(kinds)])
    features = {
        index: {"origin": "liked" if kind == "liked" else "radio", "novel": kind == "novel"}
        for index, kind in enumerate(kinds)
    }
    return pool, features


def test_liked_cap_replacement_keeps_the_novel_cap():
    # Прод, 2026-10-14: лишний лайк менялся на следующий не-лайк — нового
    # артиста, — и при потолке 1 новых в порции выходило 3.
    pool, features = _kinds_pool(
        ["liked", "liked", "liked", "fam", "novel", "fam", "novel", "novel", "fam", "fam"]
    )
    for arm in ("control", "session"):
        rng = random.Random(0)
        rng.random = lambda: 0.99  # без разведки
        chosen, _extra = _select(
            pool, features, flow_session.SessionState([], {}.get), arm=arm, rng=rng,
            limit=6, novel_max=1, liked_max=1,
        )
        ids = [item["id"] for item in chosen]
        assert len(ids) == 6
        assert sum(1 for i in ids if features[i]["novel"]) == 1
        assert sum(1 for i in ids if features[i]["origin"] == "liked") == 1


def test_caps_keep_room_for_items_chosen_first():
    # Замена лишнего лайка не занимает место нового, выбранного выше по порядку.
    pool, features = _kinds_pool(["liked", "liked", "fam", "novel", "fam", "fam", "novel", "fam"])
    chosen, _extra = _select(pool, features, arm="control", limit=6, novel_max=1, liked_max=1)
    ids = [item["id"] for item in chosen]
    assert ids == [0, 7, 2, 3, 4, 5]


def test_exploration_keeps_the_genre_cap():
    pool = _pool([f"g{i}" for i in range(5)] + [f"a{i}" for i in range(5)])
    features = {i: {"origin": "genre" if i < 5 else "radio"} for i in range(10)}
    rng = random.Random(0)
    rng.random = lambda: 0.0  # каждое место — разведка
    chosen, extra = _select(
        pool, features, flow_session.SessionState([], {}.get), rng=rng, limit=4,
        capped=lambda item: features[item["id"]]["origin"] == "genre", capped_max=1,
    )
    assert sum(1 for item in chosen if item["artist"].startswith("g")) == 1
    assert any(row.get("explore") for row in extra.values())


def test_liked_cap_matches_compute_quota():
    from app.routers.flow import _liked_cap

    assert _liked_cap(6, 0.2) == 1
    assert _liked_cap(30, 0.2) == 6
    assert _liked_cap(6, 1.0) == 0


def test_core_artists_get_most_favorite_catalog_slots():
    from collections import Counter

    from app.routers.flow import _external_plan

    weights = {"core": 300.0, "second": 50.0}
    weights.update({f"tail{i}": 1.5 for i in range(200)})
    profile = {
        "playlist_seeds": [], "seeds": [], "fresh_seeds": [], "artists": [],
        "trusted_artist_keys": [], "liked_artists": [], "playlist_artists": [],
        "catalog_artists": ["Core", "Second", "Pref"] + [f"Tail{i}" for i in range(200)],
        "artist_weight": weights, "deep_catalog_artist_keys": ["pref"],
        "seed_tracks": [], "fresh_seed_tracks": [], "title_tags": [], "genres": [],
        "explicit_genres": [],
    }
    counts = Counter()
    for context in range(30):
        plan = _external_plan(
            profile, f"ctx{context}", limit=6, last_picked={},
            recent_artist_counts=Counter(), now_ts=0.0,
        )
        counts.update(plan["favorite_artists"])
        assert len(plan["favorite_artists"]) == 12
    assert counts["Core"] == counts["Second"] == counts["Pref"] == 30


def test_heavy_favorite_picked_more_often_than_light_with_a_big_pool():
    """Пул предрасчёта 30 не должен брать почти всё ядро: тогда вес не решает
    (прод, 2026-10-14: Limp Bizkit, вес 269, показан реже Pixies с весом 0.5)."""
    from collections import Counter

    from app.routers.flow import _external_plan

    deep = [f"fav{i}" for i in range(25)]
    weights = {key: 0.5 for key in deep}
    weights["fav0"] = 269.0
    profile = {
        "playlist_seeds": [], "seeds": [], "fresh_seeds": [], "artists": [],
        "trusted_artist_keys": [], "liked_artists": [], "playlist_artists": [],
        "catalog_artists": [f"Fav{i}" for i in range(25)],
        "artist_weight": weights, "deep_catalog_artist_keys": deep,
        "seed_tracks": [], "fresh_seed_tracks": [], "title_tags": [], "genres": [],
        "explicit_genres": [],
    }
    counts = Counter()
    for context in range(60):
        plan = _external_plan(
            profile, f"ctx{context}", limit=30, favorite_limit=6, last_picked={},
            recent_artist_counts=Counter(), now_ts=0.0,
        )
        # 12 мест, хвоста нет — ядру достаются его 3/4.
        assert len(plan["favorite_artists"]) == 9
        counts.update(plan["favorite_artists"])
    light = sum(counts[f"Fav{i}"] for i in range(1, 25)) / 24
    assert counts["Fav0"] >= 55
    assert light < 30


def test_repeat_penalty_softer_for_heavy_artists():
    from app.routers.flow import _artist_repeat_penalty

    assert _artist_repeat_penalty(0, 300.0) == 0.0
    heavy = _artist_repeat_penalty(3, 269.0)
    light = _artist_repeat_penalty(3, 0.5)
    new = _artist_repeat_penalty(3, None)
    assert heavy < light / 3
    assert light <= new


def test_single_song_unproven_artists_fill_tail_last():
    """Один лайк не открывает каталог артиста, пока хвосту есть кого брать."""
    from collections import Counter

    from app.routers.flow import _external_plan

    weights = {"core": 300.0, "liked once": 3.0}
    weights.update({f"tail{i}": 1.0 for i in range(20)})
    profile = {
        "playlist_seeds": [], "seeds": [], "fresh_seeds": [], "artists": [],
        "trusted_artist_keys": [], "liked_artists": ["Liked Once"], "playlist_artists": [],
        "catalog_artists": ["Core"] + [f"Tail{i}" for i in range(20)],
        "artist_weight": weights, "deep_catalog_artist_keys": ["core"],
        "collection_song_counts": {"core": 40, "liked once": 1, **{f"tail{i}": 2 for i in range(20)}},
        "seed_tracks": [], "fresh_seed_tracks": [], "title_tags": [], "genres": [],
        "explicit_genres": [],
    }
    counts = Counter()
    for context in range(30):
        plan = _external_plan(
            profile, f"ctx{context}", limit=6, last_picked={},
            recent_artist_counts=Counter(), now_ts=0.0,
        )
        counts.update(plan["favorite_artists"])
    assert counts["Liked Once"] == 0

    # Хвост из одних одиночных — тогда берутся и они.
    profile["collection_song_counts"] = {"core": 40}
    plan = _external_plan(
        profile, "ctx", limit=6, last_picked={}, recent_artist_counts=Counter(), now_ts=0.0,
    )
    assert len(plan["favorite_artists"]) == 12


def test_no_more_than_two_tracks_of_an_artist_in_a_row():
    pool = _pool(["a", "a", "a", "b", "a", "c"])
    order = flow_session.limit_artist_runs(pool, lambda item: item["artist"])
    artists = [item["artist"] for item in order]
    assert artists == ["a", "a", "b", "a", "a", "c"], artists
    assert sorted(item["id"] for item in order) == list(range(6))


def test_artist_run_counts_the_previous_portion():
    pool = _pool(["a", "b"])
    order = flow_session.limit_artist_runs(pool, lambda item: item["artist"], previous=["x", "a", "a"])
    assert [item["artist"] for item in order] == ["b", "a"]


def test_artist_run_limit_is_soft_without_other_artists():
    pool = _pool(["a", "a", "a"])
    order = flow_session.limit_artist_runs(pool, lambda item: item["artist"])
    assert [item["id"] for item in order] == [0, 1, 2]


def test_user_model_learns_from_the_last_week_only(monkeypatch):
    """Старый режим волны не перевешивает свежий: личная модель — по неделе.

    Прод, 2026-10-18: на 30 днях модель владельца выучила волну до v18 и на
    свежих исходах проигрывала ручному скору (0.544 против 0.682).
    """
    from datetime import datetime, timedelta, timezone

    now = datetime.now(timezone.utc)
    rng = random.Random(11)

    def rows(count, days_ago, cyr_is_good):
        out = []
        for index in range(count):
            cyr = rng.random() < 0.5
            good = rng.random() < (0.6 if cyr == cyr_is_good else 0.05)
            out.append({
                "good": good, "bad": not good, "strong": False,
                "features": {"components": {"affinity": rng.random()}, **({"script": "cyr"} if cyr else {})},
                "shown_at": now - timedelta(days=days_ago, minutes=index),
            })
        return out

    history = rows(2500, 20, cyr_is_good=True) + rows(1000, 3, cyr_is_good=False)
    monkeypatch.setattr(
        "app.discovery_feedback.delivery_outcomes", lambda _db, _user_id, since: history
    )
    stored = {}
    monkeypatch.setattr(learned_ranker, "_store", lambda key, model: stored.__setitem__(key, model))

    learned_ranker.train_and_store(None, [1], now=now)

    model = stored[learned_ranker._USER_KEY.format(1)]
    assert model is not None and model["n"] == 1000
    score = learned_ranker.scorer(model)
    assert score({"components": {"affinity": 0.5}}) > score(
        {"components": {"affinity": 0.5}, "script": "cyr"}
    )


def test_neighbours_need_a_confident_signal():
    """Одно «дослушал от 55%» соседей не строит; лайк, «очень» или два хороших — да."""
    meta = {"1": {"artist": "seed"}, "2": {"artist": "seed"}, "3": {"artist": "other"}}
    once = flow_session.SessionState(flow_session.parse_session("c1"), meta.get)
    assert once.positive_artists == []
    twice = flow_session.SessionState(flow_session.parse_session("c1,c2"), meta.get)
    assert twice.positive_artists == ["seed"]
    strong = flow_session.SessionState(flow_session.parse_session("c3,f1"), meta.get)
    assert strong.positive_artists == ["seed"]


def test_portion_holds_one_track_per_artist():
    """A _ _ _ A проходит разнос, но в порции из 8 это повтор (прод, 2026-10-19)."""
    pool = _pool(["a", "b", "c", "d", "a", "e", "f", "g", "h", "i"])
    for arm in ("control", "session"):
        chosen, _extra = _select(pool, {}, arm=arm, limit=8)
        artists = [item["artist"] for item in chosen]
        assert len(artists) == 8 and len(set(artists)) == 8, arm
        assert artists[:4] == ["a", "b", "c", "d"]


def test_one_per_artist_is_soft_without_other_artists():
    pool = _pool(["a", "b", "a"])
    chosen, _extra = _select(pool, {}, arm="control", limit=3)
    assert [item["artist"] for item in chosen] == ["a", "b", "a"]


def test_weak_artist_gets_at_most_two_tracks_in_a_portion():
    """Прод, 2026-10-20: пул из каталога скипаемого артиста — 6 Boston из 8
    (affinity 0.18). Ядро вкуса повторяться может: узкий вкус не режем."""
    pool = _pool(["p", "l", "b", "b", "b", "b", "b", "b"])
    for strong, expected in ((0.18, 2), (2.4, 6)):
        features = {
            item["id"]: {"components": {"affinity": strong if item["artist"] == "b" else 2.0}}
            for item in pool
        }
        for arm in ("control", "session"):
            chosen, extra = _select(pool, features, arm=arm, limit=8)
            artists = [item["artist"] for item in chosen]
            assert artists.count("b") == expected, (arm, artists)
            assert {"p", "l"} <= set(artists)
            assert set(extra) == {item["id"] for item in chosen}


def _gate_plan_profile(deep, tail):
    weights = {key: 0.5 for key in deep}
    weights.update({key: 1.5 for key in tail})
    return {
        "playlist_seeds": [], "seeds": [], "fresh_seeds": [], "artists": [],
        "trusted_artist_keys": [], "liked_artists": [], "playlist_artists": [],
        "catalog_artists": [k.title() for k in deep] + [k.title() for k in tail],
        "artist_weight": weights, "deep_catalog_artist_keys": list(deep),
        "collection_song_counts": {**{k: 6 for k in deep}, **{k: 2 for k in tail}},
        "seed_tracks": [], "fresh_seed_tracks": [], "title_tags": [], "genres": [],
        "explicit_genres": [],
    }


def test_with_mainstream_gate_catalog_slots_go_to_deep_artists(monkeypatch):
    """Каталог не-deep артиста гейт режет до топ-3 хитов — качать его, пока
    есть deep, незачем (прод, 2026-10-19: 64 знакомых до фильтра, 0 после)."""
    from collections import Counter

    from app import mainstream
    from app.routers.flow import _external_plan

    monkeypatch.setattr(mainstream, "available", lambda: True)
    kwargs = dict(limit=6, last_picked={}, recent_artist_counts=Counter(), now_ts=0.0)

    few = _gate_plan_profile([f"deep{i}" for i in range(3)], [f"tail{i}" for i in range(200)])
    for context in range(20):
        picked = _external_plan(few, f"ctx{context}", **kwargs)["favorite_artists"]
        assert len(picked) == 12
        assert {f"Deep{i}" for i in range(3)} <= set(picked)

    many = _gate_plan_profile([f"deep{i}" for i in range(25)], [f"tail{i}" for i in range(50)])
    many["artist_weight"]["deep0"] = 269.0
    counts = Counter()
    for context in range(60):
        picked = _external_plan(many, f"ctx{context}", **kwargs)["favorite_artists"]
        assert len(picked) == 12 and all(a.startswith("Deep") for a in picked)
        counts.update(picked)
    # Вес по-прежнему решает: тяжёлый почти всегда, лёгкие — меньше половины раз.
    assert counts["Deep0"] >= 55
    assert sum(counts[f"Deep{i}"] for i in range(1, 25)) / 24 < 30

    # Ни одного deep — хвост берётся, волна не пустеет.
    none = _gate_plan_profile([], [f"tail{i}" for i in range(20)])
    assert len(_external_plan(none, "ctx", **kwargs)["favorite_artists"]) == 12


def _no_explore():
    rng = random.Random(0)
    rng.random = lambda: 0.99
    return rng


def test_session_state_tells_rejected_from_accepted_artists():
    """Только отвергнутый в сессии — отказ; лайк или дослушанный трек его снимает."""
    meta = {"1": {"artist": "a"}, "2": {"artist": "a"}, "3": {"artist": "b"},
            "4": {"artist": "b"}, "5": {"artist": "c"}}
    state = flow_session.SessionState(flow_session.parse_session("s1,n2,s3,c4,f5"), meta.get)
    assert state.rejected_artists() == {"a"}
    assert state.accepted_artists() == {"b", "c"}


def test_artist_rejected_in_session_leaves_both_arms():
    """Скипнутый в сессии артист не идёт в следующие порции ни в control, ни в
    session (прод, 2026-10-20: в следующей порции его скипали в 64% / 51%)."""
    meta = {"9": {"artist": "a"}}
    state = flow_session.SessionState(flow_session.parse_session("s9"), meta.get)
    pool = _pool(["a", "b", "a", "c", "d", "e"])
    for arm in ("control", "session"):
        chosen, _extra = _select(pool, {}, state, arm=arm, rng=_no_explore(), limit=4)
        assert [item["artist"] for item in chosen] == ["b", "c", "d", "e"]


def test_favorite_needs_three_distinct_rejected_songs():
    meta = {str(i): {"artist": "goreshit", "protected_artist": True} for i in range(4)}
    repeated = flow_session.SessionState(flow_session.parse_session("s0,n0,s0,s1"), meta.get)
    assert repeated.rejected_artists() == set()
    three = flow_session.SessionState(flow_session.parse_session("s0,s1,s2"), meta.get)
    assert three.rejected_artists() == {"goreshit"}
    accepted = flow_session.SessionState(flow_session.parse_session("s0,s1,s2,l3"), meta.get)
    assert accepted.rejected_artists() == set()


def test_materialized_alias_does_not_count_as_a_second_rejection():
    meta = {key: {"artist": "a", "protected_artist": True, "track_key": "a|song"} for key in ("1", "ytmusic:abc")}
    state = flow_session.SessionState(flow_session.parse_session("s1,sytmusic:abc"), meta.get)
    assert len(state.artist_negative_items["a"]) == 1


def test_protected_artist_stays_available_with_old_history_metadata():
    state = flow_session.SessionState(flow_session.parse_session("s9"), lambda _: {"artist": "a"})
    pool = _pool(["a", "b", "c", "d"])
    chosen, _ = _select(pool, {0: {"protected_artist": True}}, state, arm="control")
    assert "a" in [item["artist"] for item in chosen]


def test_rescue_restores_familiar_music_after_skipping_favorites():
    meta = {"1": {"artist": "goreshit", "protected_artist": True}}
    state = flow_session.SessionState(flow_session.parse_session("s1"), meta.get)
    pool = _pool(["new1", "new2", "new3", "goreshit", "known1", "known2", "known3", "known4"])
    features = {item["id"]: {"novel": item["id"] < 3, "protected_artist": item["artist"] == "goreshit"} for item in pool}
    chosen, _ = _select(pool, features, state, limit=6, rescue=True, novel_max=4)
    assert sum(features[item["id"]]["novel"] for item in chosen) <= 1
    assert "goreshit" in [item["artist"] for item in chosen]


def test_rescue_does_not_stop_when_only_new_artists_are_available():
    pool = _pool(["new1", "new2", "new3", "new4"])
    chosen, _ = _select(pool, {item["id"]: {"novel": True} for item in pool}, rescue=True)
    assert len(chosen) == 4


def test_rejected_artist_fills_in_when_pool_runs_dry():
    """Своих не набирается и на половину порции — отвергнутые идут добором,
    чтобы порция не пустела (пустой ответ останавливает музыку)."""
    meta = {"9": {"artist": "a"}}
    state = flow_session.SessionState(flow_session.parse_session("s9"), meta.get)
    pool = _pool(["a", "a", "a", "b"])
    chosen, _extra = _select(pool, {}, state, arm="control", limit=4)
    assert chosen[0]["artist"] == "b"
    assert len(chosen) >= 2 and "a" in [item["artist"] for item in chosen]


def test_rescue_puts_proven_tracks_first():
    """Выход из серии: сначала артист, принятый в сессии, потом лайк, хит
    знакомого, знакомый; новые — в самом конце."""
    meta = {"9": {"artist": "kept"}, "8": {"artist": "skipped"}}
    state = flow_session.SessionState(flow_session.parse_session("c9,s8"), meta.get)
    pool = _pool(["new", "known", "loved", "hit", "kept", "skipped", "other"])
    features = {
        0: {"origin": "radio", "novel": True},
        1: {"origin": "favorite", "novel": False},
        2: {"origin": "liked", "novel": False},
        3: {"origin": "radio", "novel": False},
        4: {"origin": "radio", "novel": True},
        5: {"origin": "favorite", "novel": False},
        6: {"origin": "favorite", "novel": False},
    }
    chosen, extra = _select(pool, features, state, limit=5, rescue=True, hits={3})
    assert [item["artist"] for item in chosen] == ["kept", "loved", "hit", "known", "other"]
    assert all(row == {"arm": "rescue", "rescue": "on"} for row in extra.values())


def test_rescue_keeps_the_usual_like_quota():
    """Спасение ставит лайки вперёд, но не больше обычной квоты: из одних
    лайков порция шла бы ими через трек (жалоба владельца, 2026-10-20)."""
    pool = _pool([f"l{i}" for i in range(5)] + ["k1", "k2", "k3"])
    features = {
        index: {"origin": "liked" if index < 5 else "favorite", "novel": False}
        for index in range(8)
    }
    chosen, _extra = _select(pool, features, flow_session.SessionState([], {}.get), limit=4,
                             rescue=True, liked_max=1)
    liked = [item for item in chosen if features[item["id"]]["origin"] == "liked"]
    assert len(chosen) == 4 and len(liked) == 1


def test_rescue_keeps_discovery_after_familiar_tracks_when_caps_replace_items():
    """A replacement must not put exploration before the familiar recovery candidates."""
    pool, features = _kinds_pool(
        ["liked", "liked", "liked", "fam", "fam", "fam", "novel", "fam"]
    )
    chosen, _extra = _select(pool, features, limit=6, rescue=True, liked_max=1)

    assert len(chosen) == 6
    assert sum(features[item["id"]]["origin"] == "liked" for item in chosen) == 1
    assert sum(features[item["id"]]["novel"] for item in chosen) == 1
    assert features[chosen[-1]["id"]]["novel"]


def test_rescue_short_pool_keeps_collection_tracks_before_novel_fallback():
    """Prod 2026-11-03: Take That followed the first like ahead of four more likes."""
    pool, features = _kinds_pool(["liked"] * 7 + ["novel"])
    chosen, _extra = _select(pool, features, limit=6, rescue=True, liked_max=1)

    assert len(chosen) == 6
    # The like cap is necessarily soft: this pool has no familiar alternatives.
    assert sum(features[item["id"]]["origin"] == "liked" for item in chosen) == 5
    assert all(features[item["id"]]["origin"] == "liked" for item in chosen[:-1])
    assert features[chosen[-1]["id"]]["novel"]


def test_rescue_preserves_artist_diversity_between_equally_proven_tracks():
    """Restoring rescue priority must keep cap replacements between equal-tier likes."""
    pool = _pool(["a", "a", "a", "b", "c", "d", "e"])
    features = {
        item["id"]: {"origin": "liked", "novel": False, "components": {"affinity": 2.4}}
        for item in pool
    }
    chosen, _extra = _select(pool, features, limit=6, rescue=True, liked_max=1)

    # Diversity replaces the second A with E. All candidates have equal
    # evidence, so restoring priority must leave E between the two retained As.
    assert [item["artist"] for item in chosen] == ["a", "e", "a", "b", "c", "d"]


def test_rescue_caps_novel_with_familiar_liked_fallback_and_records_overflow_reason():
    """When only liked familiar tracks remain beyond liked_max, rescue prefers them
    over excess novel tracks; when no familiar tracks exist, it logs the reason."""
    pool, features = _kinds_pool(["liked", "liked", "liked", "novel", "novel", "novel"])
    chosen, extra = _select(pool, features, limit=4, rescue=True, liked_max=1, novel_max=1)
    assert sum(features[item["id"]]["novel"] for item in chosen) == 1
    assert all("rescue_novel_overflow_reason" not in row for row in extra.values())

    novel_only, novel_features = _kinds_pool(["novel", "novel", "novel", "novel"])
    chosen_n, extra_n = _select(novel_only, novel_features, limit=4, rescue=True, novel_max=1)
    assert len(chosen_n) == 4
    assert all(row.get("rescue_novel_overflow_reason") == "empty_familiar_pool" for row in extra_n.values())


def test_rescue_prioritizes_previously_completed_tracks():
    pool = _pool(["novel_a", "done_a", "fam_a"])
    features = {
        0: {"novel": True},
        1: {"novel": False, "previously_completed": True},
        2: {"novel": False},
    }
    ordered = flow_session.rescue_order(
        pool,
        identity_of=lambda item: item["id"],
        artist_of=lambda item: item["artist"],
        features=features,
        accepted=set(),
        hits=set(),
    )
    assert [item["id"] for item in ordered] == [1, 2, 0]


def test_session_mood_vibe_and_audio_repulsion():
    meta = {
        "1": flow_session.history_meta(
            "1", "band1",
            {"style_v1": [["metal", "nu-metal"], "metal", "artist", 0.9]},
            item_key="ytmusic:m1", yt_id="m1", acoustic=[0.8, 0.9, 0.7],
        ),
        "2": flow_session.history_meta(
            "2", "band2",
            {"style_v1": [["metal", "nu-metal"], "metal", "artist", 0.9]},
            item_key="ytmusic:m2", yt_id="m2", acoustic=[0.8, 0.85, 0.7],
        ),
        "3": flow_session.history_meta(
            "3", "pop1",
            {"style_v1": [["pop", "dance-pop"], "pop", "artist", 0.9]},
            item_key="ytmusic:p1", yt_id="p1", acoustic=[0.2, 0.3, 0.2],
        ),
        "4": flow_session.history_meta(
            "4", "pop2",
            {"style_v1": [["pop", "dance-pop"], "pop", "artist", 0.9]},
            item_key="ytmusic:p2", yt_id="p2", acoustic=[0.2, 0.3, 0.2],
        ),
    }
    state = flow_session.SessionState(flow_session.parse_session("l1,f2,s3,n4"), meta.get)
    assert "metal" in state.active_mood_families()
    assert "pop" in state.avoid_mood_families()
    assert state.positive_item_keys == ["ytmusic:m2", "ytmusic:m1"]
    assert state.negative_item_keys == ["ytmusic:p2", "ytmusic:p1"]
    assert state.positive_yt_ids == ["m2", "m1"]
    assert state.recent_skip_streak == 2

    metal_terms = state.terms(
        "band3",
        {"style_v1": [["metal", "nu-metal"], "metal", "artist", 0.9], "item_key": "ytmusic:m3", "acoustic_vec": [0.8, 0.9, 0.7]},
        set(),
        audio_sim=(0.8, 0.0),
    )
    pop_terms = state.terms(
        "pop3",
        {"style_v1": [["pop", "dance-pop"], "pop", "artist", 0.9], "item_key": "ytmusic:p3", "acoustic_vec": [0.2, 0.3, 0.2]},
        set(),
        audio_sim=(0.0, 0.9),
    )
    assert metal_terms.get("vibe_pos", 0.0) > 0.0
    assert pop_terms.get("vibe_neg", 0.0) < -1.5
    assert sum(metal_terms.values()) > sum(pop_terms.values())
