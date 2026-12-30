"""Compile genre metadata and text centroids into an immutable SQLite snapshot."""
import csv
import json
from pathlib import Path
import sqlite3
import sys
import numpy as np
from scripts.build_genres import estimate


def compile_index(folder, out):
    index = json.loads((folder/'index_latest.json').read_text('utf8'))
    with (folder/'catalog_latest.csv').open(encoding='utf8', newline='') as f:
        rows = list(csv.DictReader(f))
    with sqlite3.connect(out) as db:
        db.execute("CREATE TABLE labels (kind TEXT, key TEXT, data TEXT, PRIMARY KEY(kind,key)) WITHOUT ROWID")
        for kind in ('artists','tracks'):
            db.executemany("INSERT INTO labels VALUES(?,?,?)",
                           ((kind, key, json.dumps(v,ensure_ascii=False)) for key,v in index[kind].items()))
        def save(names, vocab, weights):
            db.execute("CREATE TABLE terms (key TEXT PRIMARY KEY, weights BLOB) WITHOUT ROWID")
            db.execute("INSERT INTO labels VALUES('meta','names',?)", (json.dumps(names),))
            db.executemany("INSERT INTO terms VALUES(?,?)", (
                (t, weights[i].astype('<f4').tobytes()) for t,i in vocab.items()
                if np.any(weights[i])))
        estimate(rows,index['artists'],{},save=save)
        db.execute("PRAGMA user_version=1")


if __name__ == '__main__':
    compile_index(Path(sys.argv[1]), Path(sys.argv[2]))
