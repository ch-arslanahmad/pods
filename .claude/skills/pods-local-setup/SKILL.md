---
name: pods-local-setup
description: Sets up the pods MCP memory server locally, from fresh clone to verified tools: venv and pinned dependencies, stdio or HTTP mode, client registration for OpenCode, Codex, and Claude Desktop, and verification. This skill should be used when pods is freshly cloned, when a client shows no pods tools, or when the server fails to start locally.
---

# Pods Local Setup

One ordered path from clone to verified tools. Run every command from the repo root.

## 1. Clone and create the venv

Requires Python 3.13+.

```bash
git clone <repo-url> pods && cd pods
python3 -m venv .venv
```

## 2. Install pinned dependencies

```bash
.venv/bin/pip install -r requirements.txt
```

`mcp` is pinned below 2.0.0; v2 breaks `server.py`.

## 3. Smoke test the entry point

```bash
.venv/bin/python server.py --help
```

Expected: a usage line plus `--http`, `--seed`, `--port`, `--host`.

## 4. Database and migrations (automatic)

No setup step: first boot creates `db/pods.db` and runs pending migrations before serving. A failed migration aborts startup.

```bash
./pod migrate                     # migrate without starting the server
.venv/bin/python server.py --seed # optional sample data from db/seed.json
```

Back up before experiments: `./pod backup`, restore with `./pod restore --path <file>`.

## 5. Run the server

**stdio mode** (the client spawns this itself):

```bash
.venv/bin/python server.py        # idles, speaking JSON-RPC on stdin/stdout
```

**HTTP mode** (REST API, MCP SSE, and the web UI on one port):

```bash
.venv/bin/python server.py --http          # foreground, listens on 0.0.0.0:8000
```

Or let the CLI manage it:

```bash
./pod server start            # HTTP mode, keeps running in the background
./pod status                  # shows PID, port, and pod count
./pod server stop             # or: ./pod server restart
```

Use `./pod install` to add the `pod` command shortcut. It can optionally install
the HTTP server as a system service. During service setup, configure a tunnel if
needed, then choose whether the configured tunnel should start and stop with
the service. `./pod uninstall` interactively removes the service and/or command
shortcut; it leaves the database and tunnel credentials in place.

Also `--port` (default 8000) and `--host` (default 0.0.0.0). If the UI is missing the server warns; build once: `cd ui && pnpm install && pnpm build`.

## 6. Register a client

Replace `/abs/path/to/pods` with this repo's absolute path.

### OpenCode

In `~/.config/opencode/opencode.jsonc`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "pods": {
      "type": "local",
      "command": ["/abs/path/to/pods/.venv/bin/python", "/abs/path/to/pods/server.py"],
      "enabled": true
    }
  }
}
```

Start a new session after editing.

### Codex

```bash
codex mcp add pods -- /abs/path/to/pods/.venv/bin/python /abs/path/to/pods/server.py
codex mcp list        # verify the entry
```

If the repo or venv moves: `codex mcp remove pods`, then re-add with the new paths.

### Claude Desktop

In the user config (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS, `~/.config/Claude/claude_desktop_config.json` on Linux):

```json
{
  "mcpServers": {
    "pods": {
      "command": "/abs/path/to/pods/.venv/bin/python",
      "args": ["/abs/path/to/pods/server.py"]
    }
  }
}
```

Restart Claude Desktop after editing; merge into an existing `mcpServers` object.

## 7. Verify

```bash
./pod doctor                       # checks the pod symlink, the venv, and server.py
./pod add --name "setup check" --category workspace --content "setup check pod"
./pod find "setup check"           # JSON by default, so it pipes to jq
```

`pod add` requires name, category, and content; `project` is optional. A fresh clone without the `pod` symlink gets a symlink issue from `pod doctor` (remedy: `./pod install`); `./pod` from the repo root works without it.

Then in the client: `pods_ping`, and `pods_find` should return the check pod. If no pods tools appear, recheck the step 6 paths and restart the session.

## 8. Enable git hooks (once per clone)

```bash
git config core.hooksPath .githooks
```

They enforce Conventional Commits, block secrets and runtime artifacts, and run the full suite on push.

## Common startup failures

| Symptom | Cause | Fix |
| --- | --- | --- |
| `ModuleNotFoundError: No module named 'pydantic'` | Dependencies not installed in the active environment | `.venv/bin/pip install -r requirements.txt` |
| `No module named 'mcp.server.fastmcp'` | `mcp` 2.x installed | `.venv/bin/pip install "mcp<2.0.0"` |
| Imports resolve, wrong packages load | Server run with a different interpreter than the install | Always use `.venv/bin/python`; check with `which python3` |
| Port 8000 already in use | Another process holds the port | `server.py --http --port 9000` or `./pod server start --port 9000` |
| `table pods_fts has no column named category` | FTS table created before `category`/`project` columns existed | `sqlite3 db/pods.db "DROP TABLE IF EXISTS pods_fts;"` then `sqlite3 db/pods.db < db/schema.sql`, then `./pod migrate` |
| `database disk image is malformed` on delete or update | Trigger plus FTS sync bug, fixed in migration 004 | `./pod migrate` |
| `migration failed: ...` on stderr, exit 1 | A pending migration aborted startup | Read the error, fix the cause, rerun `./pod migrate` |

## Where things live

| Path | What |
| --- | --- |
| `server.py` | MCP entry point and CLI arg parsing |
| `pod` | Click CLI (add, find, doctor, migrate, backup, server, tunnel, ...) |
| `db/pods.db` | SQLite database, auto-created on first boot |
| `db/migrations/` | Sequential migrations, auto-run at startup |
| `db/seed.json` | Sample data for `--seed` |

## Going deeper

- `docs/development.md`: run modes, tests, migration rules
- `docs/cli.md`: CLI output contract (JSON default, HTTP-mirroring exit codes)
- `docs/deployment.md`: HTTP mode, tunnels, remote clients
- `docs/troubleshooting.md`: the full list of errors and fixes
- `AGENTS.md`: repo conventions and dev decisions
