"""/api/tracks/cover-proxy: внешние обложки CDN отдаются через бэкенд, а не
напрямую с CDN провайдера (прямой выход к ним с браузера/контейнера мигает).
Проверяем allowlist хостов, кэш (позитивный/негативный) и проходной fetch."""

import uuid
from unittest.mock import patch

import httpx
import pytest

from app.routers import tracks


def _ok_response(jpeg: bytes = b"\xff\xd8fakejpeg"):
    # request обязателен: raise_for_status() у Response без request кидает
    # RuntimeError (синтетика мока, не поведение реального клиента).
    req = httpx.Request("GET", "https://i.ytimg.com/vi/abc/hqdefault.jpg")
    return httpx.Response(
        200, content=jpeg, headers={"content-type": "image/jpeg"}, request=req
    )


def test_rejects_non_cdn_url(client):
    """Прокси с произвольным url — open relay; чужие хосты запрещены."""
    resp = client.get("/api/tracks/cover-proxy", params={"url": "http://evil.example.com/x.jpg"})
    assert resp.status_code == 400


def test_rejects_non_http_scheme(client):
    resp = client.get("/api/tracks/cover-proxy", params={"url": "file:///etc/passwd"})
    assert resp.status_code == 400


@pytest.mark.parametrize("url", [
    "https://i.ytimg.com/vi/abc/hqdefault.jpg",
    "https://a1.sndcdn.com/images/default_avatar_large.png",
])
def test_proxies_allowed_cdn_url(client, url):
    with patch.object(
        httpx.AsyncClient, "get", return_value=_ok_response()
    ):
        resp = client.get("/api/tracks/cover-proxy", params={"url": url})
    assert resp.status_code == 200
    assert resp.content == b"\xff\xd8fakejpeg"
    assert resp.headers["content-type"] == "image/jpeg"
    assert "max-age" in resp.headers["cache-control"]


def test_cached_cover_skips_fetch(client):
    """Второй запрос уходит из кэша, без сетевого вызова."""
    from app.cache import set_cache

    url = "https://i1.sndcdn.com/artworks-xyz-0-t500x500.jpg"
    set_cache(tracks._cover_cache_key(url), {"data_b64": "aGVsbG8=", "content_type": "image/png"})
    with patch.object(httpx.AsyncClient, "get") as mocked:
        resp = client.get("/api/tracks/cover-proxy", params={"url": url})
    assert resp.status_code == 200
    assert resp.content == b"hello"
    assert resp.headers["content-type"] == "image/png"
    mocked.assert_not_called()


def test_failed_fetch_502_and_negative_cache(client):
    url = "https://i.ytimg.com/vi/xyz/hqdefault.jpg"
    with patch.object(
        httpx.AsyncClient, "get", side_effect=httpx.ConnectTimeout("boom")
    ):
        resp = client.get("/api/tracks/cover-proxy", params={"url": url})
    assert resp.status_code == 502
    # негативный кэш: повторный запрос не должен звать сеть
    with patch.object(httpx.AsyncClient, "get") as mocked:
        resp = client.get("/api/tracks/cover-proxy", params={"url": url})
    assert resp.status_code == 502
    mocked.assert_not_called()


@pytest.mark.parametrize("status", [None, 502])
def test_proxy_failure_retries_direct_and_caches_cover(client, status):
    url = f"https://i1.sndcdn.com/artworks-{uuid.uuid4().hex}-t300x300.jpg"
    calls = []

    async def get(http_client, target, **kwargs):
        calls.append((http_client, target))
        if http_client is tracks._cover_direct_http:
            return _ok_response()
        if status is None:
            raise httpx.ConnectTimeout("proxy timed out")
        return httpx.Response(status, request=httpx.Request("GET", target))

    with patch("app.routers.soundcloud.soundcloud_proxy", return_value="http://proxy.example"), patch.object(
        httpx.AsyncClient, "get", get
    ):
        first = client.get("/api/tracks/cover-proxy", params={"url": url})
        second = client.get("/api/tracks/cover-proxy", params={"url": url})

    assert first.status_code == second.status_code == 200
    assert first.content == second.content == b"\xff\xd8fakejpeg"
    assert calls == [(tracks._cover_http, url), (tracks._cover_direct_http, url)]


def test_oversized_cover_rejected(client):
    url = "https://i.ytimg.com/vi/big/hqdefault.jpg"
    req = httpx.Request("GET", url)
    with patch.object(
        httpx.AsyncClient,
        "get",
        return_value=httpx.Response(
            200,
            content=b"x" * (tracks._COVER_PROXY_MAX_BYTES + 1),
            request=req,
        ),
    ):
        resp = client.get("/api/tracks/cover-proxy", params={"url": url})
    assert resp.status_code == 502


def test_ytimg_maxres_404_falls_back_to_smaller_frame(client):
    """maxresdefault есть не у всех роликов: на 404 берём кадр поменьше, а не
    отвечаем 502 (полноэкранный плеер показывал бы заглушку)."""
    # Уникальный id: Redis между прогонами не чистится, а ответ кэшируется.
    vid = uuid.uuid4().hex[:11]
    url = f"https://i.ytimg.com/vi/{vid}/maxresdefault.jpg"
    asked = []

    async def fake_get(self, target, *args, **kwargs):
        asked.append(target)
        req = httpx.Request("GET", target)
        if target.endswith("/hqdefault.jpg"):
            return httpx.Response(
                200, content=b"\xff\xd8hq", headers={"content-type": "image/jpeg"}, request=req
            )
        return httpx.Response(404, request=req)

    with patch.object(httpx.AsyncClient, "get", fake_get):
        resp = client.get("/api/tracks/cover-proxy", params={"url": url})
    assert resp.status_code == 200
    assert resp.content == b"\xff\xd8hq"
    assert asked == [
        url,
        f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
    ]


def test_404_without_fallback_stays_502(client):
    url = f"https://i1.sndcdn.com/artworks-{uuid.uuid4().hex}-t500x500.jpg"
    req = httpx.Request("GET", url)
    with patch.object(httpx.AsyncClient, "get", return_value=httpx.Response(404, request=req)) as mocked:
        resp = client.get("/api/tracks/cover-proxy", params={"url": url})
    assert resp.status_code == 502
    assert mocked.call_count == 1


def test_maxres_fallback_works_with_provider_query_parameters(client):
    vid = uuid.uuid4().hex[:11]
    url = f"https://i.ytimg.com/vi/{vid}/maxresdefault.jpg?sqp=abc&rs=xyz"
    asked = []

    async def get(self, target, **kwargs):
        asked.append(target)
        return httpx.Response(
            404 if "maxresdefault" in target else 200,
            content=b"fallback", request=httpx.Request("GET", target),
        )

    with patch.object(httpx.AsyncClient, "get", get):
        response = client.get("/api/tracks/cover-proxy", params={"url": url})
    assert response.status_code == 200
    assert asked == [url, f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"]
