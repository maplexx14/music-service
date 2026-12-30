import asyncio
import time

from app import genre_policy as gp


def tag(g):
    return [[g, 'secondary'], g, 'artist', .8]


def row(g):
    return {'style_v1': tag(g)} if g else {}


def test_feedback_identity_and_undo():
    a = gp.candidate_key(dict(source='ytmusic', external_id='x'))
    b = gp.candidate_key(dict(id='local_uuid', source='ytmusic', external_id='x'))
    assert a == b
    p = gp.Profile({'tracks': {k: tag('pop') for k in (a, 'y', 'z')}})
    p.update(a, 'A', 'dislike')
    p.update(b, 'A', 'dislike')
    for _ in range(300):
        p.update('z', 'B', 'skip')
    assert p.dislike['pop'] == 1
    p.update('y', 'A', 'dislike')
    assert p.features('z', 'B')[-1] == 0
    p.update('y', 'B', 'dislike')
    score = p.features('z', 'C')[-1]
    p.update('z', 'C', 'like')
    assert 0 < p.features('z', 'C')[-1] < score
    p.update(a, 'A', 'undislike')
    assert p.features('z', 'C')[-1] == 0


def test_spacing_and_unknown():
    rows = [row('pop'), {}, row('pop'), row('pop'), row('rock')]
    ranked = gp.rerank(range(5), rows.__getitem__)
    assert ranked == [0, 1, 2, 4, 3]
    assert gp.rerank([2, 4], rows.__getitem__, ['pop']*2) == [4, 2]
    assert gp.rerank([2, 4], rows.__getitem__, ['pop']*2, diverse=False) == [2, 4]
    assert gp.rerank([2, 4], rows.__getitem__, ['pop']*2, kind=str) == [2, 4]
    assert gp.rerank([1, 1], rows.__getitem__) == [1, 1]
    assert gp.family({'style_v1': [['pop'], 'pop', 'estimate', .1]}) is None


def test_reserve_and_stable_arm(monkeypatch):
    monkeypatch.setenv('BOLT_GENRE_MODE', 'experiment')
    assert gp.arm('user') == gp.arm('user')
    items = [dict(id=str(i)) for i in range(5)]
    p = gp.Profile({'tracks': {f'local:{i}': tag('rock' if i == 4 else 'pop') for i in range(5)}})
    p.diverse = True
    p.interests['rock'] = 3
    assert gp.reserve(items, 3, p, str) == [items[0], items[1], items[4]]


def test_explicit_during_precompute(monkeypatch):
    from app.routers import flow
    now = time.time()
    ready = dict(context=flow._ranking_context('u', {}), algorithm_version=flow.ALGORITHM_VERSION,
                 created=now, profile_started=now-10)

    async def cache(key):
        return {flow._ready_key('u'): ready, 'flow:explicit:u': now-5}.get(key)
    monkeypatch.setattr(flow, 'get_cache_async', cache)
    monkeypatch.setattr(flow, 'delete_cache', lambda key: None)
    assert asyncio.run(flow._take_ready_portion(None, 'u', {}, 6, '')) == (None, 'explicit')


def test_real_session_shadow_and_active(monkeypatch):
    from app.routers import flow
    monkeypatch.setattr(flow.flow_session, 'EXPLORE_RATE', 0)
    pool = [dict(id=str(n), artist=f'Band{n}', title=f'Song{n}', source='ytmusic',
                 external_id=str(n)) for n in range(8)]
    features = {
        flow._flow_item_identity(item): dict(
            style_inputs=[1, 0, 0, 0, 0], style_diverse=True,
            style_v1=tag('pop' if n < 5 else 'rock'), origin='radio',
            rec_v2_mode='active', der_v2={})
        for n, item in enumerate(pool)
    }

    def select(mode):
        monkeypatch.setenv('BOLT_GENRE_MODE', mode)
        return asyncio.run(flow._session_select(
            pool, features, limit=6, user_id='u', history={}, session='', arm='session'))

    shadow, proposed = select('shadow')
    assert shadow == pool[:6]
    assert proposed['ytmusic:5']['style_after'] == 2
    active, logged = select('active')
    assert active[2] == pool[5]
    assert logged['ytmusic:5']['style_pool'] == {'pop': 5, 'rock': 3}
    assert len(active) == 6


def test_genre_rollout_is_exact_and_changes_only_target_cache(monkeypatch):
    from app.routers import flow
    monkeypatch.delenv("BOLT_GENRE_ACTIVE_ID", raising=False)
    initial = [flow._ranking_context(u, {}) for u in ("target", "other")]
    assert not flow._genre_enabled("target")
    monkeypatch.setenv("BOLT_GENRE_ACTIVE_ID", "target")
    assert flow._genre_enabled("target")
    assert not flow._genre_enabled("other")
    assert not flow._genre_enabled("target2")
    assert flow._ranking_context("target", {}) != initial[0]
    assert flow._ranking_context("other", {}) == initial[1]


def test_rerank_respects_active_mood_and_avoid_families():
    rows = [row("rock"), row("rock"), row("pop"), row("electronic")]
    # Without active mood, rock streak is broken by pop.
    assert gp.rerank(range(4), rows.__getitem__, ["rock", "rock"]) == [2, 0, 1, 3]
    # With active mood on rock, streak is preserved.
    assert gp.rerank(range(4), rows.__getitem__, ["rock", "rock"], active_moods=("rock",)) == [0, 1, 2, 3]
    # With avoid_families on rock, pop/electronic move ahead of rock.
    avoided = gp.rerank(range(4), rows.__getitem__, (), avoid_families=("rock",))
    assert avoided[:2] == [2, 3]
