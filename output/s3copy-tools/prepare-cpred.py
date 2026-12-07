from pathlib import Path
import json
import shutil
import subprocess

root = Path('/root/music-service')
job = root / 'logs/s3-cpred-20261203'
job.mkdir(mode=0o700, parents=True, exist_ok=True)
storage = root / 'backend/app/storage.py'
compose = root / 'docker-compose.prod.yml'
for path in (storage, compose):
    backup = job / (path.name + '.before')
    if not backup.exists():
        shutil.copy2(path, backup)
content = storage.read_text()
if 'S3_KEY_PREFIX = ' not in content:
    anchor = 'S3_BUCKET = os.getenv("S3_BUCKET", "").strip() if S3_ENDPOINT else ""\n'
    assert content.count(anchor) == 1
    content = content.replace(anchor, anchor + 'S3_KEY_PREFIX = os.getenv("S3_KEY_PREFIX", "").strip().strip("/")\n')
    anchor = '        return S3_BUCKET, f"{bucket}/{key}"'
    assert content.count(anchor) == 1
    content = content.replace(anchor, '        prefix = f"{S3_KEY_PREFIX}/" if S3_KEY_PREFIX else ""\n        return S3_BUCKET, f"{prefix}{bucket}/{key}"')
    storage.write_text(content)
compile(content, str(storage), 'exec')
content = compose.read_text()
if '      S3_KEY_PREFIX:' not in content:
    anchor = '      S3_BUCKET: ${S3_BUCKET:-}\n'
    assert content.count(anchor) == 1
    content = content.replace(anchor, anchor + '      S3_KEY_PREFIX: ${S3_KEY_PREFIX:-}\n')
    compose.write_text(content)
subprocess.run(['docker','compose','--env-file',str(root/'.env'),'-f',str(compose),'config','--quiet'], check=True)
tag = 'music-service/backend:before-cpred-20261203'
if subprocess.run(['docker','image','inspect',tag],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode:
    subprocess.run(['docker','tag','music-service/backend:prod',tag],check=True)
dockerfile = job / 'Dockerfile'
dockerfile.write_text(f'FROM {tag}\nCOPY backend/app/storage.py /app/app/storage.py\n')
subprocess.run(['docker','build','-f',str(dockerfile),'-t','music-service/backend:prod',str(root)],check=True)
check = '''from app import storage
storage.S3_BUCKET='cpred'
storage.S3_KEY_PREFIX='library/v2'
assert storage.locate('music','external/x.m4a') == ('cpred','library/v2/music/external/x.m4a')
assert storage.locate('covers','x.jpg') == ('cpred','library/v2/covers/x.jpg')
storage.S3_BUCKET=''
assert storage.locate('music','x') == ('music','x')
print('Prefix routing checks passed')
'''
subprocess.run(['docker','run','--rm','--entrypoint','python','music-service/backend:prod','-c',check],check=True)
(job/'prepared.json').write_text(json.dumps({'state':'prepared','rollbackImage':tag,'activeConfigurationChanged':False}))
print('Prepared cpred image and compose; running containers and active env are unchanged.')
