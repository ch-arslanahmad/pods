# Pods

Cross-platform MCP memory server for AI agents.
Organize knowledge by project, session, and category.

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

They check commit messages, staged files, tests on push, and dependency changes
after merges. See `docs/development.md` for details.
