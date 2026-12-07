import hashlib
import io
import json
import tempfile
import uuid
import wave

import httpx
from sqlalchemy import text
from app import storage
from app.database import SessionLocal

assert storage.S3_BUCKET == 'cpred'
assert storage.S3_KEY_PREFIX == 'library/v2'
checks = {}
with httpx.Client(base_url='http://127.0.0.1:8000', timeout=60) as http:
    assert http.get('/api/health').status_code == 200
    checks['health'] = True
    with SessionLocal() as db:
        tracks = db.execute(text("SELECT id, file_path FROM tracks WHERE file_path LIKE 'minio://music/%' AND file_size > 1000000 AND (source IS NULL OR source NOT IN ('ytmusic')) ORDER BY created_at LIMIT 100")).all()
    assert tracks, 'No archived tracks available for verification'
    for track_id, path in tracks:
        try:
            storage.stat_music_object(path)
        except storage.ObjectMissing:
            continue
        bucket, key = storage.parse_object_path(path)
        storage._disk_cache_drop(bucket, key)
        for offset in (0, 500000):
            expected = b''.join(storage.iter_music_object(path, offset=offset, length=4096))
            response = http.get(f'/api/tracks/{track_id}/stream', headers={'Range': f'bytes={offset}-{offset+4095}'})
            assert response.status_code == 206, (track_id, response.status_code)
            assert response.content == expected, 'Stream content differs from destination S3'
            assert response.headers['content-range'].startswith(f'bytes {offset}-{offset+4095}/')
        checks['archivedTrackAndSeeking'] = str(track_id)
        break
    assert checks.get('archivedTrackAndSeeking'), 'No existing archived track passed verification'
    cover = 'external/soundcloud/1022689009.jpg'
    chunks, _, _, _ = storage.open_cover_object(cover)
    expected = b''.join(chunks)
    response = http.get('/api/tracks/cover/' + cover)
    assert response.status_code == 200 and response.content == expected
    checks['coverSha256'] = hashlib.sha256(expected).hexdigest()
    payload = io.BytesIO()
    with wave.open(payload, 'wb') as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(8000)
        wav.writeframes(b'\0\0' * 800)
    key = 'migration-check/' + str(uuid.uuid4()) + '.wav'
    with tempfile.NamedTemporaryFile(suffix='.wav') as temp:
        temp.write(payload.getvalue())
        temp.flush()
        try:
            storage.upload_object('music', key, temp.name, 'audio/wav')
            assert storage.stat_object_size('music', key) == len(payload.getvalue())
            assert b''.join(storage.iter_music_object('minio://music/' + key)) == payload.getvalue()
            checks['uploadReadDelete'] = True
        finally:
            storage.remove_object('music', key)
print(json.dumps(checks))
