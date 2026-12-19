"""Functional tests for the `pod` CLI (Click) — happy paths, exit codes, errors."""

import hashlib
import importlib.machinery
import importlib.util
import json
import re
import sqlite3
import subprocess
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from click.testing import CliRunner

import cli_transport
import tunnel
from auth import cli as auth_cli
from db import database, db_operations as db_ops, migrate

POD_PATH = Path(__file__).resolve().parent.parent / "pod"


def _load_pod_module():
    """The CLI lives in the extensionless `pod` file — load it explicitly."""
    loader = importlib.machinery.SourceFileLoader("pod_cli", str(POD_PATH))
    spec = importlib.util.spec_from_loader("pod_cli", loader)
    module = importlib.util.module_from_spec(spec)
    loader.exec_module(module)
    return module


pod_cli = _load_pod_module()


@pytest.fixture
def runner(tmp_path, monkeypatch) -> CliRunner:
    db_path = tmp_path / "pods.db"
    monkeypatch.setattr(database, "DB_PATH", db_path)
    monkeypatch.setattr(cli_transport, "API_BASE_URL", "http://127.0.0.1:1")
    # keep `status`/`restore` hermetic: no real PID file, no tunnel probing
    monkeypatch.setattr(pod_cli, "PID_FILE", tmp_path / "pod.pid")
    monkeypatch.setattr(tunnel, "TUNNEL_STATE", tmp_path / "tunnels.json")
    monkeypatch.setattr(tunnel, "get_tunnel_url", lambda: None)

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    migrate.run(connection=conn)
    conn.close()
    return CliRunner()


def invoke(runner, args, input=None):
    result = runner.invoke(pod_cli.cli, args, input=input)
    assert result.exit_code == 0, f"{args} failed: {result.output} {result.exception}"
    return result


def _seed_oauth_state(client_id="claude"):
    conn = sqlite3.connect(database.DB_PATH)
    future = (datetime.now(UTC) + timedelta(days=1)).isoformat()
    conn.execute(
        "INSERT INTO as_tokens (token_hash, client_id, token_type, expires_at) "
        "VALUES (?, ?, 'access', ?)",
        (f"token-{client_id}", client_id, future),
    )
    conn.execute(
        "INSERT INTO as_codes (code_hash, client_id, redirect_uri, scope, "
        "code_challenge, expires_at) VALUES (?, ?, ?, 'pods:read', 'challenge', ?)",
        (
            f"code-{client_id}",
            client_id,
            "https://claude.ai/api/mcp/auth_callback",
            future,
        ),
    )
    conn.commit()
    conn.close()


# --- happy path per command -------------------------------------------------


def test_migrate(runner):
    result = invoke(runner, ["migrate"])
    assert "Schema up to date." in result.output


def test_backup(runner, tmp_path):
    result = invoke(runner, ["backup", "--path", "backups"])
    assert "Backup completed:" in result.output
    assert list((tmp_path / "backups").glob("pods-*.db"))


def test_restore(runner, tmp_path):
    invoke(runner, ["backup", "--path", "backups"])
    backup_file = list((tmp_path / "backups").glob("pods-*.db"))[0]

    result = invoke(runner, ["restore", "--path", str(backup_file)])
    assert "Restore completed" in result.output


def test_completion(runner, monkeypatch):
    monkeypatch.setenv("SHELL", "/usr/bin/zsh")
    result = invoke(runner, ["completion"])
    assert "zshrc" in result.output


def test_status(runner):
    result = invoke(runner, ["status"])
    assert "Server" in result.output
    assert "Source" in result.stdout
    assert "local DB (fallback)" in result.stdout
    assert "Remote access" in result.stdout
    assert "Tunnel" in result.stdout
    assert re.search(r"Non-project pods\s+\d+", result.stdout)


def test_status_reports_pod_count(runner):
    _seed_pod(name="Alpha")
    _seed_pod(name="Beta")
    result = invoke(runner, ["status"])
    assert re.search(r"Pods\s+2", result.stdout)
    assert "Projects" in result.stdout
    assert "Non-project pods" in result.stdout
    assert "port 8000" not in result.stdout


def test_status_shows_only_verified_api_url(runner, monkeypatch):
    monkeypatch.setattr(cli_transport, "server_reachable", lambda: True)
    monkeypatch.setattr(cli_transport, "API_BASE_URL", "http://localhost:9123")
    monkeypatch.setattr(
        pod_cli.subprocess,
        "run",
        lambda *args, **kwargs: type("Result", (), {"stdout": "active"})(),
    )
    result = invoke(runner, ["status"])
    assert "http://localhost:9123" in result.stdout
    assert "port 8000" not in result.stdout


def test_status_lists_connectors(runner):
    _seed_oauth_state()  # claude gets a live token; chatgpt/gemini do not
    result = invoke(runner, ["status"])
    assert "Connectors" in result.stdout
    assert "Claude Web" in result.stdout
    assert "connected · expires " in result.stdout
    assert "not connected" in result.stdout


def test_status_connectors_survive_missing_schema(runner, tmp_path, monkeypatch):
    monkeypatch.setattr(database, "DB_PATH", tmp_path / "empty.db")
    result = invoke(runner, ["status"])
    assert "Connectors" in result.stdout
    assert result.exit_code == 0


def test_status_expiration_uses_clear_wording(runner):
    _seed_oauth_state()
    result = invoke(runner, ["status"])
    assert "expires at " in result.stdout
    assert "expires " not in result.stdout.replace("expires at ", "")


def test_tunnel_stop_distinguishes_not_running_from_stopped(runner, monkeypatch):
    ngrok, tailscale = tunnel.PROVIDERS.values()
    calls = []
    monkeypatch.setattr(ngrok, "get_url", lambda: None)
    monkeypatch.setattr(tailscale, "get_url", lambda: None)
    monkeypatch.setattr(ngrok, "stop", lambda: calls.append("ngrok"))
    monkeypatch.setattr(tailscale, "stop", lambda: calls.append("tailscale"))
    result = invoke(runner, ["tunnel", "stop"])
    assert calls == []
    assert "Not running" in result.stdout
    assert "Stopped:" not in result.stdout


def test_tunnel_setup_does_not_start_tailscale(runner, monkeypatch):
    provider = tunnel.PROVIDERS["tailscale"]
    calls = []
    monkeypatch.setattr(provider, "setup", lambda: calls.append("setup"))
    monkeypatch.setattr(provider, "start", lambda port=8000: calls.append("start"))
    invoke(runner, ["tunnel", "setup", "tailscale"])
    assert calls == ["setup"]


def test_tailscale_stop_only_targets_recorded_port(runner, monkeypatch):
    provider = tunnel.PROVIDERS["tailscale"]
    calls = []
    monkeypatch.setattr(tunnel, "_owned_state", lambda: {"tailscale": {"port": 8000}})
    monkeypatch.setattr(tunnel, "_forget_owned", lambda name: calls.append(("forget", name)))

    def fake_run(args, **kwargs):
        calls.append(args)
        if args[1:4] == ["serve", "status", "--json"]:
            return type(
                "Result",
                (),
                {
                    "returncode": 0,
                    "stdout": '{"Web":{"node.ts.net:443":{"Handlers":{"/":{"Proxy":"http://127.0.0.1:8000"}}}}}',
                    "stderr": "",
                },
            )()
        return type("Result", (), {"returncode": 0, "stdout": "", "stderr": ""})()

    monkeypatch.setattr(tunnel.subprocess, "run", fake_run)
    assert provider.stop() is True
    assert [provider.binary, "funnel", "--https=443", "off"] in calls
    assert not any("reset" in str(arg) for arg in calls)


def test_tailscale_stop_does_nothing_without_ownership(runner, monkeypatch):
    provider = tunnel.PROVIDERS["tailscale"]
    monkeypatch.setattr(tunnel, "_owned_state", lambda: {})
    monkeypatch.setattr(
        tunnel.subprocess, "run", lambda *args, **kwargs: pytest.fail("unexpected command")
    )
    assert provider.stop() is False


def test_tailscale_stop_refuses_when_backend_port_not_owned(runner, monkeypatch):
    provider = tunnel.PROVIDERS["tailscale"]
    monkeypatch.setattr(tunnel, "_owned_state", lambda: {"tailscale": {"port": 8000}})
    monkeypatch.setattr(
        tunnel.subprocess,
        "run",
        lambda args, **kwargs: type(
            "Result",
            (),
            {
                "returncode": 0,
                "stdout": '{"Web":{"node.ts.net:443":{"Handlers":{"/":{"Proxy":"http://127.0.0.1:9000"}}}}}',
                "stderr": "",
            },
        )(),
    )
    assert provider.stop() is False


def test_provider_commands_are_strict_aliases(runner, monkeypatch):
    provider = tunnel.PROVIDERS["ngrok"]
    tailscale = tunnel.PROVIDERS["tailscale"]
    calls = []
    monkeypatch.setattr(provider, "get_url", lambda: None)
    monkeypatch.setattr(tailscale, "get_url", lambda: None)
    monkeypatch.setattr(provider, "stop", lambda: calls.append("stop"))
    result = invoke(runner, ["tunnel", "ngrok", "stop"])
    assert calls == []
    assert "Not running" in result.stdout
    payload = invoke(runner, ["tunnel", "ngrok", "status", "--json"])
    assert json.loads(payload.stdout)["data"] == {"running": False, "tunnels": []}


def test_tunnel_stop_reports_actual_transition(runner, monkeypatch):
    provider = tunnel.PROVIDERS["ngrok"]
    urls = iter(["https://ngrok.example", None])
    monkeypatch.setattr(provider, "get_url", lambda: next(urls))
    monkeypatch.setattr(provider, "stop", lambda: True)
    result = invoke(runner, ["tunnel", "stop", "ngrok"])
    assert "Stopped: ngrok." in result.stdout


def test_status_pod_count_survives_missing_schema(runner, tmp_path, monkeypatch):
    monkeypatch.setattr(database, "DB_PATH", tmp_path / "empty.db")
    result = invoke(runner, ["status"])
    assert "no schema yet" in result.stdout
    assert result.exit_code == 0


def test_status_has_no_ansi_codes_when_piped(runner):
    # CliRunner is not a tty: click must strip styling so pipes stay clean
    result = invoke(runner, ["status"])
    assert "\x1b[" not in result.stdout


def test_status_json_is_one_object(runner, monkeypatch):
    monkeypatch.setattr(
        pod_cli.subprocess,
        "run",
        lambda *_args, **_kwargs: type("Result", (), {"stdout": "inactive"})(),
    )
    result = invoke(runner, ["status", "--json"])

    payload = json.loads(result.stdout)
    assert payload["status"] == 200
    assert payload["data"]["source"] == "local-db"
    assert payload["data"]["pod_count"] == 0
    assert payload["data"]["project_count"] == 0
    assert payload["data"]["non_project_pod_count"] == 0
    assert payload["data"]["server"]["running"] is False


def test_tunnel_list_json_is_one_object(runner, monkeypatch):
    ngrok = tunnel.PROVIDERS["ngrok"]
    tailscale = tunnel.PROVIDERS["tailscale"]
    monkeypatch.setattr(ngrok, "get_url", lambda: "https://ngrok.example")
    monkeypatch.setattr(ngrok, "is_installed", lambda: True)
    monkeypatch.setattr(ngrok, "get_token", lambda: "configured")
    monkeypatch.setattr(tailscale, "get_url", lambda: None)
    monkeypatch.setattr(tailscale, "is_installed", lambda: False)

    result = invoke(runner, ["tunnel", "list", "--json"])

    assert json.loads(result.stdout) == {
        "status": 200,
        "data": {
            "providers": [
                {
                    "name": "ngrok",
                    "installed": True,
                    "status": "installed (configured)",
                    "running": True,
                    "url": "https://ngrok.example",
                },
                {
                    "name": "tailscale",
                    "installed": False,
                    "status": "not installed",
                    "running": False,
                    "url": None,
                },
            ]
        },
    }
    human = invoke(runner, ["tunnel", "list"])
    assert "Tunnel Providers:" in human.stdout
    assert not human.stdout.lstrip().startswith("{")


def test_tunnel_status_json_has_same_shape_when_running_or_stopped(
    runner, monkeypatch
):
    ngrok = tunnel.PROVIDERS["ngrok"]
    tailscale = tunnel.PROVIDERS["tailscale"]
    monkeypatch.setattr(ngrok, "get_url", lambda: None)
    monkeypatch.setattr(tailscale, "get_url", lambda: None)

    stopped = invoke(runner, ["tunnel", "status", "--json"])
    assert json.loads(stopped.stdout) == {
        "status": 200,
        "data": {"running": False, "tunnels": []},
    }

    monkeypatch.setattr(ngrok, "get_url", lambda: "https://ngrok.example")
    running = invoke(runner, ["tunnel", "status", "--json"])
    assert json.loads(running.stdout) == {
        "status": 200,
        "data": {
            "running": True,
            "tunnels": [
                {
                    "provider": "ngrok",
                    "url": "https://ngrok.example",
                    "connector_url": "https://ngrok.example/mcp",
                    "oauth": "Managed by pods (OAuth 2.1)",
                }
            ],
        },
    }
    human = invoke(runner, ["tunnel", "status"])
    assert "Tunnel [ngrok]: https://ngrok.example" in human.stdout
    assert not human.stdout.lstrip().startswith("{")


def test_doctor(runner):
    result = invoke(runner, ["doctor"])
    # exit 0 either way — doctor reports issues instead of failing
    assert "All checks passed!" in result.output or "Issues found:" in result.output


def test_doctor_uses_status_style_rows(runner):
    result = invoke(runner, ["doctor"])
    assert "doctor" in result.stdout
    for label in ("Symlink", "Venv", "Server", "HTTP service"):
        assert label in result.stdout
    assert "✓" in result.stdout or "✗" in result.stdout
    assert "\x1b[" not in result.stdout  # ANSI stripped when piped


def test_doctor_explains_optional_http_service_when_not_installed(runner, monkeypatch):
    monkeypatch.setattr(pod_cli, "_installed_http_service", lambda: None)

    result = invoke(runner, ["doctor"])

    assert "HTTP service" in result.stdout
    assert "not installed (optional)" in result.stdout
    assert "TIP · Setup" in result.stdout
    assert "Optional systemd service runs HTTP in the background" in result.stdout
    assert "Optional tunnel enables remote access" in result.stdout
    assert "systemd starts and stops it with HTTP." in result.stdout


def test_doctor_reports_installed_http_service_state(runner, monkeypatch):
    monkeypatch.setattr(pod_cli, "_installed_http_service", lambda: "user")
    monkeypatch.setattr(pod_cli, "_http_service_active", lambda scope: False)

    result = invoke(runner, ["doctor"])

    assert "installed (user), inactive" in result.stdout
    assert "Optional systemd service runs HTTP in the background" not in result.stdout


def test_doctor_suggests_install_when_command_shortcut_is_missing(runner, monkeypatch):
    monkeypatch.setattr(pod_cli, "_cli_shortcut_link", lambda: None)

    result = invoke(runner, ["doctor"])

    assert "./pod install" in result.stdout
    assert "Run pod from any directory" in result.stdout


def test_server_stop_without_server(runner):
    result = invoke(runner, ["server", "stop"])
    assert "No server is running." in result.output


def test_server_start_suggests_install_when_called_without_shortcut(runner, monkeypatch):
    monkeypatch.setattr(pod_cli, "_has_cli_shortcut", lambda: False, raising=False)
    monkeypatch.setattr(pod_cli, "_do_start", lambda port, tui: None)

    result = invoke(runner, ["server", "start"])

    assert "TIP · Setup" in result.stdout
    assert "./pod install" in result.stdout
    assert "Run pod from any directory" in result.stdout


def test_install_can_install_cli_without_http_service(runner, monkeypatch):
    calls = []
    monkeypatch.setattr(
        pod_cli, "_install_cli_shortcut", lambda scope: calls.append(("cli", scope))
    )
    monkeypatch.setattr(
        pod_cli,
        "_install_systemd_service",
        lambda scope, tunnel_provider: calls.append(("service", scope, tunnel_provider)),
    )

    result = invoke(runner, ["install"], input="local\nn\n")

    assert calls == [("cli", "local")]
    assert "HTTP service not installed" in result.output
    assert "local  — for this user" in result.output
    assert "global — system-wide" in result.output


def test_install_can_configure_tunnel_for_http_service(runner, monkeypatch):
    calls = []
    enabled = []
    monkeypatch.setattr(pod_cli, "_install_cli_shortcut", lambda scope: None)
    monkeypatch.setattr(
        pod_cli,
        "_configure_service_tunnel",
        lambda: "ngrok",
    )
    monkeypatch.setattr(
        pod_cli,
        "_install_systemd_service",
        lambda scope, tunnel_provider: (
            calls.append((scope, tunnel_provider)) or True
        ),
    )
    monkeypatch.setattr(
        pod_cli, "_enable_systemd_service", lambda scope: enabled.append(scope)
    )

    result = invoke(runner, ["install"], input="local\ny\ny\n")

    assert calls == [("local", "ngrok")]
    assert enabled == ["local"]


def test_install_can_configure_and_enable_ngrok_with_service(runner, monkeypatch):
    calls = []
    ngrok = tunnel.PROVIDERS["ngrok"]
    tailscale = tunnel.PROVIDERS["tailscale"]
    monkeypatch.setattr(ngrok, "is_installed", lambda: True)
    tokens = iter([None, "configured-token"])
    monkeypatch.setattr(ngrok, "get_token", lambda: next(tokens))
    monkeypatch.setattr(ngrok, "setup", lambda: calls.append("setup-ngrok"))
    monkeypatch.setattr(tailscale, "is_logged_in", lambda: False)
    monkeypatch.setattr(pod_cli, "_install_cli_shortcut", lambda scope: None)
    monkeypatch.setattr(
        pod_cli,
        "_install_systemd_service",
        lambda scope, provider: calls.append((scope, provider)) or True,
    )
    monkeypatch.setattr(pod_cli, "_enable_systemd_service", lambda scope: None)

    invoke(runner, ["install"], input="local\ny\ny\nngrok\nngrok\ny\n")

    assert calls == ["setup-ngrok", ("local", "ngrok")]


def test_install_can_start_existing_tunnel_with_service(runner, monkeypatch):
    calls = []
    ngrok = tunnel.PROVIDERS["ngrok"]
    tailscale = tunnel.PROVIDERS["tailscale"]
    monkeypatch.setattr(ngrok, "is_installed", lambda: True)
    monkeypatch.setattr(ngrok, "get_token", lambda: "configured-token")
    monkeypatch.setattr(ngrok, "setup", lambda: calls.append("unexpected setup"))
    monkeypatch.setattr(tailscale, "is_logged_in", lambda: False)
    monkeypatch.setattr(pod_cli, "_install_cli_shortcut", lambda scope: None)
    monkeypatch.setattr(
        pod_cli,
        "_install_systemd_service",
        lambda scope, provider: calls.append((scope, provider)) or True,
    )
    monkeypatch.setattr(pod_cli, "_enable_systemd_service", lambda scope: None)

    invoke(runner, ["install"], input="local\ny\nngrok\ny\n")

    assert calls == [("local", "ngrok")]


def test_install_can_skip_existing_tunnel_with_no(runner, monkeypatch):
    calls = []
    ngrok = tunnel.PROVIDERS["ngrok"]
    tailscale = tunnel.PROVIDERS["tailscale"]
    monkeypatch.setattr(ngrok, "is_installed", lambda: True)
    monkeypatch.setattr(ngrok, "get_token", lambda: "configured-token")
    monkeypatch.setattr(ngrok, "setup", lambda: calls.append("unexpected setup"))
    monkeypatch.setattr(tailscale, "is_logged_in", lambda: False)
    monkeypatch.setattr(pod_cli, "_install_cli_shortcut", lambda scope: None)
    monkeypatch.setattr(
        pod_cli,
        "_install_systemd_service",
        lambda scope, provider: calls.append((scope, provider)) or True,
    )
    monkeypatch.setattr(pod_cli, "_enable_systemd_service", lambda scope: None)

    invoke(runner, ["install"], input="local\ny\nN\ny\n")

    assert calls == [("local", None)]


def test_service_unit_runs_and_stops_selected_tunnel():
    unit = pod_cli._systemd_service_content("local", "ngrok")

    assert "ExecStartPost=-" in unit
    assert "tunnel start ngrok" in unit
    assert "ExecStopPost=-" in unit
    assert "tunnel stop ngrok" in unit
    assert str(pod_cli.SCRIPT_DIR / "pod") in unit


def test_service_unit_does_not_start_tunnel_by_default():
    unit = pod_cli._systemd_service_content("local", None)

    assert "ExecStartPost=" not in unit
    assert "ExecStopPost=" not in unit


def test_global_service_runs_as_current_user(monkeypatch):
    monkeypatch.setenv("SUDO_USER", "pods-user")

    unit = pod_cli._systemd_service_content("global", None)

    assert "User=pods-user" in unit


def test_uninstall_can_remove_http_service_and_cli_shortcut(runner, monkeypatch):
    calls = []
    monkeypatch.setattr(
        pod_cli,
        "_installed_installations",
        lambda: {"local": {"service": True, "cli": True}},
    )
    monkeypatch.setattr(
        pod_cli, "_remove_systemd_service", lambda scope: calls.append(("service", scope))
    )
    monkeypatch.setattr(
        pod_cli, "_remove_cli_shortcut", lambda scope: calls.append(("cli", scope))
    )

    invoke(runner, ["uninstall"], input="y\ny\n")

    assert calls == [("service", "local"), ("cli", "local")]


def test_version(runner):
    result = invoke(runner, ["--version"])
    assert "pod, version" in result.output


def test_help_groups_commands_into_sections(runner):
    result = invoke(runner, ["--help"])
    for section in ("Data:", "Database:", "Remote access:", "Checks:"):
        assert section in result.output
    # grouping must not silently drop any command
    for cmd in (
        "add", "find", "get", "update", "delete",
        "migrate", "backup", "restore",
        "server", "tunnel", "oauth",
        "status", "doctor", "install", "uninstall", "completion",
    ):
        assert cmd in result.output
    assert "\x1b[" not in result.output  # styled on a tty, plain when piped


def test_root_help_suggests_install_when_shortcut_is_missing(runner, monkeypatch):
    monkeypatch.setattr(pod_cli, "_has_cli_shortcut", lambda: False)

    result = runner.invoke(pod_cli.cli, [])

    assert "Usage:" in result.output
    assert "TIP · Setup" in result.output
    assert "./pod install" in result.output
    box_lines = [
        line for line in result.output.splitlines()
        if line.startswith(("┌", "│", "└"))
    ]
    assert box_lines
    assert len({len(line) for line in box_lines}) == 1


def test_root_help_suggests_optional_service_without_path_advice(runner, monkeypatch):
    monkeypatch.setattr(pod_cli, "_has_cli_shortcut", lambda: True)
    monkeypatch.setattr(pod_cli, "_installed_http_service", lambda: None)

    result = runner.invoke(pod_cli.cli, [])

    assert "TIP · Setup" in result.output
    assert "Optional systemd service runs HTTP" in result.output
    assert "Run pod from any directory" not in result.output


def test_server_help_suggests_install_when_shortcut_is_missing(runner, monkeypatch):
    monkeypatch.setattr(pod_cli, "_has_cli_shortcut", lambda: False)

    result = runner.invoke(pod_cli.cli, ["server"])

    assert "server [OPTIONS]" in result.output
    assert "TIP · Setup" in result.stdout
    assert "./pod install" in result.stdout


# --- OAuth CLI --------------------------------------------------------------


def test_oauth_status_lists_clients(runner):
    result = invoke(runner, ["oauth", "status"])
    assert "claude" in result.output
    assert "Claude Web" in result.output
    assert "Not connected" in result.output


def test_oauth_status_json_and_list_alias(runner):
    status = invoke(runner, ["oauth", "status", "--json"])
    listed = invoke(runner, ["oauth", "list", "--json"])

    payload = json.loads(status.stdout)
    assert payload["status"] == 200
    assert {client["client_id"] for client in payload["data"]} == {
        "claude",
        "chatgpt",
        "gemini",
    }
    assert json.loads(listed.stdout) == payload
    assert invoke(runner, ["oauth", "list"]).stdout == invoke(
        runner, ["oauth", "status"]
    ).stdout


def test_oauth_status_errors_follow_selected_output_mode(runner, monkeypatch):
    def raise_database_error():
        raise sqlite3.DatabaseError("storage unavailable")

    monkeypatch.setattr(auth_cli.storage, "get_oauth_status", raise_database_error)

    as_json = runner.invoke(pod_cli.cli, ["oauth", "status", "--json"])
    assert as_json.exit_code == 1
    assert json.loads(as_json.stdout) == {
        "status": 500,
        "error": "storage unavailable",
    }
    assert not as_json.stderr

    human = runner.invoke(pod_cli.cli, ["oauth", "status"])
    assert human.exit_code == 1
    assert not human.stdout
    assert "OAuth status failed: storage unavailable" in human.stderr


def test_oauth_status_is_colored_and_formats_expiry_date(runner):
    _seed_oauth_state()
    conn = sqlite3.connect(database.DB_PATH)
    conn.execute(
        "UPDATE as_tokens SET expires_at = ? WHERE client_id = 'claude'",
        ("2030-12-31T23:59:59+00:00",),
    )
    conn.commit()
    conn.close()

    result = runner.invoke(pod_cli.cli, ["oauth", "status"], color=True)

    assert result.exit_code == 0
    assert "2030-12-31" in result.stdout
    assert "2030-12-31T23:59:59" not in result.stdout
    assert "\x1b[" in result.stdout


def test_oauth_without_subcommand_shows_guide(runner):
    result = invoke(runner, ["oauth"])
    assert "pod oauth status" in result.output
    assert "pod oauth rotate claude" in result.output
    assert "pod oauth revoke chatgpt" in result.output
    assert "claude, chatgpt, gemini" in result.output


def test_rotate_without_platform_shows_guide(runner):
    result = invoke(runner, ["oauth", "rotate"])
    assert "Usage: pod oauth rotate [--yes] <platform>" in result.output
    assert "claude, chatgpt, gemini" in result.output
    assert "printed once" in result.output
    assert "reconnect" in result.output
    assert "--yes" in result.output


def test_revoke_without_platform_shows_guide(runner):
    result = invoke(runner, ["oauth", "revoke"])
    assert "Usage: pod oauth revoke [--yes] <platform>" in result.output
    assert "claude, chatgpt, gemini" in result.output
    assert "codes and tokens" in result.output
    assert "reconnect" in result.output


def test_oauth_rotate_requires_yes_when_non_interactive(runner):
    _seed_oauth_state()
    conn = sqlite3.connect(database.DB_PATH)
    old_hash = conn.execute(
        "SELECT client_secret_hash FROM as_clients WHERE client_id = 'claude'"
    ).fetchone()[0]
    conn.close()

    result = runner.invoke(pod_cli.cli, ["oauth", "rotate", "claude"])

    assert result.exit_code == 2
    assert "Confirmation required. Re-run with --yes." in result.stderr
    conn = sqlite3.connect(database.DB_PATH)
    new_hash = conn.execute(
        "SELECT client_secret_hash FROM as_clients WHERE client_id = 'claude'"
    ).fetchone()[0]
    conn.close()
    assert new_hash == old_hash


@pytest.mark.parametrize(
    ("command", "expected_text"),
    [
        (
            ["oauth", "rotate", "claude"],
            "Rotating Claude Web will replace its secret",
        ),
        (
            ["oauth", "revoke", "claude"],
            "Revoking Claude Web will delete pending codes and revoke all tokens",
        ),
    ],
)
def test_oauth_mutations_explain_effect_and_allow_cancel(
    runner, monkeypatch, command, expected_text
):
    _seed_oauth_state()
    conn = sqlite3.connect(database.DB_PATH)
    old_secret_hash = conn.execute(
        "SELECT client_secret_hash FROM as_clients WHERE client_id = 'claude'"
    ).fetchone()[0]
    conn.close()
    prompts = []
    fake_sys = type(
        "FakeSys",
        (),
        {
            "stdin": type(
                "FakeStdin", (), {"isatty": lambda _self: True}
            )()
        },
    )()
    monkeypatch.setattr(auth_cli, "sys", fake_sys)
    monkeypatch.setattr(
        auth_cli.click,
        "confirm",
        lambda message, **_kwargs: prompts.append(message) or False,
    )

    result = runner.invoke(pod_cli.cli, command)

    assert result.exit_code == 0
    assert "Cancelled." in result.stdout
    assert prompts and expected_text in prompts[0]
    conn = sqlite3.connect(database.DB_PATH)
    revoked = conn.execute(
        "SELECT revoked FROM as_tokens WHERE client_id = 'claude'"
    ).fetchone()[0]
    new_secret_hash = conn.execute(
        "SELECT client_secret_hash FROM as_clients WHERE client_id = 'claude'"
    ).fetchone()[0]
    codes = conn.execute(
        "SELECT COUNT(*) FROM as_codes WHERE client_id = 'claude'"
    ).fetchone()[0]
    conn.close()
    assert revoked == 0
    assert new_secret_hash == old_secret_hash
    assert codes == 1


def test_revoke_client_clears_tokens_and_codes(runner):
    _seed_oauth_state()
    result = invoke(runner, ["oauth", "revoke", "claude", "--yes"])
    assert "Revoked" in result.output

    conn = sqlite3.connect(database.DB_PATH)
    revoked = conn.execute(
        "SELECT revoked FROM as_tokens WHERE client_id = 'claude'"
    ).fetchone()[0]
    codes = conn.execute(
        "SELECT COUNT(*) FROM as_codes WHERE client_id = 'claude'"
    ).fetchone()[0]
    conn.close()
    assert revoked == 1
    assert codes == 0


def test_oauth_rotate_prints_secret_once_and_revokes(runner):
    _seed_oauth_state()
    conn = sqlite3.connect(database.DB_PATH)
    old_hash = conn.execute(
        "SELECT client_secret_hash FROM as_clients WHERE client_id = 'claude'"
    ).fetchone()[0]
    conn.close()

    result = invoke(runner, ["oauth", "rotate", "claude", "--yes"])
    lines = result.output.splitlines()
    marker = next(i for i, line in enumerate(lines) if "shown once" in line)
    secret = lines[marker + 1].strip()
    assert "Copy this client secret now" in result.output
    assert secret

    conn = sqlite3.connect(database.DB_PATH)
    new_hash = conn.execute(
        "SELECT client_secret_hash FROM as_clients WHERE client_id = 'claude'"
    ).fetchone()[0]
    revoked = conn.execute(
        "SELECT revoked FROM as_tokens WHERE client_id = 'claude'"
    ).fetchone()[0]
    codes = conn.execute(
        "SELECT COUNT(*) FROM as_codes WHERE client_id = 'claude'"
    ).fetchone()[0]
    conn.close()
    assert new_hash == hashlib.sha256(secret.encode()).hexdigest()
    assert new_hash != old_hash
    assert revoked == 1
    assert codes == 0


# --- error cases ------------------------------------------------------------


def test_unknown_command_exits_2(runner):
    result = runner.invoke(pod_cli.cli, ["bogus"])
    assert result.exit_code == 2


def test_restore_missing_file_exits_2(runner, tmp_path):
    result = runner.invoke(
        pod_cli.cli, ["restore", "--path", str(tmp_path / "does-not-exist.db")]
    )
    assert result.exit_code == 2
    assert "Invalid value" in result.output


def test_revoke_unknown_platform_fails(runner):
    result = runner.invoke(pod_cli.cli, ["oauth", "revoke", "nope", "--yes"])
    assert result.exit_code != 0
    assert "Unknown platform" in result.stderr


def test_revoke_requires_yes_when_not_a_tty(runner):
    _seed_oauth_state()
    result = runner.invoke(pod_cli.cli, ["oauth", "revoke", "claude"])
    assert result.exit_code == 2
    assert "Confirmation required. Re-run with --yes." in result.stderr
    conn = sqlite3.connect(database.DB_PATH)
    revoked = conn.execute(
        "SELECT revoked FROM as_tokens WHERE client_id = 'claude'"
    ).fetchone()[0]
    codes = conn.execute(
        "SELECT COUNT(*) FROM as_codes WHERE client_id = 'claude'"
    ).fetchone()[0]
    conn.close()
    assert revoked == 0
    assert codes == 1


def test_top_level_revoke_command_is_gone(runner):
    result = runner.invoke(pod_cli.cli, ["revoke", "claude"])
    assert result.exit_code == 2  # unknown command, not the old verb


def test_rotate_unknown_platform_fails(runner):
    result = runner.invoke(pod_cli.cli, ["oauth", "rotate", "nope"])
    assert result.exit_code != 0
    assert "Unknown platform" in result.stderr


def test_add_help_lists_required_fields_options_and_example(runner):
    result = invoke(runner, ["add", "--help"])

    for option in (
        "--name",
        "--category",
        "--content",
        "--project",
        "--text",
        "--json",
    ):
        assert option in result.stdout
    assert "Required: name, category, and content." in result.stdout
    assert "Optional: project." in result.stdout
    assert "Example:" in result.stdout
    assert "pod add --name" in result.stdout


def test_add_missing_option_value_uses_json_contract(runner):
    result = runner.invoke(pod_cli.cli, ["add", "--name"])

    assert result.exit_code == 2
    assert json.loads(result.stdout) == {
        "status": 400,
        "source": "local-db",
        "error": "Option '--name' requires an argument.",
    }


def test_add_missing_option_value_in_text_mode_uses_stderr(runner):
    result = runner.invoke(pod_cli.cli, ["add", "--text", "--name"])

    assert result.exit_code == 2
    assert not result.stdout
    assert "Error: Option '--name' requires an argument." in result.stderr


def test_add_unknown_option_remains_click_usage_error(runner):
    result = runner.invoke(pod_cli.cli, ["add", "--bogus"])

    assert result.exit_code == 2
    assert "No such option '--bogus'." in result.output
    assert not result.output.lstrip().startswith("{")


# --- core commands: JSON-first contract --------------------------------------


def _seed_pod(
    name="Alpha",
    category="workspace",
    content="btrfs maintenance note",
    project="pods",
) -> int:
    return db_ops.create_pod(
        pod_name=name, content=content, project=project, category=category
    )


def _json_payload(result) -> dict:
    """Strip prompt echoes (e.g. 'Name: ') so the envelope parses cleanly."""
    return json.loads(result.stdout[result.stdout.index("{") :])


def test_find_json_default(runner):
    _seed_pod(name="Alpha", content="btrfs note")
    _seed_pod(name="Beta", content="hypr config")
    result = invoke(runner, ["find"])
    payload = _json_payload(result)
    assert payload["status"] == 200
    assert isinstance(payload["data"], list)
    assert len(payload["data"]) == 2


def test_pin_unpin_and_list_pinned(runner):
    pod_id = _seed_pod()
    _seed_pod(name="Other")
    assert json.loads(invoke(runner, ["pin", str(pod_id)]).stdout)["data"]["pinned"]
    data = json.loads(invoke(runner, ["find", "--pinned"]).stdout)["data"]
    assert [pod["id"] for pod in data] == [pod_id]
    assert not json.loads(invoke(runner, ["unpin", str(pod_id)]).stdout)["data"]["pinned"]
    assert json.loads(invoke(runner, ["find", "--pinned"]).stdout)["data"] == []


def test_pin_via_rest(runner, client, monkeypatch):
    pod_id = _seed_pod()
    monkeypatch.setattr(cli_transport, "server_reachable", lambda *args: True)

    def request(self, method, path, *, params=None, payload=None):
        response = client.request(method, path, params=params, json=payload)
        assert response.status_code == 200
        return response.status_code, response.json()["data"]

    monkeypatch.setattr(cli_transport.CLITransport, "_request", request)
    result = json.loads(invoke(runner, ["pin", str(pod_id)]).stdout)
    assert result["source"] == "rest"
    assert result["data"]["pinned"]
    assert db_ops.get_pod(pod_id)["pinned"] == 1


def test_find_json_flag_still_accepted(runner):
    _seed_pod()
    result = invoke(runner, ["find", "--json"])
    assert _json_payload(result)["status"] == 200


def test_find_text_opt_out(runner):
    _seed_pod(name="Alpha")
    result = invoke(runner, ["find", "--text"])
    assert "[1] Alpha (workspace, pods)" in result.stdout
    assert "via local DB · server down" in result.stdout
    assert "{" not in result.stdout


def test_find_query_matches_content_via_fts(runner):
    _seed_pod(name="Alpha", content="btrfs maintenance note")
    _seed_pod(name="Beta", content="hypr config")
    result = invoke(runner, ["find", "btrfs", "--text"])
    assert "[1] Alpha (workspace, pods)" in result.stdout
    assert "Beta" not in result.stdout


def test_find_no_results_json(runner):
    result = invoke(runner, ["find"])
    assert _json_payload(result) == {
        "status": 200,
        "source": "local-db",
        "data": [],
    }


def test_find_no_results_text(runner):
    result = invoke(runner, ["find", "--text"])
    assert "No pods found." in result.stdout


def test_find_limit_and_sort(runner):
    _seed_pod(name="Zulu")
    _seed_pod(name="Alpha")
    result = invoke(
        runner,
        ["find", "--sort-by", "pod_name", "--sort-order", "asc", "--limit", "1", "--text"],
    )
    lines = [line for line in result.stdout.splitlines() if line.startswith("[")]
    assert len(lines) == 1
    assert "Alpha" in lines[0]


def test_find_invalid_fts_query_is_json_500(runner):
    _seed_pod()
    result = runner.invoke(pod_cli.cli, ["find", '"'])
    assert result.exit_code == 1
    payload = _json_payload(result)
    assert payload["status"] == 500
    assert payload["error"].startswith("Query failed:")


def test_add_json_default(runner):
    result = invoke(
        runner,
        ["add", "--name", "Note", "--category", "workspace", "--content", "hello"],
    )
    payload = _json_payload(result)
    assert payload["status"] == 201
    assert payload["data"]["pod_name"] == "Note"
    assert payload["data"]["category"] == "workspace"
    assert db_ops.get_pod(payload["data"]["id"])["content"] == "hello"


def test_add_json_flag_compat(runner):
    result = invoke(
        runner,
        ["add", "--name", "N", "--category", "c", "--content", "x", "--json"],
    )
    assert _json_payload(result)["status"] == 201


def test_add_text_mode(runner):
    result = invoke(
        runner, ["add", "--name", "N", "--category", "c", "--content", "x", "--text"]
    )
    assert "Created pod 1." in result.stdout
    assert "{" not in result.stdout


def test_add_prompts_for_missing_fields(runner, monkeypatch):
    from types import SimpleNamespace

    monkeypatch.setattr(pod_cli, "sys", SimpleNamespace(stdin=SimpleNamespace(isatty=lambda: True)))
    result = invoke(runner, ["add"], input="Seeded\nworkspace\nbody text\n\n")
    payload = _json_payload(result)
    assert payload["status"] == 201
    assert payload["data"]["pod_name"] == "Seeded"
    assert json.loads(result.stdout)["status"] == 201
    assert "Name:" in result.stderr


@pytest.mark.parametrize("field", ["name", "category", "content"])
@pytest.mark.parametrize("value", ["", "   "])
@pytest.mark.parametrize("command", ["add", "update"])
def test_required_flags_reject_blank(runner, field, value, command):
    pod_id = _seed_pod()
    if command == "add":
        fields = {"name": "valid", "category": "valid", "content": "valid"}
        fields[field] = value
        args = ["add"] + [part for key, val in fields.items() for part in (f"--{key}", val)]
    else:
        args = ["update", str(pod_id), f"--{field}", value]
    result = runner.invoke(pod_cli.cli, args)
    assert result.exit_code == 2
    assert json.loads(result.stdout)["status"] == 400
    assert db_ops.get_pod(pod_id)["pod_name"] == "Alpha"


def test_non_tty_add_does_not_prompt(runner):
    result = runner.invoke(pod_cli.cli, ["add"], input="should not be read\n")
    assert result.exit_code == 2
    assert json.loads(result.stdout)["status"] == 400
    assert "Name:" not in result.stdout + result.stderr


@pytest.mark.parametrize("extra", [[], ["--name", "changed"]])
def test_update_clears_project_in_local_db(runner, extra):
    pod_id = _seed_pod()
    result = invoke(runner, ["update", str(pod_id), "--project", "", *extra])
    assert json.loads(result.stdout)["data"]["project"] is None
    assert db_ops.get_pod(pod_id)["project"] is None


def test_update_without_fields_does_not_print_from_db(runner, capsys):
    assert db_ops.update_pod(_seed_pod()) is None
    assert capsys.readouterr().out == ""


def test_interactive_update_reports_changes_on_stderr(runner, monkeypatch):
    from types import SimpleNamespace

    pod_id = _seed_pod()
    monkeypatch.setattr(pod_cli, "sys", SimpleNamespace(stdin=SimpleNamespace(isatty=lambda: True)))
    result = invoke(runner, ["update", str(pod_id)], input="New name\n\n\n\n")
    assert json.loads(result.stdout)["data"]["pod_name"] == "New name"
    assert "Name [Alpha]:" in result.stderr
    assert "Alpha" in result.stderr and "New name" in result.stderr


@pytest.mark.parametrize("command", ["add", "update", "delete"])
@pytest.mark.parametrize("exception", [EOFError, KeyboardInterrupt])
@pytest.mark.parametrize("text", [False, True])
def test_interactive_cancellation_is_consistent(runner, monkeypatch, command, exception, text):
    from types import SimpleNamespace
    import click

    pod_id = _seed_pod()
    monkeypatch.setattr(pod_cli, "sys", SimpleNamespace(stdin=SimpleNamespace(isatty=lambda: True)))
    def cancel(*args, **kwargs):
        raise click.Abort() from exception()
    monkeypatch.setattr(click, "confirm" if command == "delete" else "prompt", cancel)
    args = [command] + ([str(pod_id)] if command != "add" else [])
    if text:
        args.append("--text")
    result = runner.invoke(pod_cli.cli, args)
    assert result.exit_code == 2
    if text:
        assert "Error:" in result.stderr
    else:
        assert json.loads(result.stdout)["status"] == 400


@pytest.mark.parametrize("field,input_value", [
    ("Name", "\n"), ("Name", "   \n"), ("Category", "valid\n   \n"),
    ("Content", "valid\nvalid\n   \n"),
])
def test_add_prompt_rejects_whitespace(runner, monkeypatch, field, input_value):
    from types import SimpleNamespace

    monkeypatch.setattr(pod_cli, "sys", SimpleNamespace(stdin=SimpleNamespace(isatty=lambda: True)))
    result = runner.invoke(pod_cli.cli, ["add"], input=input_value)
    assert result.exit_code == 2
    assert field in json.loads(result.stdout)["error"]


@pytest.mark.parametrize("input_value", ["   \n", "\n   \n", "\n\n\n   \n"])
def test_update_prompt_rejects_whitespace(runner, monkeypatch, input_value):
    from types import SimpleNamespace

    pod_id = _seed_pod()
    monkeypatch.setattr(pod_cli, "sys", SimpleNamespace(stdin=SimpleNamespace(isatty=lambda: True)))
    result = runner.invoke(pod_cli.cli, ["update", str(pod_id)], input=input_value)
    assert result.exit_code == 2
    assert json.loads(result.stdout)["status"] == 400
    assert db_ops.get_pod(pod_id)["pod_name"] == "Alpha"


def test_delete_confirmation_uses_stderr(runner, monkeypatch):
    from types import SimpleNamespace

    pod_id = _seed_pod()
    monkeypatch.setattr(pod_cli, "sys", SimpleNamespace(stdin=SimpleNamespace(isatty=lambda: True)))
    result = invoke(runner, ["delete", str(pod_id)], input="y\n")
    assert json.loads(result.stdout)["data"]["deleted"]
    assert "Delete pod" in result.stderr


@pytest.mark.parametrize("interrupt", [False, True])
def test_add_optional_project_cancellation(runner, monkeypatch, interrupt):
    from types import SimpleNamespace
    import click

    monkeypatch.setattr(pod_cli, "sys", SimpleNamespace(stdin=SimpleNamespace(isatty=lambda: True)))
    if interrupt:
        def cancel(*args, **kwargs):
            raise click.Abort() from KeyboardInterrupt()
        monkeypatch.setattr(click, "prompt", cancel)
    result = runner.invoke(pod_cli.cli, ["add", "--name", "n", "--category", "c", "--content", "x"])
    assert result.exit_code == 2
    assert json.loads(result.stdout)["status"] == 400


@pytest.mark.parametrize("extra", [[], ["--content", "changed"]])
def test_cli_project_clear_over_rest(runner, client, monkeypatch, extra):
    pod_id = _seed_pod()
    monkeypatch.setattr(cli_transport, "server_reachable", lambda *args: True)

    def request(self, method, path, *, params=None, payload=None):
        response = client.request(method, path, params=params, json=payload)
        assert response.status_code == 200
        return response.status_code, response.json()["data"]

    monkeypatch.setattr(cli_transport.CLITransport, "_request", request)
    result = invoke(runner, ["update", str(pod_id), "--project", "", *extra])
    body = json.loads(result.stdout)
    assert body["source"] == "rest"
    assert body["data"]["project"] is None
    assert db_ops.get_pod(pod_id)["project"] is None


def test_add_rejects_empty_required_field(runner):
    # blank input re-prompts; EOF (no stdin) is the agent-reachable failure
    result = runner.invoke(pod_cli.cli, ["add"])
    assert result.exit_code == 2
    payload = _json_payload(result)
    assert payload["status"] == 400
    assert payload["source"] == "local-db"
    assert payload["error"] == "Name is required. Pass it as a flag."


def test_add_requires_category(runner):
    result = runner.invoke(pod_cli.cli, ["add", "--name", "X"])
    assert result.exit_code == 2
    assert _json_payload(result) == {
        "status": 400,
        "source": "local-db",
        "error": "Category is required. Pass it as a flag.",
    }


def test_add_requires_content(runner):
    result = runner.invoke(
        pod_cli.cli, ["add", "--name", "X", "--category", "workspace"]
    )
    assert result.exit_code == 2
    assert _json_payload(result) == {
        "status": 400,
        "source": "local-db",
        "error": "Content is required. Pass it as a flag.",
    }


def test_add_full_contract_stores_project(runner):
    result = invoke(
        runner,
        ["add", "--name", "N", "--category", "c", "--content", "x", "--project", "p"],
    )
    payload = _json_payload(result)
    assert payload["status"] == 201
    assert payload["data"]["project"] == "p"
    assert db_ops.get_pod(payload["data"]["id"])["project"] == "p"
    assert db_ops.get_project("p") == {"name": "p", "pod_count": 1}


def test_get_json_found(runner):
    pod_id = _seed_pod(name="Alpha")
    result = invoke(runner, ["get", str(pod_id)])
    payload = _json_payload(result)
    assert payload["status"] == 200
    assert payload["data"]["pod_name"] == "Alpha"


def test_get_text_renders_markdown_without_terminal_links(runner):
    pod_id = _seed_pod(content="**bold text** [unsafe](javascript:alert)")
    result = invoke(runner, ["get", str(pod_id), "--text"])
    assert "bold text" in result.stdout
    assert "**bold text**" not in result.stdout
    assert "\x1b]" not in result.stdout
    result_json = invoke(runner, ["get", str(pod_id)])
    assert json.loads(result_json.stdout)["data"]["content"] == "**bold text** [unsafe](javascript:alert)"


def test_get_missing_returns_404_envelope(runner):
    result = runner.invoke(pod_cli.cli, ["get", "999"])
    assert result.exit_code == 148
    assert _json_payload(result) == {
        "status": 404,
        "source": "local-db",
        "error": "Pod 999 not found.",
    }


def test_get_missing_text_error_goes_to_stderr(runner):
    result = runner.invoke(pod_cli.cli, ["get", "999", "--text"])
    assert result.exit_code == 148
    assert "Error: Pod 999 not found." in result.stderr


def test_update_json(runner):
    pod_id = _seed_pod()
    result = invoke(runner, ["update", str(pod_id), "--content", "updated body"])
    payload = _json_payload(result)
    assert payload["status"] == 200
    assert payload["data"]["content"] == "updated body"


def test_update_missing_returns_404(runner):
    result = runner.invoke(pod_cli.cli, ["update", "999", "--content", "x"])
    assert result.exit_code == 148
    assert _json_payload(result) == {
        "status": 404,
        "source": "local-db",
        "error": "Pod 999 not found.",
    }


def test_update_without_fields_returns_422(runner):
    pod_id = _seed_pod()
    result = runner.invoke(pod_cli.cli, ["update", str(pod_id)])
    assert result.exit_code == 166
    payload = _json_payload(result)
    assert payload["status"] == 422
    assert payload["source"] == "local-db"
    assert payload["error"] == (
        "No fields to update. Pass --name/--category/--project/--content."
    )


def test_update_text_mode(runner):
    pod_id = _seed_pod()
    result = invoke(
        runner, ["update", str(pod_id), "--name", "Renamed", "--text"]
    )
    assert f"Updated pod {pod_id}." in result.stdout


def test_delete_json(runner):
    pod_id = _seed_pod()
    result = invoke(runner, ["delete", str(pod_id), "--yes"])
    assert _json_payload(result) == {
        "status": 200,
        "source": "local-db",
        "data": {"deleted": True, "id": pod_id},
    }


def test_delete_is_soft(runner):
    pod_id = _seed_pod()
    invoke(runner, ["delete", str(pod_id), "--yes"])
    result = runner.invoke(pod_cli.cli, ["get", str(pod_id)])
    assert result.exit_code == 148


def test_delete_missing_returns_404(runner):
    result = runner.invoke(pod_cli.cli, ["delete", "999", "--yes"])
    assert result.exit_code == 148
    assert _json_payload(result) == {
        "status": 404,
        "source": "local-db",
        "error": "Pod 999 not found.",
    }


def test_delete_requires_yes_when_not_a_tty(runner):
    pod_id = _seed_pod()
    result = runner.invoke(pod_cli.cli, ["delete", str(pod_id)])
    assert result.exit_code == 2
    assert _json_payload(result) == {
        "status": 400,
        "source": "local-db",
        "error": "Confirmation required. Re-run with --yes.",
    }


def test_delete_text_mode(runner):
    pod_id = _seed_pod()
    result = invoke(runner, ["delete", str(pod_id), "--yes", "--text"])
    assert f"Deleted pod {pod_id}." in result.stdout
    assert "{" not in result.stdout


def test_projects_lists_formatted_and_plain_with_source(runner):
    _seed_pod(name="Alpha", project="pods")
    db_ops.create_project("empty")

    formatted = invoke(runner, ["projects"])
    assert "Project" in formatted.stdout
    assert "empty" in formatted.stdout
    assert "1 pod" in formatted.stdout
    assert "0 pods" in formatted.stdout
    assert "via local DB · server down" in formatted.stdout
    assert "{" not in formatted.stdout

    plain = invoke(runner, ["projects", "--text"])
    assert "empty\t0" in plain.stdout
    assert "pods\t1" in plain.stdout
    assert "\x1b[" not in plain.stdout


def test_projects_create_returns_pure_json_and_creates_empty_project(runner):
    result = runner.invoke(pod_cli.cli, ["projects", "create", "empty"])

    assert result.exit_code == 0
    payload = json.loads(result.stdout)
    assert payload == {
        "status": 201,
        "source": "local-db",
        "data": {"name": "empty", "pod_count": 0},
    }
    assert "warning: server unreachable, using local DB" in result.stderr
    assert db_ops.get_project("empty") == {"name": "empty", "pod_count": 0}


def test_projects_rename_updates_assigned_pods_and_returns_json(runner):
    pod_id = _seed_pod(project="old")

    result = runner.invoke(pod_cli.cli, ["projects", "rename", "old", "new"])

    assert result.exit_code == 0
    assert json.loads(result.stdout) == {
        "status": 200,
        "source": "local-db",
        "data": {"name": "new", "pod_count": 1},
    }
    assert db_ops.get_pod(pod_id)["project"] == "new"


def test_projects_errors_use_rest_status_exit_mapping(runner):
    db_ops.create_project("taken")

    duplicate = runner.invoke(pod_cli.cli, ["projects", "create", "taken"])
    assert duplicate.exit_code == 153
    assert _json_payload(duplicate) == {
        "status": 409,
        "source": "local-db",
        "error": "Project already exists",
    }

    missing = runner.invoke(pod_cli.cli, ["projects", "rename", "missing", "new"])
    assert missing.exit_code == 148
    assert _json_payload(missing) == {
        "status": 404,
        "source": "local-db",
        "error": "Project missing not found.",
    }


def test_real_process_exit_codes_match_status_mapping(tmp_path):
    db_path = tmp_path / "subprocess-pods.db"
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    migrate.run(connection=conn)
    conn.execute("INSERT INTO projects (name) VALUES ('taken')")
    conn.execute(
        "INSERT INTO pods (pod_name, content, category) VALUES ('existing', 'x', 'c')"
    )
    conn.commit()
    conn.close()

    script = """
import importlib.machinery
import importlib.util
import sys
from pathlib import Path
from db import database
database.DB_PATH = Path(sys.argv[1])
import cli_transport
cli_transport.API_BASE_URL = "http://127.0.0.1:1"
pod_path = Path.cwd() / "pod"
loader = importlib.machinery.SourceFileLoader("pod_cli_subprocess", str(pod_path))
spec = importlib.util.spec_from_loader("pod_cli_subprocess", loader)
module = importlib.util.module_from_spec(spec)
loader.exec_module(module)
module.cli.main(args=sys.argv[2:], prog_name="pod", standalone_mode=True)
"""
    cases = [
        (["get", "999"], 148, 404),
        (["projects", "create", "taken"], 153, 409),
        (["update", "1"], 166, 422),
    ]
    for args, exit_code, status in cases:
        result = subprocess.run(
            [sys.executable, "-c", script, str(db_path), *args],
            cwd=POD_PATH.parent,
            capture_output=True,
            text=True,
            check=False,
        )
        assert result.returncode == exit_code, (args, result.stdout, result.stderr)
        assert json.loads(result.stdout)["status"] == status
