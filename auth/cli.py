"""OAuth management commands for the pod CLI."""

import json
import sqlite3
import sys
from datetime import datetime

import click

from auth import storage
from auth.core import generate_token, hash_token

ALIASES = {
    "google": "gemini",
    "google gemini": "gemini",
    "claude web": "claude",
    "chatgpt web": "chatgpt",
}

PLATFORMS = "claude, chatgpt, gemini"

OAUTH_GUIDE = f"""Inspect and manage OAuth clients.

\b
Platforms: {PLATFORMS}
Aliases: google -> gemini, 'claude web' -> claude, 'chatgpt web' -> chatgpt

\b
Examples:
  pod oauth status
  pod oauth rotate claude
  pod oauth revoke chatgpt
"""

ROTATE_GUIDE = f"""Rotate a client secret and force that platform to reconnect.

\b
Usage: pod oauth rotate [--yes] <platform>
Platforms: {PLATFORMS}

\b
Effect:
  - new secret is printed once and cannot be recovered
  - pending authorization codes are deleted
  - existing tokens are revoked
  - the connector must reconnect

\b
Example:
  pod oauth rotate claude --yes
"""

REVOKE_GUIDE = f"""Revoke all codes and tokens for a platform.

\b
Usage: pod oauth revoke [--yes] <platform>
Platforms: {PLATFORMS}

\b
Effect:
  - pending authorization codes are deleted
  - all tokens for the client are revoked
  - the client registration stays; the connector must reconnect

\b
Example:
  pod oauth revoke chatgpt --yes
"""


def _client_for(platform: str):
    key = ALIASES.get(platform.strip().lower(), platform.strip().lower())
    conn = storage.get_connection()
    for row in conn.execute("SELECT client_id, client_name FROM as_clients"):
        if key in {row["client_id"].lower(), row["client_name"].lower()}:
            return row
    return None


def _format_expiry(value: str | None) -> str:
    if not value:
        return "-"
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).date().isoformat()
    except ValueError:
        return value


def _emit_json(status: int, *, data=None, error: str | None = None) -> None:
    payload = {"status": status}
    if error is not None:
        payload["error"] = error
    else:
        payload["data"] = data
    click.echo(json.dumps(payload, ensure_ascii=False, indent=2))


def _confirm_mutation(yes: bool, prompt: str) -> bool:
    if yes:
        return True
    if not sys.stdin.isatty():
        click.echo("Error: Confirmation required. Re-run with --yes.", err=True)
        raise SystemExit(2)
    if not click.confirm(prompt, default=False):
        click.echo("Cancelled.")
        return False
    return True


@click.group(invoke_without_command=True, help=OAUTH_GUIDE)
@click.pass_context
def oauth(ctx):
    if ctx.invoked_subcommand is None:
        click.echo(ctx.get_help())


@oauth.command("status")
@click.option("--json", "as_json", is_flag=True, help="Output JSON.")
def oauth_status(as_json):
    """Show connection status for each registered client."""
    try:
        rows = storage.get_oauth_status()
    except sqlite3.Error as error:
        if as_json:
            _emit_json(500, error=str(error))
            raise SystemExit(1) from error
        raise click.ClickException(f"OAuth status failed: {error}") from error

    if as_json:
        _emit_json(200, data=rows)
        return

    if not rows:
        click.echo("No OAuth clients registered.")
        return

    client_width = max(10, max(len(row["client_id"]) for row in rows))
    name_width = max(16, max(len(row["client_name"]) for row in rows))
    header = " ".join(
        (
            click.style("CLIENT".ljust(client_width), bold=True),
            click.style("NAME".ljust(name_width), bold=True),
            click.style("STATUS".ljust(14), bold=True),
            click.style("EXPIRES", bold=True),
        )
    )
    click.echo(header)
    for row in rows:
        status = "Connected" if row["connected"] else "Not connected"
        status_color = "green" if row["connected"] else "yellow"
        client_id = click.style(row["client_id"].ljust(client_width), fg="cyan")
        client_name = click.style(row["client_name"].ljust(name_width), fg="blue")
        status = click.style(status.ljust(14), fg=status_color)
        click.echo(
            f"{client_id} {client_name} {status} "
            f"{_format_expiry(row['expires_at'])}"
        )


oauth.add_command(oauth.commands["status"], name="list")


@oauth.command("rotate", help=ROTATE_GUIDE)
@click.argument("platform", required=False)
@click.option("--yes", is_flag=True, help="Rotate without confirmation.")
@click.pass_context
def rotate(ctx, platform, yes):
    if platform is None:
        click.echo(ctx.get_help())
        return

    client = _client_for(platform)
    if client is None:
        raise click.ClickException(f"Unknown platform: {platform}")

    prompt = (
        f"Rotating {client['client_name']} will replace its secret, delete pending "
        "codes, revoke existing tokens, and require the connector to reconnect. Continue?"
    )
    if not _confirm_mutation(yes, prompt):
        return

    secret = generate_token()
    if not storage.rotate_client_secret(client["client_id"], hash_token(secret)):
        raise click.ClickException(f"Could not rotate {client['client_name']}.")

    click.secho("Copy this client secret now; it is shown once:", fg="yellow")
    click.echo(secret)
    click.echo(f"client_id: {client['client_id']}")
    click.echo("Existing codes and tokens were revoked; reconnect the connector.")


@oauth.command("revoke", help=REVOKE_GUIDE)
@click.argument("platform", required=False)
@click.option("--yes", is_flag=True, help="Revoke without confirmation.")
@click.pass_context
def revoke(ctx, platform, yes):
    if platform is None:
        click.echo(ctx.get_help())
        return

    client = _client_for(platform)
    if client is None:
        raise click.ClickException(f"Unknown platform: {platform}")

    prompt = (
        f"Revoking {client['client_name']} will delete pending codes and revoke all "
        "tokens. The client registration will remain, and the connector must reconnect. "
        "Continue?"
    )
    if not _confirm_mutation(yes, prompt):
        return

    if storage.revoke_client(client["client_id"]):
        click.secho(f"Revoked tokens for {client['client_name']}.", fg="green")
    else:
        click.echo(f"No active tokens for {client['client_name']}.")


def register(cli):
    """Add OAuth commands to the root CLI group."""
    cli.add_command(oauth)
