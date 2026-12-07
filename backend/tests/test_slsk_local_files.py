import asyncio
import threading
from concurrent.futures import ThreadPoolExecutor

from app.routers import soulseek


def test_batch_scans_each_tree_once_and_prefers_completed_downloads(monkeypatch, tmp_path):
    downloads = tmp_path / "downloads"
    incomplete = tmp_path / "incomplete"
    for base in (downloads, incomplete):
        (base / "peer").mkdir(parents=True)
        (base / "peer" / "song.mp3").write_bytes(b"audio")
    (incomplete / "peer" / "other.flac").write_bytes(b"partial")
    monkeypatch.setattr(soulseek, "DOWNLOADS_DIR", str(downloads))
    monkeypatch.setattr(soulseek, "INCOMPLETE_DIR", str(incomplete))
    walk = soulseek.os.walk
    scans = []

    def counted_walk(base):
        scans.append(base)
        return walk(base)

    monkeypatch.setattr(soulseek.os, "walk", counted_walk)
    paths = soulseek._find_local_paths(
        [r"Album\song.mp3"] * 100 + ["other.flac", "missing.mp3"]
    )
    assert paths == {
        "song.mp3": str(downloads / "peer" / "song.mp3"),
        "other.flac": str(incomplete / "peer" / "other.flac"),
    }
    assert scans == [str(downloads), str(incomplete)]
    assert soulseek._find_local_paths([]) == {}
    assert len(scans) == 2


def test_slow_directory_scan_leaves_api_loop_responsive(monkeypatch):
    entered = threading.Event()
    release = threading.Event()
    finished = threading.Event()
    executor = ThreadPoolExecutor(max_workers=1)
    monkeypatch.setattr(soulseek, "_local_files_executor", executor)

    def slow_scan(filenames):
        entered.set()
        release.wait(2)
        finished.set()
        return {"song.mp3": "/downloads/song.mp3"}

    monkeypatch.setattr(soulseek, "_find_local_paths", slow_scan)

    async def run():
        scan = asyncio.create_task(soulseek._find_local_path_async("song.mp3"))
        try:
            async def wait_for_scan():
                while not entered.is_set():
                    await asyncio.sleep(0.001)

            await asyncio.wait_for(wait_for_scan(), 0.3)
            assert not finished.is_set()
            # An unrelated API coroutine must run while filesystem I/O waits.
            assert await asyncio.wait_for(asyncio.sleep(0, result="healthy"), 0.1) == "healthy"
        finally:
            release.set()
            assert await scan == "/downloads/song.mp3"

    try:
        asyncio.run(run())
    finally:
        executor.shutdown(wait=True)
