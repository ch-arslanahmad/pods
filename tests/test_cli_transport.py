import io
import json
import sqlite3
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlsplit

import pytest

import cli_transport
from db import database, db_operations, migrate


@pytest.fixture
def isolated_db(tmp_path, monkeypatch):
    db_path = tmp_path / "pods.db"
    monkeypatch.setattr(database, "DB_PATH", db_path)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    migrate.run(connection=conn)
    conn.close()
    return db_path


@pytest.fixture
def api_server():
    state = {"projects": {"taken": 2}}

    class Handler(BaseHTTPRequestHandler):
        def _respond(self, status, payload):
            body = json.dumps(payload).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path == "/api/ping":
                self._respond(200, {"success": True, "data": "pong"})
                return
            if urlsplit(self.path).path == "/api/projects":
                projects = sorted(state["projects"])
                self._respond(
                    200,
                    {
                        "success": True,
                        "data": {
                            "items": projects,
                            "counts": state["projects"],
                            "page": 1,
                            "size": 1000,
                            "totalElements": len(projects),
                            "totalPages": 1,
                            "first": True,
                            "last": True,
                        },
                    },
                )
                return
            self._respond(404, {"success": False, "error": "Not found"})

        def do_POST(self):
            name = json.loads(self.rfile.read(int(self.headers["Content-Length"])))[
                "name"
            ]
            if name in state["projects"]:
                self._respond(
                    409, {"success": False, "error": "Project already exists"}
                )
                return
            state["projects"][name] = 0
            self._respond(
                201,
                {
                    "success": True,
                    "data": {"name": name, "pod_count": 0},
                },
            )

        def do_PATCH(self):
            old_name = unquote(urlsplit(self.path).path.removeprefix("/api/projects/"))
            new_name = json.loads(
                self.rfile.read(int(self.headers["Content-Length"]))
            )["name"]
            if old_name not in state["projects"]:
                self._respond(404, {"success": False, "error": "Not found"})
                return
            if new_name in state["projects"] and new_name != old_name:
                self._respond(
                    409, {"success": False, "error": "Project already exists"}
                )
                return
            count = state["projects"].pop(old_name)
            state["projects"][new_name] = count
            self._respond(
                200,
                {
                    "success": True,
                    "data": {"name": new_name, "pod_count": count},
                },
            )

        def log_message(self, *_args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}"
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


def test_rest_transport_uses_urllib_project_routes(api_server, isolated_db):
    transport = cli_transport.CLITransport(base_url=api_server)

    assert transport.source == "rest"
    assert transport.create_project("empty") == (
        201,
        {"name": "empty", "pod_count": 0},
    )
    assert transport.rename_project("empty", "renamed") == (
        200,
        {"name": "renamed", "pod_count": 0},
    )
    assert transport.list_projects() == [
        {"name": "renamed", "pod_count": 0},
        {"name": "taken", "pod_count": 2},
    ]
    assert database.get_connection().execute(
        "SELECT COUNT(*) FROM projects"
    ).fetchone()[0] == 0


def test_unreachable_server_falls_back_for_reads_and_writes(
    isolated_db, capsys
):
    transport = cli_transport.CLITransport(base_url="http://127.0.0.1:1")

    assert transport.source == "local-db"
    assert transport.create_project("local") == (
        201,
        {"name": "local", "pod_count": 0},
    )
    assert transport.list_projects() == [{"name": "local", "pod_count": 0}]
    assert "warning: server unreachable, using local DB" in capsys.readouterr().err


def test_rest_application_error_does_not_fall_back_to_database(
    api_server, isolated_db
):
    transport = cli_transport.CLITransport(base_url=api_server)

    with pytest.raises(cli_transport.TransportError) as exc:
        transport.create_project("taken")

    assert exc.value.status == 409
    assert transport.source == "rest"
    assert db_operations.get_project("taken") is None


def test_ambiguous_write_failure_is_not_retried_through_database(
    isolated_db, monkeypatch
):
    calls = []

    class Response:
        status = 200

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

        def read(self):
            return b'{"success":true,"data":"pong"}'

    def fake_urlopen(request, timeout):
        calls.append(request.method)
        if request.full_url.endswith("/api/ping"):
            return Response()
        raise URLError("connection dropped after request")

    monkeypatch.setattr(cli_transport, "urlopen", fake_urlopen)
    transport = cli_transport.CLITransport(base_url="http://localhost:8000")

    with pytest.raises(cli_transport.TransportError) as exc:
        transport.create_project("ambiguous")

    assert exc.value.status == 503
    assert transport.source == "rest"
    assert calls == ["GET", "POST"]
    assert db_operations.get_project("ambiguous") is None


def test_http_error_body_is_preserved_without_database_retry(
    isolated_db, monkeypatch
):
    class Response:
        status = 200

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

        def read(self):
            return b'{"success":true,"data":"pong"}'

    def fake_urlopen(request, timeout):
        if request.full_url.endswith("/api/ping"):
            return Response()
        raise HTTPError(
            request.full_url,
            409,
            "Conflict",
            None,
            io.BytesIO(
                b'{"success":false,"error":"Project already exists"}'
            ),
        )

    monkeypatch.setattr(cli_transport, "urlopen", fake_urlopen)
    transport = cli_transport.CLITransport(base_url="http://localhost:8000")

    with pytest.raises(cli_transport.TransportError) as exc:
        transport.create_project("taken")

    assert exc.value.status == 409
    assert exc.value.message == "Project already exists"
    assert db_operations.get_project("taken") is None
