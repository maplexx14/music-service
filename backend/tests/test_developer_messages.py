"""«Связь с разработчиком»: POST /feedback от юзера, чтение в админке."""

from tests.conftest import auth_headers, create_user


def test_user_sends_message_and_admin_reads_it(client, db):
    create_user(db, "listener")
    create_user(db, "boss", is_admin=True)

    resp = client.post(
        "/api/feedback",
        json={"message": "  Не играет трек  ", "context": {"build": "abc"}},
        headers=auth_headers(client, "listener"),
    )
    assert resp.status_code == 201, resp.text
    message_id = resp.json()["id"]

    admin = auth_headers(client, "boss")
    items = client.get("/api/feedback", headers=admin).json()
    assert len(items) == 1
    assert items[0]["message"] == "Не играет трек"
    assert items[0]["context"] == {"build": "abc"}
    assert items[0]["user"]["username"] == "listener"
    assert items[0]["is_read"] is False

    resp = client.post(f"/api/feedback/{message_id}/read", headers=admin)
    assert resp.status_code == 200, resp.text
    assert resp.json()["is_read"] is True


def test_empty_message_rejected(client, db):
    create_user(db, "listener")
    resp = client.post(
        "/api/feedback", json={"message": "   "}, headers=auth_headers(client, "listener")
    )
    assert resp.status_code == 422


def test_non_admin_cannot_list(client, db):
    create_user(db, "listener")
    resp = client.get("/api/feedback", headers=auth_headers(client, "listener"))
    assert resp.status_code == 403


def test_anonymous_cannot_send(client, db):
    resp = client.post("/api/feedback", json={"message": "hi"})
    assert resp.status_code == 401


def test_admin_replies_are_visible_only_to_message_owner(client, db, monkeypatch):
    notifications = []
    monkeypatch.setattr("app.routers.feedback.notify_reply", lambda *args: notifications.append(args))
    create_user(db, "listener")
    create_user(db, "other")
    create_user(db, "boss", is_admin=True)
    listener = auth_headers(client, "listener")
    admin = auth_headers(client, "boss")
    message_id = client.post("/api/feedback", json={"message": "Help"}, headers=listener).json()["id"]
    for text in ["  Working on it  ", "Fixed"]:
        response = client.post(f"/api/feedback/{message_id}/reply", json={"message": text}, headers=admin)
        assert response.status_code == 201, response.text
    item = client.get("/api/feedback/mine", headers=listener).json()[0]
    assert item["is_read"] is True
    assert [reply["message"] for reply in item["replies"]] == ["Working on it", "Fixed"]
    assert "user" not in item and "context" not in item
    assert client.get("/api/feedback/mine", headers=auth_headers(client, "other")).json() == []
    assert len(client.get("/api/feedback", headers=admin).json()[0]["replies"]) == 2
    assert len(notifications) == 2
    assert client.get("/api/feedback/notifications", headers=listener).json() == {"unread": 2}
    assert client.get("/api/feedback/notifications", headers=auth_headers(client, "other")).json() == {"unread": 0}
    ids = [reply["id"] for reply in item["replies"]]
    client.post("/api/feedback/replies/read", json={"ids": ids}, headers=auth_headers(client, "other"))
    assert client.get("/api/feedback/notifications", headers=listener).json()["unread"] == 2
    assert client.post("/api/feedback/replies/read", json={"ids": ids[:1]}, headers=listener).status_code == 200
    assert client.get("/api/feedback/notifications", headers=listener).json()["unread"] == 1
    client.post("/api/feedback/replies/read", json={"ids": ids}, headers=listener)
    assert client.get("/api/feedback/notifications", headers=listener).json()["unread"] == 0
    assert client.post(f"/api/feedback/{message_id}/reply", json={"message": "No"}, headers=listener).status_code == 403
    assert client.post(f"/api/feedback/{message_id}/reply", json={"message": " "}, headers=admin).status_code == 422
    assert client.post(f"/api/feedback/{message_id}/reply", json={"message": "x" * 4001}, headers=admin).status_code == 422
    assert client.post("/api/feedback/00000000-0000-0000-0000-000000000000/reply", json={"message": "No"}, headers=admin).status_code == 404


def test_reply_push_links_to_feedback_and_failure_is_tolerated(monkeypatch):
    from contextlib import nullcontext
    from app.routers import feedback

    sent = []
    monkeypatch.setattr(feedback, "SessionLocal", lambda: nullcontext("db"))
    monkeypatch.setattr("app.push.send_to_user", lambda *args: sent.append(args))
    feedback.notify_reply("listener", "message")
    assert sent[0][1] == "listener"
    assert sent[0][2]["url"] == "/settings/feedback"
    assert sent[0][2]["title"] == "Разработчик ответил вам"

    def fail(*args):
        raise RuntimeError("Push unavailable")

    monkeypatch.setattr("app.push.send_to_user", fail)
    feedback.notify_reply("listener", "message")
