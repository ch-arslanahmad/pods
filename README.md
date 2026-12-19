# Pods

Cross-platform MCP memory server for AI agents.
Organize knowledge by project, session, and category.

## Setup

Create a venv, install the pinned dependencies, and enable the git hooks:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt   # mcp is pinned <2.0.0
git config core.hooksPath .githooks
```

The database is created and migrated automatically on first boot. The full runbook,
including registering OpenCode, Codex, and Claude Desktop, lives in
[`.claude/skills/pods-local-setup/SKILL.md`](.claude/skills/pods-local-setup/SKILL.md).

## MCP Tools

| Tool                   | Description                                                  |
| ---------------------- | ------------------------------------------------------------ |
| `pods_find`            | Search (FTS5) or list with optional category/project filters |
| `pods_add`             | Store a memory with category, project                        |
| `pods_get`             | Get pod by ID                                                |
| `pods_update`          | Patch pod fields                                             |
| `pods_delete`          | Soft delete                                                  |
| `pods_list_categories` | List distinct categories                                     |
| `pods_list_projects`   | List distinct projects                                       |
| `pods_ping`            | Health check                                                 |

## Project State

| Stage      | Status | Description                                          |
| ---------- | ------ | ---------------------------------------------------- |
| 1 — Local  | Done   | MCP server, SQLite, works with Claude Web + OpenCode |
| 2 — Hosted | Next   | Same server on a public URL, always-on               |

See `PLAN.md` for the full plan and `docs/` for the north-star vision.

## Git Hooks

Hooks are tracked in `.githooks/`. Enable them once after cloning:

```bash
git config core.hooksPath .githooks
```

They check commit messages and staged files, run the full test suite on every
commit and again on push, and reinstall dependencies after merges. See
`docs/development.md` for details.
