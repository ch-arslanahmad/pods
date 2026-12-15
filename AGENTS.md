---
title: Agent Configuration
description: Single source of truth for repo state and conventions
---

# AGENTS.md, pods repo

**Always load `karpathy-guidelines` first on every session** — this is the primary behavioral instruction set.

This file is the single source of truth for repo state and conventions.

---

## Repo Purpose

MCP-native memory server for AI agents. Organize knowledge by project, session, and category.

**GitHub:** `ch-arslanahmad/pods`

## Current State

**Stage 1 — Local.** SQLite + FTS5, 8 MCP tools + 1 prompt + REST API. Python (`server.py` + `api.py` + `db/` package). stdio + HTTP modes.

```
/
├── server.py              MCP tool definitions, CLI arg parsing
├── api.py                 REST API layer (FastAPI routes + generated OpenAPI)
├── tunnel.py              ngrok tunnel management
├── pod                    CLI entry point (Click, 382 lines)
├── pod.pid                process PID file
├── requirements.txt       Python deps (mcp, pydantic, starlette, uvicorn, click)
├── db/
│   ├── database.py        SQLite connection, schema creation
│   ├── db_operations.py   CRUD operations
│   ├── schema.sql         DDL source of truth (FTS5, triggers)
│   ├── seed.json          Seed data for bootstrapping
│   ├── migrate.py         Migration runner
│   ├── migrations/        Versioned migration files
│   └── pods.db            SQLite database (gitignored)
├── tests/
│   ├── conftest.py        pytest fixtures
│   ├── test_migrations.py Migration tests
│   └── test_backup.py     Backup/restore roundtrip tests
├── PLAN.md                True build plan
├── docs/                  Vision, architecture, gaps, troubleshooting, dev guide
└── .claude/skills/        Repo-local skills
```

## Setup

Full fresh-clone runbook (venv, client registration, verification) lives in the
[`pods-local-setup`](.claude/skills/pods-local-setup/SKILL.md) skill. Install dependencies and verify the server runs:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt   # mcp is pinned <2.0.0
.venv/bin/python server.py --help
```

The database is created and migrated automatically on first boot. See [`docs/troubleshooting.md`](docs/troubleshooting.md) for install/dependency issues and [`docs/development.md`](docs/development.md) for running modes and tests.

## File Status

> [x] = good | [~] = needs work | thin = stub

| Status | Files                                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| [x]    | server.py, api.py, pod, tunnel.py, db/database.py, db/db_operations.py, db/schema.sql, db/migrate.py, db/migrations/, db/seed.json, tests/, requirements.txt |
| [~]    | docs/pods.md (north-star, some gaps), PLAN.md (active), AGENTS.md (updated)                                                    |

## Conventions

- MCP tool naming: `pods_verb` (e.g. `pods_find`, `pods_add`)
- Schema: SQLite with JSON columns for associations, FTS5 for search
- Soft deletes via `deleted_at`, never hard delete
- Comments allowed but kept minimal and meaningful — no noise, no obvious self-explanatory code
- Python stdlib + `mcp` + `pydantic` + `starlette` + `uvicorn`, minimal dependencies
- **Pin `mcp<2.0.0`** — v2 renamed `FastMCP` to `MCPServer`, which breaks existing code. Do not upgrade without migrating server.py
- PRs must contain **multiple small, meaningful commits** — never a single big commit
- Open problems and gaps are tracked in `problems.md` and GitHub issues, not in this file; this file holds only agent instructions and repo conventions

## Key Dev Decisions

- Use `Field()` directly on function params (not a shared model class) so each MCP tool exposes only its own fields in the schema
- Single `pods_fts_au` trigger handles all update types (content change, soft-delete, undelete) via conditional re-insert
- Required fields have no default (Pydantic enforces); optional fields use `= None`
- SQLite parenthesized defaults: `DEFAULT (datetime('now','localtime'))` — SQLite requires parens for function calls
- FTS5 has no UPDATE — must delete then insert
- `updated_at` set by SQL in `update_pod()`/`delete_pod()`, never by trigger (trigger + FTS sync = corruption, see problems.md Bug 3)
- `pods_ping` is intentional and needed: keep it, never remove or flag it as dead code

## Docs Map

Canonical location for each topic — check here before searching the repo:

| Topic | File |
| ----- | ---- |
| Repo state, conventions, dev decisions | `AGENTS.md` (this file) |
| Open/fixed bugs, scalability, AI data pollution | `problems.md` |
| Feature ideas | `features.md` |
| Build plan | `PLAN.md` |
| Running modes, tests, migrations | `docs/development.md` |
| CLI output contract (JSON default, HTTP-mirroring exit codes) | `docs/cli.md` |
| Tunnels (ngrok/tailscale), Claude Web, REST API | `docs/deployment.md` |
| OAuth 2.1 design, specs, and status | `docs/oauth-design.md` |
| Install/dependency issues | `docs/troubleshooting.md` |
| Pydantic/FastMCP learnings | `docs/learning.md` |
| North-star product spec | `docs/pods.md` |

## Skill Activation

| Task                  | Load skill                                 |
| --------------------- | ------------------------------------------ |
| Always load first     | `karpathy-guidelines`                      |
| Building MCP tools    | `mcp-builder`                              |
| Writing tests         | `tdd-workflow`, `python-testing`           |
| Reviewing code        | `coding-standards`                         |
| Git/PR workflow       | `git-workflow`                             |
| Planning complex work | `agentic-engineering`                      |
| Verifying AI output   | `verification-loop`                        |
| Python patterns       | `python-patterns`                          |
| Database work         | `postgres-patterns`, `database-migrations` |

## Feature Ideas

See [features.md](features.md) for proposed features and ideas.

## Environment

- Working directory: `/home/arslan/Desktop/github/pods`
- Platform: Linux
- User: `arslan`
