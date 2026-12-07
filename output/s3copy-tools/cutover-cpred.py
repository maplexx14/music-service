from pathlib import Path
import datetime
import json
import os
import shutil
import subprocess
import sys
import time

root = Path('/root/music-service')
job = root / 'logs/s3-cpred-20261203'
compose = ['docker','compose','--env-file',str(root/'.env'),'-f',str(root/'docker-compose.prod.yml')]
def run(args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)
def status(state, **kwargs):
    (job/'cutover-status.json').write_text(json.dumps({'state':state,'updated':datetime.datetime.now(datetime.timezone.utc).isoformat(),**kwargs}))
def settings(path):
    values = {}
    for line in path.read_text().splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            key, value = line.split('=',1)
            values[key.strip()] = value.strip().strip('\"\'')
    return values
def restore():
    backup = job/'application-env-before'
    if backup.exists():
        shutil.copy2(backup, root/'.env')
    run(['docker','tag','music-service/backend:before-cpred-20261203','music-service/backend:prod'])
    run(compose+['up','-d','--no-deps','backend','flow-warmer','nginx'])
    run(compose+['exec','-T','nginx','nginx','-s','reload'])
    status('rolled-back')

action = sys.argv[1]
if action == 'preflight':
    assert (job/'prepared.json').exists()
    before = settings(root/'.env')
    destination = settings(job/'destination.env')
    assert before['S3_BUCKET'] == 'bol'
    assert destination['S3_BUCKET'] == 'cpred'
    assert destination['S3_KEY_PREFIX'] == 'library/v2'
    assert destination['S3_SSE_C_KEY'] == before['S3_SSE_C_KEY'], 'SSE-C key differs from production'
    run(compose+['config','--quiet'])
    print('Cutover preflight passed: source/destination config, SSE-C key, prepared image and compose.')
elif action == 'restore':
    restore()
elif action == 'freeze':
    assert (job/'prepared.json').exists()
    before = settings(root/'.env')
    destination = settings(job/'destination.env')
    assert before['S3_BUCKET'] == 'bol'
    assert destination['S3_BUCKET'] == 'cpred'
    assert destination['S3_KEY_PREFIX'] == 'library/v2'
    assert destination['S3_SSE_C_KEY'] == before['S3_SSE_C_KEY'], 'SSE-C key differs from production'
    backup = job/'application-env-before'
    if not backup.exists():
        shutil.copy2(root/'.env',backup)
        backup.chmod(0o600)
    try:
        run(compose+['stop','-t','60','nginx','flow-warmer','backend'])
        status('writes-stopped')
    except Exception:
        restore()
        raise
elif action == 'apply':
    assert json.loads((job/'cutover-status.json').read_text())['state'] == 'writes-stopped'
    try:
        values = settings(job/'destination.env')
        active = root/'.env'
        lines = active.read_text().splitlines()
        keys = ('S3_ENDPOINT','S3_REGION','S3_BUCKET','S3_KEY_PREFIX','S3_ACCESS_KEY','S3_SECRET_KEY','S3_SSE_C_KEY')
        lines = [line for line in lines if line.split('=',1)[0].strip() not in keys]
        lines.extend(key+'='+values[key] for key in keys)
        temporary = job/'application-env-new'
        temporary.write_text('\n'.join(lines)+'\n')
        temporary.chmod(0o600)
        os.replace(temporary,active)
        run(compose+['config','--quiet'])
        run(compose+['up','-d','--no-deps','backend'])
        container = subprocess.check_output(compose+['ps','-q','backend'],text=True).strip()
        for _ in range(60):
            health = subprocess.check_output(['docker','inspect','--format','{{.State.Health.Status}}',container],text=True).strip()
            if health == 'healthy':
                break
            if health == 'unhealthy':
                raise RuntimeError('Backend unhealthy')
            time.sleep(5)
        else:
            raise RuntimeError('Backend healthcheck timed out')
        run(['docker','cp',str(job/'check-cpred-service.py'),container+':/tmp/check-cpred-service.py'])
        result = subprocess.check_output(['docker','exec',container,'python','/tmp/check-cpred-service.py'],text=True)
        (job/'service-checks.json').write_text(result)
        run(compose+['up','-d','--no-deps','flow-warmer','nginx'])
        run(compose+['exec','-T','nginx','nginx','-s','reload'])
        status('complete',bucket='cpred',prefix='library/v2',checks=json.loads(result))
        print('Service switched to cpred/library/v2; health, stream, seeking, cover and upload checks passed.')
    except Exception as exc:
        restore()
        status('rolled-back',error=str(exc))
        raise
else:
    raise ValueError(action)
