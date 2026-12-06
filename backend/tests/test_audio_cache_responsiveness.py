"""Cache maintenance must not pause unrelated playback requests."""
import asyncio
import threading

from app import transcode
from app.routers import soundcloud, ytdlp


def test_cache_lookup_ignores_partial_files_without_scanning_directory(tmp_path, monkeypatch):
    monkeypatch.setattr(ytdlp, "CACHE_DIR", str(tmp_path))
    (tmp_path / "track.m4a.warm").write_bytes(b"warm")
    (tmp_path / "track.123.part").write_bytes(b"partial")
    (tmp_path / "track.m4a").write_bytes(b"")

    def no_scan(*args, **kwargs):
        raise AssertionError("playback lookup must not enumerate the audio cache")

    monkeypatch.setattr(ytdlp.glob, "glob", no_scan)
    assert ytdlp._cached_file("track") is None
    ready = tmp_path / "track.mp3"
    ready.write_bytes(b"complete")
    assert ytdlp._cached_file("track") == str(ready)
    ready.unlink()
    assert ytdlp._cached_file("track") is None


def test_hls_cache_cleanup_does_not_block_event_loop(tmp_path, monkeypatch):
    monkeypatch.setattr(ytdlp, "CACHE_DIR", str(tmp_path))
    monkeypatch.setattr(soundcloud, "CACHE_DIR", str(tmp_path))
    started = threading.Event()
    release = threading.Event()
    loop_thread = threading.get_ident()

    def remux(_url, path, *_args):
        with open(path, "wb") as fh:
            fh.write(b"complete")
        return True

    def cleanup():
        assert threading.get_ident() != loop_thread
        started.set()
        assert release.wait(3)

    monkeypatch.setattr(transcode, "remux_hls_to_file", remux)
    monkeypatch.setattr(soundcloud, "_enforce_cache_limit", cleanup)

    async def main():
        task = asyncio.create_task(soundcloud._remux_hls_to_cache("sc42", "https://cdn/hls", ".m4a"))
        try:
            assert await asyncio.to_thread(started.wait, 3)
            # Another request runs while disk maintenance is still blocked.
            await asyncio.sleep(0)
            assert not task.done()
        finally:
            release.set()
        assert await task == str(tmp_path / "sc42.m4a")

    asyncio.run(main())
