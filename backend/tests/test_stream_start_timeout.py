"""First-byte deadlines. All network and file lookup operations are stubbed."""

import asyncio
from unittest.mock import AsyncMock

import pytest
from fastapi import HTTPException, Request
from fastapi.responses import StreamingResponse

from app.routers import soulseek


@pytest.fixture
def stream(monkeypatch):
    monkeypatch.setattr(soulseek, "SOULSEEK_USERNAME", "test")
    monkeypatch.setattr(soulseek, "_token_decode", lambda _: ("peer", "silent.mp3", 128))
    monkeypatch.setattr(soulseek.storage, "is_minio_backend", lambda: False)
    monkeypatch.setattr(soulseek, "_slskd_available", lambda: True)
    monkeypatch.setattr(soulseek, "_find_local_path_async", AsyncMock(return_value=None))
    monkeypatch.setattr(soulseek, "_enqueue_download", AsyncMock(return_value=None))
    monkeypatch.setattr(soulseek, "_transfer_finished", AsyncMock(return_value=None))
    monkeypatch.setattr(soulseek, "STREAM_START_TIMEOUT", 0.05)
    monkeypatch.setattr(soulseek, "STREAM_FALLBACK_START_TIMEOUT", 0.02)
    monkeypatch.setattr(soulseek, "STREAM_POLL_INTERVAL", 0.002)

    def start(vid="sample_id"):
        request = Request({"type": "http", "query_string": b"", "headers": []})
        return asyncio.run(asyncio.wait_for(soulseek.stream_soulseek("token", request, vid), 1))

    return start


@pytest.mark.parametrize("blocked", [None, "_enqueue_download", "_transfer_finished"])
def test_match_times_out_before_sending_empty_success(stream, monkeypatch, blocked):
    async def hang(*_):
        await asyncio.Event().wait()

    if blocked:
        monkeypatch.setattr(soulseek, blocked, hang)
    response = stream()
    assert response.status_code == 307
    assert response.headers["location"] == "/api/ytdlp/stream/sample_id?slskfallback=1"


def test_failed_transfer_uses_existing_fallback_and_rejects_invalid_id(stream, monkeypatch):
    monkeypatch.setattr(soulseek, "_transfer_finished", AsyncMock(return_value=False))
    assert stream().status_code == 307
    with pytest.raises(HTTPException) as exc:
        stream("../bad")
    assert exc.value.status_code == 502


def test_initial_bytes_start_the_requested_stream_without_redirect(stream, monkeypatch, tmp_path):
    path = tmp_path / "partial"
    path.write_bytes(b"test")
    monkeypatch.setattr(soulseek, "_find_local_path_async", AsyncMock(return_value=str(path)))
    response = stream()
    assert isinstance(response, StreamingResponse)
    assert response.status_code == 200
    soulseek._transfer_finished.assert_not_awaited()


def test_explicit_selection_without_a_fallback_still_waits_for_the_queue(stream):
    response = stream("")
    assert isinstance(response, StreamingResponse)
    assert response.status_code == 200
    soulseek._transfer_finished.assert_awaited()
