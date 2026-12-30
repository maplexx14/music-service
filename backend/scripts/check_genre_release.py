"""Smoke-test bundled models without network, user history or writes."""
from unittest.mock import patch
from app import genre_policy as gp
from app.der_v2 import init_der_v2


def check():
    index = gp.load_index()
    assert index.estimate('Queen','Test','','')[0][0] == 'rock'
    assert index.estimate('unknown 3464','sample','', 'metal')[0][0] == 'metal'
    assert index.estimate('missing 2366','unreleased track','', '')[3] < .65
    svc = init_der_v2(force=True)
    assert svc and not svc.with_genres and svc.shadow and svc.shadow.with_genres
    assert gp.arm("test") == "active"
    artists = ('Queen','Metallica','Eminem','Adele')
    batch = []
    for i, artist in enumerate(artists):
        f = {'origin':'radio'}
        gp.Profile(index).annotate(f, f'local:{i}', artist)
        batch.append(dict(artist=artist,title='Sample',source='local',track_id=str(i),features=f))
    with patch('app.rec_stats.fetch_batch_features_state', return_value=({},0,0,[])):
        def predict():
            return svc.score_candidates_batch(user_id='test', candidates=batch, flow_scores=[4,3,2,1])
        a = predict()
        assert a.shadow and sorted(x['position'] for x in a.shadow) == [0,1,2,3]
        svc.shadow = None
        b = predict()
        assert a.scores == b.scores and a.hazard_probs == b.hazard_probs and b.shadow is None
        print("PASS",svc.version,a.shadow[0]['version'],len(a.shadow),"unchanged active scores")


if __name__ == '__main__':
    check()
