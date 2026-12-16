# CLI Output Contract

Data commands (`find`, `add`, `get`, `update`, `delete`, `pin`, and `unpin`) default to JSON;
use `--text` for human-readable output. Operational commands default to human
output. `status`, `oauth status` (also `oauth list`), `tunnel list`, and
`tunnel status` also accept `--json`.

`pod projects` is a special case: the list is formatted by default,
`pod projects --text` prints plain name/count rows, and the list is never JSON.
`pod projects create` and `pod projects rename` return JSON.

## Envelopes

Data commands and project create/rename print one JSON object on stdout. The
operational commands with `--json` do the same:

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

Click's own usage errors outside `pod add` still print Click's text help and
exit `2`. A missing value for an `add` option follows the data-command contract.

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
| `--json`| Selects JSON for `status`, `oauth status/list`, and `tunnel list/status`. On data commands it is a deprecated no-op, kept for compatibility. Other operational commands do not accept it. |
| `--text`| Human-readable output for data commands: `[id] name (category, project)` lines, `Created pod 42.`, `Deleted pod 42.`. |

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

Use `pod pin <id>` and `pod unpin <id>` to persist a pin, and
`pod find --pinned` to list pinned pods. These commands use the same REST-first
transport and local database fallback as other pod data commands. Pins that
were previously stored only in a browser are not imported automatically.

`pod get <id> --text` renders Markdown for human reading. Terminal hyperlinks
are disabled and control characters are removed from rendered content. JSON
output retains the original content unchanged.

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

## Operational JSON

The four data-bearing operational commands keep human output as their default.
Use `--json` to get one envelope with `status` and `data`:

- `pod status --json` returns server state, source, pod/project counts, tunnel URL, and
  OAuth client status.
- `pod oauth status --json` and its `pod oauth list --json` alias return client
  status rows. JSON keeps the stored expiration timestamp; human output shows
  the date.
- `pod tunnel list --json` returns provider installation and running state.
- `pod tunnel status --json` returns active tunnels. When none are running,
  `data` contains `{"running": false, "tunnels": []}`.
- `pod status` does not infer a listener port when the server is running; it
  shows the configured API URL and source instead.
- `pod tunnel stop` reports stopped providers separately from providers that
  were not running or were not started by Pods. Stop is limited to recorded
  Pods-owned ngrok processes and the recorded Tailscale Funnel port.
- `pod tunnel setup` configures provider credentials or checks readiness; it
  does not start a tunnel. Use `pod tunnel start` to expose the server.
- Provider command forms (`pod tunnel ngrok ...` and
  `pod tunnel tailscale ...`) delegate to the top-level tunnel commands.

All other operational commands stay human-only, including `doctor`, backup and
restore, migration, completion, server management, tunnel start/stop/setup,
provider-specific tunnel commands, and OAuth rotate/revoke.

OAuth mutations require confirmation on an interactive terminal. The prompt
states what will change. In non-interactive use, pass `--yes` to
`pod oauth rotate <platform>` or `pod oauth revoke <platform>`. Rotation replaces
the client secret, deletes pending codes, revokes existing tokens, and requires
the connector to reconnect. Revocation deletes pending codes and revokes the
client's tokens but keeps its registration. Neither mutation accepts `--json`.

## Interactive prompts

On a terminal, `pod add` prompts for missing required fields and an optional
project. Without a terminal it never prompts: missing required fields return a
400 error and exit `2`. Name, category, and content cannot be empty or consist
only of whitespace, whether supplied as flags or at a prompt.

With no update flags, `pod update <id>` prompts on a terminal using the current
values as defaults. Without a terminal it returns 422. Prompts, confirmations,
and interactive update change summaries go to stderr; JSON stdout contains
only the response envelope. Ctrl-C and EOF at a prompt return a 400 error (or
an error on stderr with `--text`).

An omitted `--project` leaves the project unchanged. Use
`pod update <id> --project ""` to clear it to SQL NULL, either alone or with
other flags. REST PATCH accepts an empty string or JSON null to clear `project`;
omitting it leaves the project unchanged. These semantics also apply when the
CLI falls back to the local database.

Name, `category`, and `content` are required; `project` is optional, so a pod
can be captured with no project in one step. Anything beyond those three must
never become a gate on creating a pod.

`pod add --help` lists these requirements, available options, and an example.
For `pod add --name` without a value, JSON mode returns a 400 error envelope
with exit `2`; add `--text` before the incomplete option to get a human error
on stderr.

## Testing

`tests/test_cli.py` pins the CLI contract, including real subprocess checks for
the `404`/`409`/`422` process exit codes, operational JSON, OAuth confirmations,
and `pod add` help and parse errors. `tests/test_cli_transport.py` covers REST
use, SQLite fallback, and the no-retry rule for ambiguous writes.
