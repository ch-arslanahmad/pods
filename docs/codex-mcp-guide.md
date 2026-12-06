# Connect Pods to Codex

Register Pods as a global stdio MCP server so its tools are available across Codex sessions.

## Register Pods

From the repository, add the server using absolute paths to its virtual environment and entry point:

```bash
codex mcp add pods -- /path/to/pods/.venv/bin/python /path/to/pods/server.py
```

This adds the `pods` entry to `~/.codex/config.toml`. Install dependencies first if needed:

```bash
.venv/bin/pip install -r requirements.txt
```

## Verify the connection

```bash
codex mcp list
```

Restart Codex or start a new session. The Pods tools should then be available. The server runs migrations at startup and stores its SQLite database in `db/pods.db`.

## Update or remove the server

If the repository or virtual environment moves, remove and re-add the entry with the new paths:

```bash
codex mcp remove pods
codex mcp add pods -- /new/path/to/pods/.venv/bin/python /new/path/to/pods/server.py
```

To disconnect Pods from Codex:

```bash
codex mcp remove pods
```
