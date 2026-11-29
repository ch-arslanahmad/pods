"""Functional tests for the `pod` CLI (Click) — happy paths, exit codes, errors."""

import hashlib
import importlib.machinery
import importlib.util
import sqlite3
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from click.testing import CliRunner

import tunnel
from db import database, migrate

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
    # keep `status`/`restore` hermetic: no real PID file, no tunnel probing
    monkeypatch.setattr(pod_cli, "PID_FILE", tmp_path / "pod.pid")
    monkeypatch.setattr(tunnel, "get_tunnel_url", lambda: None)

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    migrate.run(connection=conn)
    conn.close()
    return CliRunner()


def invoke(runner, args):
    result = runner.invoke(pod_cli.cli, args)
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
    assert "Server:" in result.output


def test_doctor(runner):
    result = invoke(runner, ["doctor"])
    # exit 0 either way — doctor reports issues instead of failing
    assert "All checks passed!" in result.output or "Issues found:" in result.output


def test_server_stop_without_server(runner):
    result = invoke(runner, ["server", "stop"])
    assert "No server is running." in result.output


def test_version(runner):
    result = invoke(runner, ["--version"])
    assert "pod, version" in result.output


# --- OAuth CLI --------------------------------------------------------------


def test_oauth_status_lists_clients(runner):
    result = invoke(runner, ["oauth", "status"])
    assert "claude" in result.output
    assert "Claude Web" in result.output
    assert "Not connected" in result.output


def test_oauth_without_subcommand_shows_guide(runner):
    result = invoke(runner, ["oauth"])
    assert "pod oauth status" in result.output
    assert "pod oauth rotate claude" in result.output
    assert "pod revoke chatgpt" in result.output
    assert "claude, chatgpt, gemini" in result.output


def test_rotate_without_platform_shows_guide(runner):
    result = invoke(runner, ["oauth", "rotate"])
    assert "Usage: pod oauth rotate <platform>" in result.output
    assert "claude, chatgpt, gemini" in result.output
    assert "printed once" in result.output
    assert "reconnect" in result.output


def test_revoke_without_platform_shows_guide(runner):
    result = invoke(runner, ["revoke"])
    assert "Usage: pod revoke <platform>" in result.output
    assert "claude, chatgpt, gemini" in result.output
    assert "codes and tokens" in result.output


def test_revoke_client_clears_tokens_and_codes(runner):
    _seed_oauth_state()
    result = invoke(runner, ["revoke", "claude"])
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

    result = invoke(runner, ["oauth", "rotate", "claude"])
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
    result = runner.invoke(pod_cli.cli, ["revoke", "nope"])
    assert result.exit_code != 0
    assert "Unknown platform" in result.output


def test_rotate_unknown_platform_fails(runner):
    result = runner.invoke(pod_cli.cli, ["oauth", "rotate", "nope"])
    assert result.exit_code != 0
    assert "Unknown platform" in result.output
