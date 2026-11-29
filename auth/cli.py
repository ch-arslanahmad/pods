"""OAuth management commands for the pod CLI."""

import click

from auth import storage
from auth.core import generate_token, hash_token

ALIASES = {
    "google": "gemini",
    "google gemini": "gemini",
    "claude web": "claude",
    "chatgpt web": "chatgpt",
}


def _client_for(platform: str):
    key = ALIASES.get(platform.strip().lower(), platform.strip().lower())
    conn = storage.get_connection()
    for row in conn.execute("SELECT client_id, client_name FROM as_clients"):
        if key in {row["client_id"].lower(), row["client_name"].lower()}:
            return row
    return None


@click.group()
def oauth():
    """Inspect and manage OAuth clients."""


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


@oauth.command("rotate")
@click.argument("platform")
def rotate(platform):
    """Rotate a client secret and force that platform to reconnect."""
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


@click.command()
@click.argument("platform")
def revoke(platform):
    """Revoke all codes and tokens for a platform."""
    client = _client_for(platform)
    if client is None:
        raise click.ClickException(f"Unknown platform: {platform}")

    if storage.revoke_client(client["client_id"]):
        click.secho(f"Revoked tokens for {client['client_name']}.", fg="green")
    else:
        click.echo(f"No active tokens for {client['client_name']}.")


def register(cli):
    """Add OAuth commands to the root CLI group."""
    cli.add_command(oauth)
    cli.add_command(revoke)
