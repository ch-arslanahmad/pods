"""Functional tests for the REST API — all 9 routes + OAuth middleware behavior."""

import sqlite3
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest

from auth import core, storage
from auth.storage import Token
from db import database, migrate


@pytest.fixture(autouse=True)
def fresh_db(tmp_path, monkeypatch) -> Path:
    db_path = tmp_path / "pods.db"
    monkeypatch.setattr(database, "DB_PATH", db_path)

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    migrate.run(connection=conn)
    conn.close()


def make_pod(client, **overrides) -> dict:
    payload = {"pod_name": "alpha", "content": "first pod", "category": "general"}
    payload.update(overrides)
    res = client.post("/api/pods", json=payload)
    assert res.status_code == 201
    return res.json()["data"]


def items(res) -> list:
    return res.json()["data"]["items"]


def issue_access_token() -> str:
    token = "a" * 43
    storage.save_token(
        Token(
            token_hash=core.hash_token(token),
            client_id="claude",  # seeded by migration 005
            token_type="access",
            expires_at=(datetime.now(UTC) + timedelta(hours=1)).isoformat(),
        )
    )
    return token


# --- /api/ping --------------------------------------------------------------


def test_ping(client):
    res = client.get("/api/ping")
    assert res.status_code == 200
    assert res.json() == {"success": True, "data": "pong"}


def test_list_projectless_pods_with_pagination(client):
    projectless = make_pod(client, project=None)
    make_pod(client, project="assigned")
    response = client.get("/api/pods", params={"projectless": "true", "size": 1})
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["totalElements"] == 1
    assert [pod["id"] for pod in data["items"]] == [projectless["id"]]


def test_pin_persists_and_filters(client):
    first = make_pod(client)
    second = make_pod(client)
    assert first["pinned"] is False
    response = client.patch(f"/api/pods/{first['id']}", json={"pinned": True})
    assert response.status_code == 200
    assert response.json()["data"]["pinned"] is True
    result = client.get("/api/pods", params={"pinned": "true"}).json()["data"]
    assert result["totalElements"] == 1
    assert [pod["id"] for pod in result["items"]] == [first["id"]]
    assert client.get("/api/pods", params={"query": "alpha", "pinned": "true"}).json()["data"]["totalElements"] == 1
    assert not client.get(f"/api/pods/{second['id']}").json()["data"]["pinned"]
    assert not client.patch(f"/api/pods/{first['id']}", json={"pinned": False}).json()["data"]["pinned"]


def test_oauth_management_requires_owner_session_and_csrf(client):
    password = "owner-password-for-test"
    password_hash, salt = core.hash_password(password)
    assert storage.set_owner(password_hash, salt)
    origin = {"origin": "https://testserver"}
    url = "https://testserver/api/owner"
    assert client.post("http://testserver/api/owner/login", json={"password": password}, headers={"origin": "http://testserver"}).status_code == 403
    assert client.post(f"{url}/oauth/claude/revoke", headers=origin).status_code == 401
    assert client.post(f"{url}/login", json={"password": password}, headers={"origin": "https://evil.example"}).status_code == 403
    assert client.post(f"{url}/login", json={"password": "wrong"}, headers=origin).status_code == 401
    login = client.post(f"{url}/login", json={"password": password}, headers=origin)
    assert login.status_code == 200
    assert "httponly" in login.headers["set-cookie"].lower()
    csrf = login.json()["data"]["csrf"]
    before = storage.get_client("claude").client_secret_hash
    assert client.post(f"{url}/oauth/claude/revoke", headers=origin).status_code == 403
    assert client.post(f"{url}/oauth/claude/rotate", headers={"origin": "https://evil.example", "x-csrf-token": csrf}).status_code == 403
    assert storage.get_client("claude").client_secret_hash == before
    headers = {**origin, "x-csrf-token": csrf}
    response = client.post(f"{url}/oauth/claude/rotate", headers=headers)
    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-store"
    secret = response.json()["data"]["secret"]
    assert storage.get_client("claude").client_secret_hash == core.hash_token(secret)
    assert client.post(f"{url}/oauth/claude/revoke", headers=headers).status_code == 200
    assert client.post(f"{url}/oauth/unknown/rotate", headers=headers).status_code == 404
    for key, value in client.app.state.owner_sessions.items():
        if value[0] == csrf:
            client.app.state.owner_sessions[key] = (csrf, 0)
    assert client.post(f"{url}/oauth/claude/revoke", headers=headers).status_code == 401


def test_owner_login_limits_failed_attempts(client):
    client.app.state.owner_attempts = []
    origin = {"origin": "https://testserver"}
    try:
        for _ in range(5):
            response = client.post("https://testserver/api/owner/login", json={"password": "wrong"}, headers=origin)
            assert response.status_code == 401
        response = client.post("https://testserver/api/owner/login", json={"password": "wrong"}, headers=origin)
        assert response.status_code == 429
    finally:
        client.app.state.owner_attempts = []


# --- /api/pods (GET + POST) -------------------------------------------------


def test_list_pods_empty(client):
    res = client.get("/api/pods")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["items"] == []
    assert body["data"]["totalElements"] == 0
    assert body["data"]["totalPages"] == 1
    assert body["data"]["first"] is True
    assert body["data"]["last"] is True


def test_create_and_list_pods(client):
    pod = make_pod(client)
    assert pod["id"] > 0
    assert pod["pod_name"] == "alpha"

    res = client.get("/api/pods")
    assert res.status_code == 200
    data = items(res)
    assert len(data) == 1
    assert data[0]["id"] == pod["id"]


def test_list_pods_filters(client):
    make_pod(client, pod_name="one", category="cat-a", project="proj-1")
    make_pod(client, pod_name="two", category="cat-b", project="proj-1")

    res = client.get("/api/pods", params={"category": "cat-a"})
    assert [p["pod_name"] for p in items(res)] == ["one"]

    res = client.get("/api/pods", params={"project": "proj-1"})
    assert len(items(res)) == 2

    res = client.get("/api/pods", params={"query": "two"})
    assert [p["pod_name"] for p in items(res)] == ["two"]


def test_list_pods_page_number_pagination(client):
    for index in range(1, 6):
        make_pod(client, pod_name=f"p{index}", content=f"body {index}")

    params = {"sort_by": "pod_name", "sort_order": "asc", "page": 2, "size": 2}
    res = client.get("/api/pods", params=params)
    data = res.json()["data"]
    assert [pod["pod_name"] for pod in data["items"]] == ["p3", "p4"]
    assert data["page"] == 2
    assert data["size"] == 2
    assert data["totalElements"] == 5
    assert data["totalPages"] == 3
    assert data["first"] is False
    assert data["last"] is False

    res = client.get("/api/pods", params={**params, "page": 3})
    data = res.json()["data"]
    assert [pod["pod_name"] for pod in data["items"]] == ["p5"]
    assert data["last"] is True


def test_legacy_limit_offset_maps_to_page(client):
    for index in range(1, 4):
        make_pod(client, pod_name=f"p{index}", content=f"body {index}")

    res = client.get(
        "/api/pods",
        params={
            "limit": 2,
            "offset": 2,
            "sort_by": "pod_name",
            "sort_order": "asc",
        },
    )
    data = res.json()["data"]
    assert [pod["pod_name"] for pod in data["items"]] == ["p3"]
    assert data["page"] == 2
    assert data["size"] == 2


def test_invalid_pagination_is_400(client):
    assert client.get("/api/pods", params={"page": 0}).status_code == 400
    assert client.get("/api/projects", params={"size": 0}).status_code == 400


def test_create_pod_missing_field_is_400(client):
    res = client.post("/api/pods", json={"pod_name": "no-category"})
    assert res.status_code == 400
    body = res.json()
    assert body["success"] is False
    assert "Missing required field" in body["error"]


def test_create_pod_bad_json_is_400(client):
    res = client.post(
        "/api/pods", content="not-json", headers={"Content-Type": "application/json"}
    )
    assert res.status_code == 400
    assert res.json()["success"] is False


# --- /api/pods/{id} (GET + PATCH + DELETE) ----------------------------------


def test_get_pod_by_id(client):
    pod = make_pod(client)
    res = client.get(f"/api/pods/{pod['id']}")
    assert res.status_code == 200
    assert res.json()["data"]["id"] == pod["id"]


def test_get_missing_pod_is_404(client):
    res = client.get("/api/pods/999999")
    assert res.status_code == 404
    assert res.json()["error"] == "Not found"


def test_patch_pod(client):
    pod = make_pod(client)
    res = client.patch(f"/api/pods/{pod['id']}", json={"pod_name": "renamed"})
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["pod_name"] == "renamed"
    assert data["content"] == "first pod"  # untouched


def test_patch_missing_pod_is_404(client):
    res = client.patch("/api/pods/999999", json={"pod_name": "x"})
    assert res.status_code == 404


def test_delete_pod(client):
    pod = make_pod(client)
    res = client.delete(f"/api/pods/{pod['id']}")
    assert res.status_code == 200
    assert res.json()["data"] == {"deleted": True}

    # gone from reads, second delete reports 404
    assert client.get(f"/api/pods/{pod['id']}").status_code == 404
    assert client.delete(f"/api/pods/{pod['id']}").status_code == 404


# --- /api/categories, /api/projects, /api/openapi.json ----------------------


def test_list_categories(client):
    make_pod(client, category="cat-a")
    make_pod(client, category="cat-b")
    res = client.get("/api/categories")
    assert res.status_code == 200
    assert res.json()["data"] == ["cat-a", "cat-b"]


def test_list_projects(client):
    make_pod(client, project="proj-1")
    res = client.get("/api/projects")
    assert res.status_code == 200
    assert items(res) == ["proj-1"]
    assert res.json()["data"]["counts"] == {"proj-1": 1}


def test_list_projects_search_and_pagination(client):
    for project in ("alpha-proj", "beta-proj", "gamma-proj", "other"):
        make_pod(client, pod_name=f"pod-{project}", content="body", project=project)

    res = client.get("/api/projects", params={"query": "proj", "page": 1, "size": 2})
    data = res.json()["data"]
    assert data["items"] == ["alpha-proj", "beta-proj"]
    assert data["page"] == 1
    assert data["size"] == 2
    assert data["totalElements"] == 3
    assert data["totalPages"] == 2
    assert data["first"] is True
    assert data["last"] is False

    res = client.get("/api/projects", params={"query": "proj", "page": 2, "size": 2})
    data = res.json()["data"]
    assert data["items"] == ["gamma-proj"]
    assert data["last"] is True


def test_list_projects_preserves_string_items_and_reports_active_counts(client):
    active = make_pod(client, project="active")
    make_pod(client, project="active")
    deleted = make_pod(client, project="deleted-only")
    client.delete(f"/api/pods/{deleted['id']}")
    client.post("/api/projects", json={"name": "empty"})

    res = client.get("/api/projects")

    assert res.status_code == 200
    assert items(res) == ["active", "deleted-only", "empty"]
    assert res.json()["data"]["counts"] == {
        "active": 2,
        "deleted-only": 0,
        "empty": 0,
    }


def test_create_project_without_pods_and_duplicate_conflict(client):
    created = client.post("/api/projects", json={"name": "empty"})

    assert created.status_code == 201
    assert created.json()["data"] == {"name": "empty", "pod_count": 0}
    duplicate = client.post("/api/projects", json={"name": "empty"})
    assert duplicate.status_code == 409


def test_rename_project_updates_active_and_soft_deleted_pods(client):
    active = make_pod(client, project="old")
    deleted = make_pod(client, project="old")
    client.delete(f"/api/pods/{deleted['id']}")

    res = client.patch("/api/projects/old", json={"name": "new"})

    assert res.status_code == 200
    assert res.json()["data"] == {"name": "new", "pod_count": 1}
    assert [
        tuple(row)
        for row in database.get_connection().execute(
            "SELECT project FROM pods WHERE id IN (?, ?) ORDER BY id",
            (active["id"], deleted["id"]),
        ).fetchall()
    ] == [("new",), ("new",)]


@pytest.mark.parametrize("extra", [{}, {"content": "changed"}])
@pytest.mark.parametrize("clear", ["", None])
def test_update_project_clearing(client, extra, clear):
    pod = make_pod(client, project="old")
    response = client.patch(f"/api/pods/{pod['id']}", json={"project": clear, **extra})
    assert response.status_code == 200
    assert response.json()["data"]["project"] is None
    assert client.get(f"/api/pods/{pod['id']}").json()["data"]["project"] is None


def test_update_omitted_project_is_unchanged(client):
    pod = make_pod(client, project="old")
    response = client.patch(f"/api/pods/{pod['id']}", json={"content": "changed"})
    assert response.json()["data"]["project"] == "old"


def test_rename_project_missing_and_conflict(client):
    client.post("/api/projects", json={"name": "first"})
    client.post("/api/projects", json={"name": "second"})

    assert client.patch("/api/projects/missing", json={"name": "new"}).status_code == 404
    conflict = client.patch("/api/projects/first", json={"name": "second"})
    assert conflict.status_code == 409


def test_status_reports_api_and_database_counts(client):
    make_pod(client, project="proj")

    res = client.get("/api/status")

    assert res.status_code == 200
    assert res.json()["data"] == {
        "status": "ok",
        "pod_count": 1,
        "project_count": 1,
    }


def test_openapi_spec(client):
    res = client.get("/api/openapi.json")
    assert res.status_code == 200
    spec = res.json()
    assert spec["openapi"].startswith("3.")
    for path in (
        "/api/ping",
        "/api/pods",
        "/api/pods/{pod_id}",
        "/api/categories",
        "/api/projects",
        "/api/oauth/status",
        "/api/status",
        "/api/projects/{name}",
    ):
        assert path in spec["paths"]
    assert "post" in spec["paths"]["/api/projects"]
    assert "patch" in spec["paths"]["/api/projects/{name}"]
    assert client.get("/docs").status_code == 200


# --- /api/oauth/status -------------------------------------------------------


def test_oauth_status_without_tokens(client):
    res = client.get("/api/oauth/status")
    assert res.status_code == 200
    rows = res.json()["data"]
    assert [row["client_id"] for row in rows] == ["chatgpt", "claude", "gemini"]
    assert all(row["connected"] is False for row in rows)
    assert all(row["connected_at"] is None for row in rows)
    assert all("token_hash" not in row for row in rows)


def test_oauth_status_reports_newest_active_token(client):
    token = issue_access_token()
    res = client.get("/api/oauth/status")
    assert res.status_code == 200
    claude = next(row for row in res.json()["data"] if row["client_id"] == "claude")
    assert claude["connected"] is True
    assert claude["client_name"] == "Claude Web"
    assert claude["last_used_at"] is not None
    assert claude["expires_at"] is not None
    assert token not in res.text


def test_oauth_status_ignores_revoked_and_expired_tokens(client):
    storage.save_token(
        Token(
            token_hash=core.hash_token("r" * 43),
            client_id="claude",
            token_type="access",
            revoked=1,
            expires_at=(datetime.now(UTC) + timedelta(hours=1)).isoformat(),
        )
    )
    storage.save_token(
        Token(
            token_hash=core.hash_token("e" * 43),
            client_id="claude",
            token_type="access",
            expires_at=(datetime.now(UTC) - timedelta(hours=1)).isoformat(),
        )
    )
    res = client.get("/api/oauth/status")
    claude = next(row for row in res.json()["data"] if row["client_id"] == "claude")
    assert claude["connected"] is False


# --- auth middleware (guards /mcp only, see api.OAuthProtectionMiddleware) --


def test_api_routes_require_no_token(client):
    """Middleware dispatch only challenges /mcp — REST routes stay open."""
    assert client.get("/api/ping").status_code == 200
    assert client.get("/api/pods").status_code == 200


def test_oauth_routes_remain_mounted_on_api_app(client):
    assert client.get("/.well-known/oauth-authorization-server").status_code == 200


def test_mcp_rejects_missing_token(client):
    res = client.get("/mcp")
    assert res.status_code == 401
    assert "oauth-protected-resource" in res.headers["www-authenticate"]
    assert "pods:read pods:write" in res.headers["www-authenticate"]


def test_mcp_rejects_invalid_token(client):
    res = client.get("/mcp", headers={"Authorization": "Bearer invalid-token"})
    assert res.status_code == 401
    assert res.text == "Invalid or expired token"


def test_mcp_accepts_valid_token(client):
    token = issue_access_token()
    res = client.post(
        "/mcp",
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/json, text/event-stream",
            "Content-Type": "application/json",
        },
        json={
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {
                "protocolVersion": "2025-03-26",
                "capabilities": {},
                "clientInfo": {"name": "test", "version": "0"},
            },
        },
    )
    assert res.status_code == 200
    assert '"result"' in res.text
