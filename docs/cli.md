# CLI Output Contract

The core pod commands — `find`, `add`, `get`, `update`, `delete` — are built for
agents first: **JSON by default**, human-readable output only on request, and
errors that follow the same HTTP semantics as the REST API.

## Envelopes

Every core command prints exactly one JSON object on stdout:

```jsonc
// success
{"status": 200, "data": <payload>}

// failure
{"status": 404, "error": "Pod 999 not found."}
```

`data` is the pod object (or list of pod objects) — the same shape REST returns
under `/api/pods`. Nothing else is printed, so `pod ... | jq` always works.

## Status codes

| Status | Meaning                                                       | Exit code |
|--------|---------------------------------------------------------------|-----------|
| `200`  | success (find/get/update/delete/cancel)                       | `0`       |
| `201`  | pod created                                                    | `0`       |
| `400`  | bad request — required field missing, `--yes` not passed       | `2`       |
| `404`  | pod not found (or soft-deleted)                                | `404`     |
| `409`  | reserved for state conflicts                                  | `409`     |
| `422`  | nothing actionable — e.g. `update` with no fields              | `422`     |
| `500`  | database failure (bad FTS syntax, disk)                        | `1`       |

Why exit codes don't map 1:1 to the body's status:

- Process exit codes are `0`–`255`, so `500` clamps to `1`.
- `126`, `127`, and `128+n` are reserved by the shell (exec failure, not found,
  signal deaths). The chosen set never touches that band.
- `400` maps to `2` because `2` is already the CLI-wide "usage error" code that
  Click uses, so scripts that check `!= 0` behave identically.

Click's own usage errors — an unknown flag, a non-integer `pod_id` — still print
Click's text help and exit `2`; that happens before any command code runs.

## Examples

```bash
# find — envelope + exit code
$ pod find "btrfs" --limit 2
{
  "status": 200,
  "data": [
    { "id": 7, "pod_name": "Btrfs config", "category": "workspace", ... }
  ]
}

# get a missing pod — JSON on stdout, exit 404
$ pod get 999; echo "exit=$?"
{
  "status": 404,
  "error": "Pod 999 not found."
}
exit=404

# create — 201 envelope
$ pod add --name "Btrfs config" --category workspace --content "zstd level 3"
{
  "status": 201,
  "data": { "id": 42, "pod_name": "Btrfs config", ... }
}

# update — 422 when there's nothing to change
$ pod update 42; echo "exit=$?"
{
  "status": 422,
  "error": "No fields to update. Pass --name/--category/--project/--content."
}
exit=422

# delete — confirmation guard is a JSON error, not a prompt, when non-interactive
$ pod delete 42
{
  "status": 400,
  "error": "Confirmation required. Re-run with --yes."
}
$ pod delete 42 --yes
{
  "status": 200,
  "data": { "deleted": true, "id": 42 }
}

# broken FTS query — never a traceback
$ pod find '"'
{
  "status": 500,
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

## Interactive prompts

Missing required fields prompt (`pod add` with no flags). With no stdin — the
agent case — the prompt fails immediately as
`{"status": 400, "error": "Name is required. Pass it as a flag."}` with exit
`2` instead of hanging or printing `Aborted!`.

Only the name is required. `category`, `project`, and `content` are optional,
so a pod can be captured with no project in one step; a description or project
must never become a gate on creating a pod.

## Testing

`tests/test_cli.py` pins the whole contract: envelopes, both output modes,
`--json` compatibility, soft-delete visibility, and every documented status/
exit-code pair.