from pathlib import Path
import json
import subprocess

for proc in Path('/proc').iterdir():
    if not proc.name.isdigit():
        continue
    try:
        args = proc.joinpath('cmdline').read_bytes().decode().rstrip('\0').split('\0')
        if not args or Path(args[0]).name != 'mc':
            continue
        result = {'pid':int(proc.name),'executable':args[0]}
        if len(args) > 2:
            result['lastArguments'] = args[-2:]
        result['cwd'] = str(proc.joinpath('cwd').resolve())
        for fd in ('1','2'):
            result['fd'+fd] = str(proc.joinpath('fd',fd).resolve())
        print(json.dumps(result))
    except (FileNotFoundError,PermissionError):
        pass
for path in Path('/root/music-service/logs').iterdir():
    if 's3' in path.name.lower():
        print(path.name)
