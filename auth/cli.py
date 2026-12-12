"""OAuth management commands for the pod CLI."""

import sys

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
Usage: pod oauth rotate <platform>
Platforms: {PLATFORMS}

\b
Effect:
  - new secret is printed once and cannot be recovered
  - pending authorization codes are deleted
  - existing tokens are revoked
  - the connector must reconnect

\b
Example:
  pod oauth rotate claude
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


@click.group(invoke_without_command=True, help=OAUTH_GUIDE)
@click.pass_context
def oauth(ctx):
    if ctx.invoked_subcommand is None:
        click.echo(ctx.get_help())


@oauth.command("status")
def oauth_status():
    """Show connection status for each registered client."""
    rows = storage.get_oauth_status()
    if not rows:
        click.echo("No OAuth clients registered.")
        return

    click.echo(f"{'CLIENT':<10} {'NAME':<16} {'STATUS':<14} EXPIRES")
    for row in rows:
        status = "Connected" if row["connected"] else "Not connected"
        click.echo(
            f"{row['client_id']:<10} {row['client_name']:<16} "
            f"{status:<14} {row['expires_at'] or '-'}"
        )


@oauth.command("rotate", help=ROTATE_GUIDE)
@click.argument("platform", required=False)
@click.pass_context
def rotate(ctx, platform):
    if platform is None:
        click.echo(ctx.get_help())
        return

    client = _client_for(platform)
    if client is None:
        raise click.ClickException(f"Unknown platform: {platform}")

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

    if not yes:
        if not sys.stdin.isatty():
            # agents must opt in explicitly — never a surprise revoke
            click.echo("Error: Confirmation required. Re-run with --yes.", err=True)
            raise SystemExit(2)
        if not click.confirm(
            f"Revoke all tokens for {client['client_name']}?", default=False
        ):
            click.echo("Cancelled.")
            return

    if storage.revoke_client(client["client_id"]):
        click.secho(f"Revoked tokens for {client['client_name']}.", fg="green")
    else:
        click.echo(f"No active tokens for {client['client_name']}.")


def register(cli):
    """Add OAuth commands to the root CLI group."""
    cli.add_command(oauth)
