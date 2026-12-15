# CLI Output Contract

Pod data commands (`find`, `add`, `get`, `update`, and `delete`) are built for
agents first: **JSON by default**, human-readable output only on request, and
errors that follow the same HTTP semantics as the REST API. `pod projects` is
formatted by default; `pod projects --text` is a plain name/count list, while
`pod projects create` and `pod projects rename` return JSON.

## Envelopes

In non-interactive JSON mode, data commands and project create/rename print one
JSON object on stdout:

```jsonc
// success
{"status": 200, "source": "rest", "data": <payload>}

// failure
{"status": 404, "source": "local-db", "error": "Pod 999 not found."}
```

`source` is `rest` when the HTTP server handled the command and `local-db` when
the CLI used its SQLite fallback. `data` is the pod object (or list of pod
objects) — the same shape REST returns under `/api/pods`. Fallback warnings go
to stderr, so JSON stdout remains one parseable envelope.

## Status codes

| Status | Meaning                                                       | Exit code |
|--------|---------------------------------------------------------------|-----------|
| `200`  | success (find/get/update/delete/cancel)                       | `0`       |
| `201`  | pod or project created                                         | `0`       |
| `400`  | bad request — required field missing, `--yes` not passed       | `2`       |
| `404`  | pod or project not found (or pod soft-deleted)                  | `148`     |
| `409`  | duplicate project / state conflict                              | `153`     |
| `422`  | nothing actionable — e.g. `update` with no fields              | `166`     |
| `500`  | database failure (bad FTS syntax, disk)                        | `1`       |

Why exit codes don't map 1:1 to the body's status:

- Process exit codes are `0`–`255`, so `500` clamps to `1`.
- The requested REST-style mapping uses the HTTP status modulo 256 for `404`,
  `409`, and `422`: `148`, `153`, and `166`.
- `400` maps to `2` because `2` is already the CLI-wide "usage error" code that
  Click uses, so scripts that check `!= 0` behave identically.

These mapped codes overlap the shell's conventional `128+n` signal-exit range.
When distinguishing a CLI error from a signal is important, inspect the JSON
`status` field as well as the process exit code.

Click's own usage errors — an unknown flag, a non-integer `pod_id` — still print
Click's text help and exit `2`; that happens before any command code runs.

## Examples

```bash
# find, using the REST API when it is available
$ pod find "btrfs" --limit 2
{
  "status": 200,
  "source": "rest",
  "data": [
    { "id": 7, "pod_name": "Btrfs config", "category": "workspace", ... }
  ]
}

# get a missing pod — JSON on stdout, exit 148
$ pod get 999; echo "exit=$?"
{
  "status": 404,
  "source": "local-db",
  "error": "Pod 999 not found."
}
exit=148

# create — 201 envelope
$ pod add --name "Btrfs config" --category workspace --content "zstd level 3"
{
  "status": 201,
  "source": "rest",
  "data": { "id": 42, "pod_name": "Btrfs config", ... }
}

# update — 422 when there's nothing to change
$ pod update 42; echo "exit=$?"
{
  "status": 422,
  "source": "local-db",
  "error": "No fields to update. Pass --name/--category/--project/--content."
}
exit=166

# delete — confirmation guard is a JSON error, not a prompt, when non-interactive
$ pod delete 42
{
  "status": 400,
  "source": "local-db",
  "error": "Confirmation required. Re-run with --yes."
}
$ pod delete 42 --yes
{
  "status": 200,
  "source": "rest",
  "data": { "deleted": true, "id": 42 }
}

# broken FTS query — never a traceback
$ pod find '"'
{
  "status": 500,
  "source": "local-db",
  "error": "Query failed: fts5: syntax error near ..."
}
```

## Flags

| Flag    | Effect                                                        |
|---------|---------------------------------------------------------------|
| `--json`| Deprecated no-op. JSON is the default now; kept so existing agent invocations don't break. |
| `--text`| Human-readable output: `[id] name (category, project)` lines, `Created pod 42.`, `Deleted pod 42.`. |

In `--text` mode errors go to **stderr** as `Error: <message>` (Unix
convention), while in JSON mode they go to **stdout** so the envelope is always
the only thing to parse.

## Projects and transport

`pod projects` lists projects with active pod counts, including empty projects.
`--text` prints tab-separated project names and counts, followed by the source
indicator. Create and rename commands return JSON:

```bash
pod projects
pod projects --text
pod projects create "new project"
pod projects rename "old project" "new project"
```

Pod data and project commands first probe `http://localhost:8000/api/ping` and
use the REST API when it responds. If the server is unreachable, they use the
local SQLite database and print
`warning: server unreachable, using local DB` to stderr. Human-readable output
shows `via REST · localhost:8000` or `via local DB · server down`; `pod status`
shows the same choice in its `Source` row. A returned HTTP error never triggers
fallback. If a write loses its connection after sending the request, the CLI
does not retry it in SQLite because the server may already have applied it.

The project-list API keeps its existing string-valued `items` and adds a
`counts` mapping. Project names are exact and case-sensitive. A rename to an
existing name returns `409`; it does not merge projects.

## Interactive prompts

Missing required fields prompt (`pod add` with no flags). With no stdin, the
prompt fails with exit `2` instead of hanging or printing `Aborted!`. Its
`source` field is `rest` or `local-db`, depending on whether the server answered
the initial probe. Interactive prompts can write prompt text to stdout before
the JSON error; pass required fields as flags when piping the output.

Name, `category`, and `content` are required; `project` is optional, so a pod
can be captured with no project in one step. Anything beyond those three must
never become a gate on creating a pod.

## Testing

`tests/test_cli.py` pins the CLI contract, including real subprocess checks for
the `404`/`409`/`422` process exit codes. `tests/test_cli_transport.py` covers
REST use, SQLite fallback, and the no-retry rule for ambiguous writes.
