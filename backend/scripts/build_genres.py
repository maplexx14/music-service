"""Build versioned genre estimates. Requires only artist metadata, never user actions.
Sources: Kaggle jfreyberg/spotify-artist-feature-collaboration-network (CC BY 4.0)
and yamaerenay/spotify-dataset-19212020-600k-tracks (CDLA Sharing 1.0).
"""
import ast
import csv
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.rec_features import canonical_item_key
from app.genre_policy import artist_name

RULES = {
    'phonk':'phonk|фонк', 'metal':'metal|metalcore|deathcore|метал|металкор',
    'hip-hop':'rap|hip hop|hiphop|hip-hop|trap|drill|cloud rap|рэп|хип-хоп|grime|трэп',
    'punk':'punk|hardcore punk|панк','rock':'rock|rockabilly|grunge|emo|shoegaze|рок|britpop|indie',
    'electronic':'edm|electronic|electronica|electro|techno|trance|house|hardstyle|dubstep|dnb|drum and bass|synthwave|dance|eurodance|breakbeat|garage|rave|hardbass|hardcore|техно|хаус|электроника',
    'r&b':'r&b|rnb|soul|neo soul','funk':'funk|disco','jazz':'jazz|bebop|swing|джаз',
    'blues':'blues|блюз','reggae':'reggae|ska|dancehall|dub','country':'country|bluegrass',
    'classical':'classical|orchestra|opera|baroque|piano|symphony|классика',
    'folk':'folk|acoustic|singer-songwriter|фолк|шансон','ambient':'ambient|lofi|lo-fi|chillout',
    'latin':'latin|reggaeton|salsa|bachata|bossa nova','pop':'pop|kpop|jpop|поп|эстрада|schlager|synthpop',
    'soundtrack':'soundtrack|ost|score|anime|саундтрек',
}
PAT = {k:re.compile(r'(?<!\w)(?:'+v+r')(?!\w)',re.I) for k,v in RULES.items()}
SEEDS = {
    'hip-hop':'ноггано|yeat|hugo loud|кровосток|spider gang|newlightchild|madk1d|white gallows|alblak 52|heronwater|kai angel|каспийский груз|слава кпсс|icegergert|entype|pepel nahudi|кишлак|pharaoh|pyrokinesis|anacondaz|atl|oxxxymiron|morgenshtern|серега пират|boulevard depo|макс корж|noize mc|pussykiller|gone.fludd|eminem|face|whole lotta swag|криспи|kizaru|баста|гуф|скриптонит|каста|многоточие|25/17|big baby tape|friendly thug 52 ngg|макулатура|мияги|егор крид|lil peep|juice wrld|платина',
    'rock':'yorushika|декабрь|валентин стрыкало|любэ|аффинаж|наутилус помпилиус|дайте танк (!)|pink floyd|three days grace|queen|radiohead|ac/dc|кино|земфира|сплин|би-2|звери|мумий тролль|три дня дождя|нервы|пошлая молли|молчат дома|oasis|coldplay|nirvana',
    'metal':'ария|manapart|linkin park|limp bizkit|system of a down|sabaton|metallica|slipknot|rammstein|korn|bring me the horizon',
    'punk':'тараканы!|егор летов|green day|король и шут|гражданская оборона|свидетельство о смерти|cupsize|сектор газа|порнофильмы|blink-182',
    'pop':'монеточка|мэйби бэйби|тима белорусских|алла пугачёва|bts|максим|макsим|serebro|owl city|lady gaga|taylor swift|дора|руки вверх!|моя мишель|винтаж|нюша|лобода|polina gagarina|полина гагарина|валерий меладзе|анна асти|anna asti|britney spears|sandra|modern talking',
    'phonk':'dvrst', 'soundtrack':'c418|geek music|смешарики', 'chanson':'бутырка|михаил круг|бумер',
    'electronic':'goreshit|hkmori|usedcvnt|noisecream|david guetta|avicii|alan walker|tiësto|deadmau5|daft punk|dj smash|zedd|calvin harris|martin garrix|skrillex',
}


def family(tag):
    return next((g for g,p in PAT.items() if p.search(tag)), None)


def artist_tags(folder):
    tags = {}
    for file in ('yamaerenay.csv','jfreyberg.csv'):
        with (folder/file).open(encoding='utf-8-sig',newline='') as stream:
            for r in csv.DictReader(stream):
                if not r['genres'] or r['genres']=='[]':
                    continue
                a = artist_name(r['name'])
                if not a:
                    continue
                popularity = float(r.get('popularity') or 0)
                if a in tags and tags[a][0] > popularity:
                    continue
                try:
                    raw = ast.literal_eval(r['genres'])
                except (ValueError,SyntaxError):
                    continue
                choices = [(family(t),t) for t in raw if isinstance(t,str)]
                counts = Counter(g for g,t in choices if g)
                if counts:
                    order = [g for g,n in counts.most_common(3)]
                    tags[a] = (popularity,order,next(t for g,t in choices if g==order[0]))
    result = {a:[gs,t,'artist',0.68] for a,(_,gs,t) in tags.items()}
    for genre,names in SEEDS.items():
        for name in names.split('|'):
            a = artist_name(name)
            old = result.get(a)
            other = [g for g in old[0] if g!=genre] if old else []
            result[a] = [[genre]+other[:2],old[1] if old and old[0][0]==genre else genre,'curated_artist',0.75]
    return result


def estimate(rows,artists,vectors,save=None):
    labels = {}
    for i,r in enumerate(rows):
        explicit = family(r.get('genre') or '')
        title_tag = family(r['title'])
        a = artists.get(artist_name(r['artist']))
        if explicit:
            labels[i] = [[explicit],r['genre'],'catalog',0.95]
        elif a:
            labels[i] = a
        elif title_tag:
            labels[i] = [[title_tag],title_tag,'title',0.45]
    # Cosine neighbours transfer broad families, never individual listener feedback.
    ix = [i for i in vectors if i in labels and labels[i][3]>=0.65]
    missing = [i for i in vectors if i not in labels]
    if len(ix)>10:
        bank = np.stack([vectors[i] for i in ix])
        for start in range(0,len(missing),256):
            part = missing[start:start+256]
            sims = np.stack([vectors[i] for i in part]) @ bank.T
            for i,sim in zip(part,sims):
                votes = Counter()
                for j in np.argpartition(-sim,8)[:8]:
                    votes[labels[ix[j]][0][0]] += max(0,float(sim[j]))**2
                g,weight = votes.most_common(1)[0]
                share = weight/max(sum(votes.values()),1e-8)
                if share >= .42 and sim.max()>=.24:
                    labels[i]=[[g],g,'audio_knn',round(min(.64,share*float(sim.max())),3)]
    # Low-confidence text estimates are for inspection only. Never ban or reward them.
    feat = {}
    data,indices,ptr = [],[],[0]
    for r in rows:
        words = re.findall(r'\w+', (r['artist']+' '+r['title']+' '+(r.get('album') or '')).lower())
        tokens = {w for w in words if len(w)>2}
        tokens.update('~'+w[j:j+3] for w in words for j in range(len(w)-2))
        for t in sorted(tokens):
            indices.append(feat.setdefault(t,len(feat)))
            data.append(1.)
        ptr.append(len(data))
    from scipy.sparse import csr_matrix
    x=csr_matrix((data,indices,ptr),shape=(len(rows),len(feat)),dtype=np.float32)
    train = [i for i in labels if labels[i][3]>=.65]
    names=sorted({labels[i][0][0] for i in train})
    target = np.eye(len(names),dtype=np.float32)[[names.index(labels[i][0][0]) for i in train]]
    # TF-IDF cosine centroids. Remove the shared component to limit language bias.
    idf = np.log((len(train)+1)/(1+np.asarray(x[train].sum(0)).ravel()))
    x = x.multiply(idf).tocsr()
    x = x.multiply(1/np.maximum(np.sqrt(x.power(2).sum(1)),1e-6)).tocsr()
    means = (x[train].T @ target) / target.sum(0)
    means -= means.mean(axis=1,keepdims=True)
    normalized = means/np.maximum(np.linalg.norm(means,axis=0),1e-6)
    if save:
        save(names, feat, idf[:,None]*normalized)
    scores = x @ normalized
    for i in range(len(rows)):
        if i not in labels:
            g=names[int(scores[i].argmax())]
            labels[i]=[[g],g,'text_estimate',0.1]
    return labels


def build(folder):
    with (folder/'catalog.csv').open(encoding='utf8',newline='') as stream:
        rows=list(csv.DictReader(stream))
    artists=artist_tags(folder)
    with np.load(ROOT/'models/audio_embeddings_128d.npz',allow_pickle=True) as mat:
        bank=dict(zip(mat['item_keys'],mat['audio_embs']))
    keys=[canonical_item_key(track_id=r['id'],source=r['source'],external_id=r['external_id']) for r in rows]
    labels=estimate(rows,artists,{i:bank[k] for i,k in enumerate(keys) if k in bank})
    print('sources',Counter(v[2] for v in labels.values()),'text',Counter(v[0][0] for v in labels.values() if v[2]=='text_estimate'))
    (folder/'labels.json').write_text(json.dumps({r['id']:labels[i] for i,r in enumerate(rows)},ensure_ascii=False),encoding='utf8')
    index={'version':1,'tracks':{k:labels[i] for i,k in enumerate(keys)},'artists':artists}
    (folder/'genre_index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    print(len(artists), 'artist priors')


if __name__=='__main__':
    build(Path(sys.argv[1]))
