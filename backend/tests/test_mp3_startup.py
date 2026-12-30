"""External audio startup uses bounded 206 responses, never a partial download."""

import asyncio
import os
from unittest.mock import AsyncMock

import pytest
from fastapi import Request

from app import storage
from app.routers import deezer, ytdlp

_CHUNK = 256 * 1024
_PATH = "/api/ytdlp/stream/sample"
_CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/145.0.0.0 Safari/537.36"
_EDGE = _CHROME + " Edg/145.0.0.0"


def _request(path=_PATH, **overrides):
    headers = {"user-agent": _EDGE, "sec-fetch-dest": "audio", "range": "bytes=0-", **overrides}
    return Request({
        "type": "http", "method": "GET", "path": path, "query_string": b"",
        "headers": [(k.encode(), v.encode()) for k, v in headers.items() if v is not None],
    })


@pytest.mark.parametrize("agent,limit", [(_EDGE, 3 * 1024**2), (_CHROME, 1024**2)])
@pytest.mark.parametrize("source", ["file", "disk"])
def test_chromium_reassembles_every_byte_with_stable_length_and_validator(
    tmp_path, monkeypatch, agent, limit, source
):
    data = bytes(range(251)) * 14_000
    file = tmp_path / "test.mp3"
    file.write_bytes(data)
    monkeypatch.setattr(storage, "_disk_cache_enabled", lambda: True)
    monkeypatch.setattr(storage, "_disk_source", AsyncMock(
        return_value=storage._DiskSource(str(file), len(data), "audio/mpeg")
    ))

    async def read():
        result = bytearray()
        etag = None
        for offset in range(0, limit + 1, _CHUNK):
            headers = {"user-agent": agent, "range": f"bytes={offset}-"}
            # Chromium alternates between open ranges and If-Range to EOF.
            if offset // _CHUNK % 2:
                headers.update({"range": f"bytes={offset}-{len(data) - 1}", "if-range": etag})
            request = _request(**headers)
            if source == "file":
                response = await ytdlp._serve_file(str(file), "audio/mpeg", request)
            else:
                response = await storage._disk_cached_response(
                    "minio://music/external/test.mp3", request, None, None
                )
            end = offset + _CHUNK - 1 if offset < limit else len(data) - 1
            assert response.status_code == 206
            assert response.headers["content-range"] == f"bytes {offset}-{end}/{len(data)}"
            assert int(response.headers["content-length"]) == end - offset + 1
            etag = etag or response.headers["etag"]
            assert etag == response.headers["etag"]
            async for chunk in response.body_iterator:
                result.extend(chunk)
        assert result == data

    asyncio.run(read())


@pytest.mark.parametrize("agent,offset,bitrate,parts", [
    (_EDGE, 0, 128000, 3),
    (_EDGE, 12 * 1024, 320000, 9),
    (_EDGE, 541 * 1024, 320000, 11),
    (_CHROME, 0, 128000, 0),
    (_CHROME, 541 * 1024, 320000, 4),
])
def test_local_header_limits_short_requests_to_the_startup_window(
    monkeypatch, agent, offset, bitrate, parts
):
    monkeypatch.setattr(storage, "_mp3_layout", lambda *args: (offset, bitrate))
    size = 8 * 1024**2

    async def read():
        for i in range(parts + 1):
            start = i * _CHUNK
            request = _request(**{"user-agent": agent, "range": f"bytes={start}-"})
            end = await storage.cached_playback_range_end(
                request, "audio/mpeg", start, size - 1, size, "sample.mp3", '"etag"'
            )
            assert end == (start + _CHUNK - 1 if i < parts else size - 1)

    asyncio.run(read())


def test_layout_inspection_is_cached_per_file_version(tmp_path, monkeypatch):
    from mutagen.mp3 import BitrateMode
    from types import SimpleNamespace
    from unittest.mock import Mock

    info = Mock(return_value=SimpleNamespace(
        bitrate=128000, frame_offset=160, bitrate_mode=BitrateMode.CBR
    ))
    monkeypatch.setattr("mutagen.mp3.MPEGInfo", info)
    path = tmp_path / "cache.mp3"
    path.write_bytes(b"test")
    for etag in ["v1", "v1", "v2"]:
        assert storage._mp3_layout(str(path), etag) == (160, 128000)
    assert info.call_count == 2


def test_growing_file_reports_the_same_interval_it_yields(tmp_path, monkeypatch):
    data = bytes(range(251)) * 2100
    file = tmp_path / "sample.0.part"
    file.write_bytes(data)
    if not hasattr(os, "pread"):
        monkeypatch.setattr(os, "pread", lambda fd, n, pos: data[pos : pos + n], raising=False)

    async def read():
        response = deezer._serve_growing("sample", str(file), len(data), _request())
        assert response.status_code == 206
        body = b"".join([part async for part in response.body_iterator])
        assert body == data[:_CHUNK]
        assert int(response.headers["content-length"]) == len(body)

    asyncio.run(read())


@pytest.mark.parametrize("headers", [
    {"user-agent": "Mozilla/5.0 (iPhone) Safari/605.1"},
    {"user-agent": "Mozilla/5.0 (Linux; Android) Chrome/140"},
    {"user-agent": "Mozilla/5.0 (Windows NT 10.0) Firefox/145"},
    {"save-data": "on"},
    {"sec-fetch-dest": "empty"},
    {"sec-fetch-dest": None},
    {"range": "bytes=-5000000"},
    {"range": "bytes=0-4194303"},
])
def test_unrelated_clients_and_explicit_intervals_are_unchanged(headers):
    size = 4 * 1024**2
    assert storage.playback_range_end(_request(**headers), "audio/mpeg", 0, size - 1, size) == size - 1


def test_seeks_other_formats_and_library_routes_keep_the_requested_range():
    size = 4 * 1024**2
    end = size - 1
    seek = _request(range="bytes=12345-")
    assert storage.playback_range_end(seek, "audio/mpeg", 12345, end, size) == end
    for mime in ["audio/mp4", "audio/flac", "audio/aac"]:
        assert storage.playback_range_end(_request(), mime, 0, end, size) == end
    local = _request("/api/tracks/track-id/stream")
    assert storage.playback_range_end(local, "audio/mpeg", 0, end, size) == end
    external = _request("/api/soundcloud/stream/token")
    assert storage.playback_range_end(external, "audio/mpeg", 0, end, size) == _CHUNK - 1


def test_missing_range_and_mismatched_if_range_never_truncate_a_full_response(tmp_path):
    file = tmp_path / "test.mp3"
    data = bytes(_CHUNK + 512)
    file.write_bytes(data)

    async def read():
        for request in [_request(range=None), _request(**{"if-range": '"old"'})]:
            response = await ytdlp._serve_file(str(file), "audio/mpeg", request)
            assert response.status_code == 200
            assert "content-range" not in response.headers
            assert b"".join([part async for part in response.body_iterator]) == data

    asyncio.run(read())
