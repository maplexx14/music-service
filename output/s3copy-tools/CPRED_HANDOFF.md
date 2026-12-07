# Active transfer: bol -> cpred/library/v2

Started 2026-12-03 at 12:52 Moscow time.

- Endpoint: https://s3.buckets.ru/ (ru-1).
- Source settings: `.env.s3-target.local` (bol).
- Destination settings: `.env.s3-cpred.local` (ignored by git).
- Destination uses the source SSE-C key. Keep that key for reads and writes.
- Existing destination contained 1,997 objects, 3,175,437,794 bytes.
- Existing cover decrypted correctly and matched the local SHA-256.
- Local snapshot: `D:\s3copy`, 35,697 files, 127,119,490,941 bytes.
- Files left under `staging` have UUID temporary names and are not uploaded.
- Worker: `cpred.ps1 -Mode Upload`, launched as a hidden PowerShell process.

Monitor `cpred-status.json`, `cpred-upload.jsonl`, `cpred-upload.err.log`,
`cpred-worker.err.log`, and PID in `cpred-worker.pid`.
The upload runs independently of the chat.

Update 2026-12-03 19:00 Moscow: found the previous chat's remote direct mc mirror
in logs/s3-migration-cpred-20261203 (PID 1981010). It was running concurrently
and produced keys with an extra slash. Stopped that mc and the initial local
worker/coordinator. Independent inventory: 36,429 source objects, 129,197,829,204
bytes; 8,038 missing canonical keys, zero size mismatches, 11,884 extra slash keys.
Started repair-cpred.mjs: exact-key copies with 8 workers, reuses local files
only for unchanged source objects with matching sizes; otherwise fetches fresh
source bytes. Repair plan has 8,693 objects, including changes since snapshot.
Progress/log: cpred-status.json, cpred-repair.jsonl, cpred-repair-worker.err.log.
Each cp target is explicit; no mirror trailing-slash ambiguity. Extra slash
objects are not used by the service and have not been removed.
The coordinator must use the earlier repair-plan boundary for final source sync.

The worker uploads the snapshot, then downloads/uploads missing or differently
sized source objects and objects modified since the snapshot started.
It independently lists both locations, records missing keys and size mismatches,
and compares SHA-256 for selected covers and music files.
`inventory-verified` means the listed source keys and sizes match and samples
passed; it does not freeze concurrent writes or verify every object's contents.
If state is `needs-sync`, another synchronization pass is required.

User explicitly authorized application cutover after migration on 2026-12-03.
SSH verified: root@94.249.180.51, port 22, key C:\Users\maplex\.ssh\music_deploy.
The missing-SSH question was resolved by inspecting known_hosts and testing the key.
Prepared a derivative backend image with only prefix routing changes; old image
tag is music-service/backend:before-cpred-20261203. Running containers still use
the original image and bol settings until cutover.
Remote preparation and cutover scripts are under /root/music-service/logs/s3-cpred-20261203.
The local cpred-coordinator.ps1 waits for upload verification, stops nginx/backend/
flow-warmer, performs a final incremental sync, switches env, recreates backend,
checks health/stream/seek/cover/upload, then starts nginx and flow-warmer.
If final sync or service checks fail, it restores the old env and image/services.
Coordinator progress: cpred-coordinator-status.json; worker PID/logs are separate.
Application cutover is still pending. Configure S3_BUCKET=cpred and
S3_KEY_PREFIX=library/v2 along with destination credentials and the source SSE-C
key only after a final synchronization while source writes are stopped.
The source bucket and active application configuration have not been changed.

Inspect: `powershell -NoProfile -ExecutionPolicy Bypass -File output/s3copy-tools/cpred.ps1 -Mode Inspect`
Verify: same command with `-Mode Verify`.
Resume: same command with `-Mode Upload`, only after checking no worker is running.
