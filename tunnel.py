"""Modular tunnel management for remote MCP access (Ngrok, Tailscale).

Supports free and paid tiers:
- ngrok: Free tier uses free static domain or dynamic tunnels
- tailscale: Free Funnel (*.ts.net) per ADR 0003, needs to be enabled

Pods handles OAuth 2.1 internally; tunnels serve purely as transparent HTTPS pipes.
"""

import contextlib
import io
import json
import shutil
import subprocess
import time
import urllib.request
from abc import ABC, abstractmethod
from pathlib import Path

import click
import logging
import tempfile
import os

NGROK_API = "http://localhost:4040/api/tunnels"
NGROK_CONFIG = Path.home() / ".config" / "ngrok" / "ngrok.yml"
NGROK_START_TIMEOUT = 15
TUNNEL_STATE = Path.home() / ".config" / "pods" / "tunnels.json"


def _owned_state() -> dict:
    try:
        return json.loads(TUNNEL_STATE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def _save_owned_state(state: dict) -> None:
    TUNNEL_STATE.parent.mkdir(parents=True, exist_ok=True)
    TUNNEL_STATE.write_text(json.dumps(state), encoding="utf-8")


def _forget_owned(name: str) -> None:
    state = _owned_state()
    state.pop(name, None)
    if state:
        _save_owned_state(state)
    else:
        TUNNEL_STATE.unlink(missing_ok=True)


def _process_start_time(pid: int) -> str | None:
    try:
        # Field 22 is starttime; the comm field may itself contain spaces.
        stat = Path(f"/proc/{pid}/stat").read_text(encoding="utf-8")
        return stat[stat.rfind(")") + 2 :].split()[19]
    except (OSError, IndexError):
        return None


class TunnelProvider(ABC):
    """Abstract base class for tunnel providers."""

    @property
    @abstractmethod
    def name(self) -> str:
        """Name of the tunnel provider."""

    @abstractmethod
    def is_installed(self) -> bool:
        """Check if the tunnel binary is installed."""

    @abstractmethod
    def get_url(self) -> str | None:
        """Retrieve the active public HTTPS URL, or None if not running."""

    @abstractmethod
    def start(self, port: int = 8000) -> str | None:
        """Start the tunnel pointing to local port, returning the public URL."""

    def _clear_state(self) -> None:
        """Remove the persisted tunnel_state.json file if it exists.
        This ensures `pod tunnel status` reflects the real runtime state
        after a stop operation.
        """
        from pathlib import Path
        import logging
        state_path = Path.home() / ".config" / "pods" / "tunnel_state.json"
        try:
            if state_path.is_file():
                state_path.unlink()
        except Exception as exc:
            logging.debug(f"Failed to clear tunnel state file: {exc}")


class NgrokTunnel(TunnelProvider):
    """Ngrok tunnel provider (free or paid, without external OAuth)."""

    DEFAULT_DOMAIN = "glacier-mantra-siren.ngrok-free.dev"

    @property
    def name(self) -> str:
        return "ngrok"

    @property
    def binary(self) -> str:
        found = shutil.which("ngrok")
        if found:
            return found
        local_path = Path.home() / ".local/bin/ngrok"
        if local_path.exists():
            return str(local_path)
        return "ngrok"

    def is_installed(self) -> bool:
        if self.get_url() is not None:
            return True
        return shutil.which("ngrok") is not None or (Path.home() / ".local/bin/ngrok").exists()

    def get_token(self) -> str | None:
        if not NGROK_CONFIG.exists():
            return None
        content = NGROK_CONFIG.read_text(encoding="utf-8")
        if "authtoken:" not in content:
            return None
        token = content.split("authtoken:")[1].strip().split("\n")[0].strip()
        return token if len(token) > 10 else None

    def get_url(self) -> str | None:
        try:
            req = urllib.request.Request(NGROK_API)
            with urllib.request.urlopen(req, timeout=2) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                for t in data.get("tunnels", []):
                    return t.get("public_url")
        except (urllib.error.URLError, json.JSONDecodeError, KeyError, TimeoutError):
            return None
        return None

    def setup(self) -> None:
        """Authenticate ngrok via official CLI."""
        token = click.prompt("Enter ngrok auth token (from dashboard.ngrok.com)")
        if token:
            res = subprocess.run(
                [self.binary, "config", "add-authtoken", token.strip()], check=False
            )
            if res.returncode == 0:
                click.secho(
                    "Auth token configured via 'ngrok config add-authtoken'.",
                    fg="green",
                )
            else:
                click.secho("Failed to configure auth token with ngrok CLI.", fg="red")

    def start(
        self, port: int = 8000, timeout: int = NGROK_START_TIMEOUT
    ) -> str | None:
        if not self.is_installed():
            click.secho(
                "ngrok is not installed. Install: https://ngrok.com/download", fg="red"
            )
            return None

        current = self.get_url()
        if current:
            click.secho(f"ngrok tunnel already running: {current}", fg="yellow")
            return current

        cmd = [self.binary, "http", f"--url={self.DEFAULT_DOMAIN}", str(port)]
        with tempfile.TemporaryFile(mode="w+t", encoding="utf-8") as output:
            try:
                process = subprocess.Popen(
                    cmd,
                    stdout=output,
                    stderr=subprocess.STDOUT,
                    start_new_session=True,
                )
            except OSError as exc:
                click.secho(f"Could not start ngrok: {exc}", fg="red")
                return None

            started_at = time.monotonic()
            deadline = started_at + timeout
            progress_stream = click.get_text_stream("stderr")
            interactive = progress_stream.isatty()
            progress_announced = False
            spinner = "|/-\\"
            while time.monotonic() < deadline:
                url = self.get_url()
                if url:
                    if interactive:
                        click.echo(
                            "\r" + " " * 48 + "\rTunnel is ready.\n",
                            file=progress_stream,
                        )
                    state = _owned_state()
                    state["ngrok"] = {
                        "pid": process.pid,
                        "start_time": _process_start_time(process.pid),
                    }
                    _save_owned_state(state)
                    return url

                return_code = process.poll()
                if return_code is not None:
                    if interactive:
                        click.echo(
                            "\r" + " " * 48 + "\r",
                            nl=False,
                            file=progress_stream,
                        )
                    output.seek(0)
                    details = output.read().strip()
                    message = f"ngrok exited with status {return_code}."
                    if details:
                        message = f"{message}\n{details}"
                    click.secho(message, fg="red")
                    return None

                if interactive:
                    elapsed = time.monotonic() - started_at
                    frame = spinner[int(elapsed * 2) % len(spinner)]
                    click.echo(
                        f"\r{frame} Waiting for ngrok tunnel... {elapsed:.0f}s",
                        nl=False,
                        file=progress_stream,
                    )
                elif not progress_announced:
                    click.echo("Waiting for ngrok tunnel...", err=True)
                    progress_announced = True

                time.sleep(0.5)

            url = self.get_url()
            if url:
                if interactive:
                    click.echo(
                        "\r" + " " * 48 + "\rTunnel is ready.\n",
                        file=progress_stream,
                    )
                state = _owned_state()
                state["ngrok"] = {
                    "pid": process.pid,
                    "start_time": _process_start_time(process.pid),
                }
                _save_owned_state(state)
                return url

            process.terminate()
            try:
                process.wait(timeout=2)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()

            if interactive:
                click.echo(
                    "\r" + " " * 48 + "\r",
                    nl=False,
                    file=progress_stream,
                )
            output.seek(0)
            details = output.read().strip()
            message = f"ngrok did not expose a tunnel within {timeout} seconds."
            if details:
                message = f"{message}\n{details}"
            click.secho(message, fg="red")
        return None

    def stop(self) -> bool:
        owned = _owned_state().get("ngrok")
        if not owned or not owned.get("pid"):
            return False
        pid = int(owned["pid"])
        try:
            cmdline = Path(f"/proc/{pid}/cmdline").read_bytes().replace(b"\0", b" ")
            if (
                b"ngrok" not in cmdline
                or not owned.get("start_time")
                or _process_start_time(pid) != owned["start_time"]
            ):
                _forget_owned("ngrok")
                return False
            os.kill(pid, 15)
        except (OSError, ValueError):
            _forget_owned("ngrok")
            return False
        _forget_owned("ngrok")
        return True


class TailscaleTunnel(TunnelProvider):
    """Tailscale Funnel provider (free, permanent *.ts.net domain, ADR 0003)."""

    @property
    def name(self) -> str:
        return "tailscale"

    @property
    def binary(self) -> str:
        found = shutil.which("tailscale")
        if found:
            return found
        for p in [
            "/usr/bin/tailscale",
            "/usr/local/bin/tailscale",
            str(Path.home() / ".local/bin/tailscale"),
        ]:
            if Path(p).exists():
                return p
        return "tailscale"

    def is_installed(self) -> bool:
        if self.get_url() is not None:
            return True
        return shutil.which("tailscale") is not None or Path(self.binary).exists()

    def is_logged_in(self) -> bool:
        """Check if tailscaled is running and authenticated."""
        if not self.is_installed():
            return False
        res = subprocess.run(
            [self.binary, "status", "--json"],
            capture_output=True,
            text=True,
            check=False,
        )
        if res.returncode != 0:
            return False
        try:
            data = json.loads(res.stdout)
            return data.get("BackendState") == "Running"
        except (json.JSONDecodeError, KeyError):
            return False

    def get_url(self) -> str | None:
        try:
            # Check if serve / funnel is actively serving endpoints
            serve_res = subprocess.run(
                [self.binary, "serve", "status", "--json"],
                capture_output=True,
                text=True,
                check=False,
            )
            if serve_res.returncode == 0 and serve_res.stdout.strip():
                serve_data = json.loads(serve_res.stdout)
                if not serve_data or not (
                    serve_data.get("Web") or serve_data.get("TCP")
                ):
                    return None

                status_res = subprocess.run(
                    [self.binary, "status", "--json"],
                    capture_output=True,
                    text=True,
                    check=False,
                )
                if status_res.returncode == 0:
                    data = json.loads(status_res.stdout)
                    dns = data.get("Self", {}).get("DNSName", "").rstrip(".")
                    if dns:
                        return f"https://{dns}"
        except (json.JSONDecodeError, KeyError, subprocess.SubprocessError):
            return None
        return None

    def start(self, port: int = 8000) -> str | None:
        current = self.get_url()
        if current:
            click.secho(f"Tailscale tunnel already running: {current}", fg="yellow")
            return current
        if not self.is_installed():
            click.secho(
                "tailscale is not installed. Install at: https://tailscale.com/docs/install",
                fg="red",
            )
            return None

        if not self.is_logged_in():
            click.secho(
                "Tailscale is not logged in or running. Run 'tailscale up' first.",
                fg="red",
            )
            return None

        # Stream output directly so Tailscale authorization prompts and links are visible
        subprocess.run(
            [self.binary, "funnel", "--bg", "--yes", str(port)],
            check=False,
        )
        url = self.get_url()
        if url:
            state = _owned_state()
            state["tailscale"] = {"port": port}
            _save_owned_state(state)
        return url

    def setup(self) -> None:
        """Verify Tailscale login and Funnel configuration."""
        if not self.is_installed():
            click.secho(
                "Tailscale is not installed. Install at: https://tailscale.com/docs/install",
                fg="red",
            )
            return
        if not self.is_logged_in():
            click.secho(
                "Tailscale is not logged in. Run: sudo tailscale up", fg="yellow"
            )
            return
        click.secho("Tailscale is installed and logged in.", fg="green")
        click.echo("Tailscale is configured; start the tunnel with 'pod tunnel start tailscale'.")

    def _owned_https_ports(self, backend_port: int) -> list[int]:
        res = subprocess.run(
            [self.binary, "serve", "status", "--json"],
            capture_output=True,
            text=True,
            check=False,
        )
        if res.returncode != 0:
            return []
        try:
            data = json.loads(res.stdout or "{}")
        except json.JSONDecodeError:
            return []
        targets = {f"http://127.0.0.1:{backend_port}", f"http://localhost:{backend_port}"}
        ports: list[int] = []
        for hostport, web in (data.get("Web") or {}).items():
            handlers = (web or {}).get("Handlers") or {}
            proxies = {h.get("Proxy") for h in handlers.values() if isinstance(h, dict)}
            if targets & proxies:
                try:
                    ports.append(int(str(hostport).rsplit(":", 1)[1]))
                except (IndexError, ValueError):
                    continue
        return sorted(set(ports))

    def stop(self) -> bool:
        owned = _owned_state().get("tailscale")
        if not owned or not owned.get("port"):
            return False
        backend_port = int(owned["port"])
        ports = self._owned_https_ports(backend_port)
        if not ports:
            return False
        if len(ports) != 1:
            click.secho(
                "Refusing to stop Tailscale: multiple listeners match the Pods-owned backend port.",
                fg="red",
            )
            return False
        https_port = ports[0]
        res = subprocess.run(
            [self.binary, "funnel", f"--https={https_port}", "off"],
            capture_output=True,
            text=True,
            check=False,
        )
        if res.returncode != 0:
            click.secho(
                f"Failed to stop Pods-owned Tailscale listener: {res.stderr.strip()}",
                fg="red",
            )
            return False
        _forget_owned("tailscale")
        return True


# Registry of available providers
PROVIDERS: dict[str, TunnelProvider] = {
    "ngrok": NgrokTunnel(),
    "tailscale": TailscaleTunnel(),
}


def status() -> dict:
    """Structured status for both providers, without CLI output."""
    providers = []
    for name, provider in PROVIDERS.items():
        url = provider.get_url()
        providers.append(
            {
                "provider": name,
                "installed": provider.is_installed(),
                "running": url is not None,
                "url": url,
            }
        )
    return {"providers": providers}


def control(action: str, provider_name: str, port: int = 8000) -> dict:
    """Start, stop or restart a provider. Returns structured results."""
    provider = PROVIDERS.get(provider_name)
    if provider is None:
        return {
            "provider": provider_name,
            "action": action,
            "ok": False,
            "url": None,
            "error": "Unknown provider",
        }

    output = io.StringIO()
    error = None
    with contextlib.redirect_stdout(output):
        if action == "start":
            url = provider.start(port)
        elif action == "stop":
            provider.stop()
            url = provider.get_url()
        elif action == "restart":
            provider.stop()
            url = provider.start(port)
        else:
            url = None
            error = "Unknown action"

    ok = (url is None if action == "stop" else url is not None) and error is None
    if not ok and error is None:
        error = output.getvalue().strip() or "Tunnel action failed"
    return {
        "provider": provider_name,
        "action": action,
        "ok": ok,
        "url": url if ok else None,
        "error": None if ok else error,
    }


def get_tunnel_url() -> str | None:
    """Return the active tunnel URL across any provider (ngrok, tailscale)."""
    for provider in PROVIDERS.values():
        url = provider.get_url()
        if url:
            return url
    return None


def ngrok_installed() -> bool:
    return PROVIDERS["ngrok"].is_installed()


def has_oauth() -> bool:
    """Return False: tunnel-level OAuth is disabled; pods handles OAuth 2.1 directly."""
    return False


def register(cli):
    """Register tunnel commands with the CLI."""

    @cli.group(invoke_without_command=True)
    @click.pass_context
    def tunnel(ctx):
        """Manage tunnels for remote access (ngrok, tailscale)."""
        if ctx.invoked_subcommand is None:
            click.echo(ctx.get_help())

    @tunnel.command(
        help="Setup provider config: 'pod tunnel setup [ngrok|tailscale]' (default: ngrok)."
    )
    @click.argument(
        "provider",
        type=click.Choice(["ngrok", "tailscale"]),
        required=False,
        default="ngrok",
    )
    def setup(provider: str) -> None:
        selected = PROVIDERS.get(provider)
        if hasattr(selected, "setup"):
            selected.setup()

    @tunnel.command(
        help="Start tunnel: 'pod tunnel start [ngrok|tailscale]' (default: ngrok)."
    )
    @click.argument(
        "provider",
        type=click.Choice(["ngrok", "tailscale"]),
        required=False,
        default="ngrok",
    )
    @click.option(
        "--port",
        type=int,
        default=8000,
        help="Local server port to expose (default: 8000).",
    )
    @click.option(
        "--timeout",
        type=click.IntRange(min=1),
        default=NGROK_START_TIMEOUT,
        show_default=True,
        help="Max seconds to wait for ngrok (no effect on Tailscale).",
    )
    def start(provider: str, port: int, timeout: int) -> None:
        selected = PROVIDERS.get(provider)
        if not selected:
            click.secho(f"Unknown provider: {provider}", fg="red")
            return

        click.echo(f"Starting {provider} tunnel on port {port}...")
        if isinstance(selected, NgrokTunnel):
            url = selected.start(port=port, timeout=timeout)
        else:
            url = selected.start(port=port)
        if url:
            click.secho(f"\nTunnel started: {url}", fg="green")
            click.echo(f"Connector URL: {url}/mcp\n")
        else:
            click.secho(
                "Failed to start tunnel. Check logs or run './pod tunnel status'.",
                fg="red",
            )

    @tunnel.command(
        help="Stop tunnel: 'pod tunnel stop [ngrok|tailscale|all]' (default: all)."
    )
    @click.argument(
        "provider",
        type=click.Choice(["ngrok", "tailscale", "all"]),
        required=False,
        default="all",
    )
    def stop(provider: str) -> None:
        """Stop running tunnel(s)."""
        targets = PROVIDERS.values() if provider == "all" else [PROVIDERS.get(provider)]
        stopped, not_running, failed = [], [], []
        for p in targets:
            if not p:
                continue
            if not p.get_url():
                not_running.append(p.name)
                continue
            if p.stop() and not p.get_url():
                stopped.append(p.name)
            else:
                failed.append(p.name)
        if stopped:
            click.echo(f"Stopped: {', '.join(stopped)}.")
        if not_running:
            click.echo(f"Not running or not started by pods: {', '.join(not_running)}.")
        if failed:
            click.secho(
                f"Still running: {', '.join(failed)}. Check provider logs.",
                fg="red",
            )

    @tunnel.command(name="list")
    @click.option("--json", "as_json", is_flag=True, help="Output providers as JSON.")
    def list_cmd(as_json: bool) -> None:
        """List all supported tunnel providers and their current status."""
        providers = []
        for name, p in PROVIDERS.items():
            url = p.get_url()
            installed = p.is_installed() or (url is not None)
            if installed:
                if isinstance(p, TailscaleTunnel):
                    installation_status = (
                        "installed (logged in)"
                        if p.is_logged_in()
                        else "installed (needs login)"
                    )
                elif isinstance(p, NgrokTunnel):
                    installation_status = (
                        "installed (configured)"
                        if p.get_token()
                        else "installed (no token)"
                    )
                else:
                    installation_status = "installed"
            else:
                installation_status = "not installed"
            providers.append(
                {
                    "name": name,
                    "installed": installed,
                    "status": installation_status,
                    "running": url is not None,
                    "url": url,
                }
            )

        if as_json:
            click.echo(
                json.dumps(
                    {"status": 200, "data": {"providers": providers}},
                    ensure_ascii=False,
                    indent=2,
                )
            )
            return

        click.echo("Tunnel Providers:")
        for provider in providers:
            inst_str = click.style(
                provider["status"],
                fg="green" if provider["installed"] else "bright_black",
            )
            if provider["running"]:
                state_str = click.style(
                    f"running ({provider['url']})", fg="green"
                )
            else:
                state_str = click.style("stopped", fg="yellow")
            click.echo(f"  {provider['name']:<12} [{inst_str}] : {state_str}")

    @tunnel.command()
    @click.option("--json", "as_json", is_flag=True, help="Output status as JSON.")
    def status(as_json: bool) -> None:
        """Show status of active tunnels across all providers."""
        tunnels = []
        for name, p in PROVIDERS.items():
            url = p.get_url()
            if url:
                tunnels.append(
                    {
                        "provider": name,
                        "url": url,
                        "connector_url": f"{url}/mcp",
                        "oauth": "Managed by pods (OAuth 2.1)",
                    }
                )

        if as_json:
            click.echo(
                json.dumps(
                    {
                        "status": 200,
                        "data": {"running": bool(tunnels), "tunnels": tunnels},
                    },
                    ensure_ascii=False,
                    indent=2,
                )
            )
            return

        for item in tunnels:
            click.secho(f"Tunnel [{item['provider']}]: {item['url']}", fg="green")
            click.echo(f"Connector URL: {item['url']}/mcp")
            click.echo("OAuth:          Managed by pods (OAuth 2.1)\n")

        if not tunnels:
            click.secho("No tunnel running.", fg="red")

    def _attach_provider_group(name: str, prov: TunnelProvider) -> None:
        @tunnel.group(
            name=name,
            invoke_without_command=True,
            help=f"Manage {name} tunnel (start, stop, status, setup).",
        )
        @click.pass_context
        def prov_group(ctx):
            if ctx.invoked_subcommand is None:
                url = prov.get_url()
                if url:
                    click.secho(f"{name} tunnel is running: {url}", fg="green")
                    click.echo(f"Connector URL: {url}/mcp")
                else:
                    installed = prov.is_installed()
                    inst_str = (
                        click.style("installed", fg="green")
                        if installed
                        else click.style("not installed", fg="red")
                    )
                    click.echo(f"{name} [{inst_str}] is stopped.")
                    click.echo(f"Run 'pod tunnel {name} start' to start.\n")
                    click.echo(ctx.get_help())

        @prov_group.command(name="start", help=f"Alias for 'pod tunnel start {name}'.")
        @click.option(
            "--port",
            type=int,
            default=8000,
            help="Local server port to expose (default: 8000).",
        )
        @click.option(
            "--timeout",
            type=click.IntRange(min=1),
            default=NGROK_START_TIMEOUT,
            show_default=True,
            help="Max seconds to wait for ngrok (no effect on Tailscale).",
        )
        def p_start(port: int, timeout: int) -> None:
            click.get_current_context().invoke(start, provider=name, port=port, timeout=timeout)

        @prov_group.command(name="stop", help=f"Stop {name} tunnel.")
        def p_stop() -> None:
            click.get_current_context().invoke(stop, provider=name)

        @prov_group.command(name="status", help="Alias for 'pod tunnel status'.")
        @click.option("--json", "as_json", is_flag=True, help="Output status as JSON.")
        def p_status(as_json: bool) -> None:
            click.get_current_context().invoke(status, as_json=as_json)

        @prov_group.command(name="setup", help=f"Setup {name} configuration.")
        def p_setup() -> None:
            if hasattr(prov, "setup"):
                click.get_current_context().invoke(setup, provider=name)

    _attach_provider_group("ngrok", PROVIDERS["ngrok"])
    _attach_provider_group("tailscale", PROVIDERS["tailscale"])
