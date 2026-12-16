# Development Guide

How to run, test, and work on the pods MCP server.

## Prerequisites

- Python 3.13+
- Dependencies installed: `pip install -r requirements.txt`

## Running the Server

### stdio mode (for OpenCode / Claude Desktop)

```bash
python3 server.py
```

The MCP server speaks JSON-RPC over stdin/stdout. This is what the AI client
spawns directly.

### HTTP mode (for Claude Web / remote access)

```bash
python3 server.py --http
```

Starts the server on `http://0.0.0.0:8000` with SSE + REST API. Connect Claude
Web at `http://localhost:8000/sse`.
The FastAPI REST layer serves generated OpenAPI at
`http://localhost:8000/api/openapi.json` and interactive docs at
`http://localhost:8000/docs`.

Options:

| Flag       | Default     | Description                           |
|------------|-------------|---------------------------------------|
| `--port`   | `8000`      | Port for HTTP mode                    |
| `--host`   | `0.0.0.0`   | Host for HTTP mode                    |
| `--seed`   | off         | Load seed data from `db/seed.json`    |

### Seed data

```bash
python3 server.py --seed
```

Populates the database with sample data from `db/seed.json`. Use this for
development and testing.

## Running Tests

```bash
python3 -m pytest tests/
```

For the optional browser smoke test, install Python Playwright and its Chromium
browser separately, then start the UI development server on port 5178 and run:

```bash
cd ui
pnpm exec vite --host 127.0.0.1 --port 5178
# In another terminal, from ui:
python tests/browser_smoke.py
```

The smoke test mocks API requests; it does not modify the working database.

## Database Migrations

The database uses sequential migration files in `db/migrations/`. Migrations run
automatically when the server starts (`python3 server.py` or `python3 server.py --http`), and failures abort startup. To run migrations manually:

```bash
./pod migrate
```

New migrations are numbered (e.g. `001_initial_schema.py`, `002_fix_timestamps_and_indexes.py`).

## Known Constraints

- `mcp` is pinned to `<2.0.0`, v2 renamed `FastMCP` to `MCPServer`. Do not
  upgrade until `server.py` has been migrated.
- SQLite backend, no Postgres or vector support yet.
- Soft deletes via `deleted_at` column, never hard-delete rows.

## Git Hooks

Hooks live in `.githooks/` and are enabled once per clone:

```bash
git config core.hooksPath .githooks
```

| Hook         | When          | What it does                                                               |
| ------------ | ------------- | -------------------------------------------------------------------------- |
| `commit-msg` | Before commit | Enforces Conventional Commits                                              |
| `pre-commit` | Before commit | Blocks secrets/runtime artifacts, parses staged Python, runs the full test suite |
| `pre-push`   | Before push   | Runs the full test suite                                                   |
| `post-merge` | After merge   | Reinstalls dependencies when `requirements.txt` changed                    |

`--no-verify` skips hooks. CI is the enforcer for anything that gets past them.
`.gitattributes` normalizes line endings to LF.
