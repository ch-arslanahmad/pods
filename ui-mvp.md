# UI MVP

Scope record for the Pods UI, built in phases. Each phase has a verifiable
outcome; start the next phase only after the previous one is in daily use.

Profile options were chosen with the user before implementation: Nordic Light
palette, Editorial precision type system, serif titles off, compact density.
These values live in the UI's checked-in theme config/tokens before screens are
written. Dark mode is required.

## Constraints

- Single owner, local-only. The UI has no login, no multi-user roles, and no UI
  auth gate.
- The REST API is unauthenticated, so the UI stays on localhost. Do not expose
  the UI through a tunnel; tunnel controls manage the server's HTTPS pipe.
- UI primitives are Tailwind v4 + shadcn/ui Base UI only. Do not use Radix.
- Keep work local on `feat/web-ui` until the user says the design is finalized.
- Secrets are shown once at setup and never displayed again.

## Phase 1 — current

Goal: see and manage existing pods, connection status, and tunnel status without
the CLI.

### Status (2026-11-29)

Built: all Phase 1 routes; real REST wiring through the Vite `/api` proxy; FTS
search with category/project/time filters; grid/table views; limit/offset
pagination; pod create/edit/discard/soft-delete with confirmation and
validation; read-only Connections; Tunnel start/restart/stop; hidden
`/showcase`; dark mode; header counts and health badge.

Verified: `npm run lint && npm run build`; browser pass over every route, FTS
search, filters, pagination, CRUD, delete cancel/confirm, tunnel POST, palette
persistence, and zero console errors. Migration reports for the 13 UI
primitives live in `.migration/`.

Remaining in Phase 1: none for the scope above. Later phases still own the
setup wizard, file upload/import, settings, backup/migrations, and revoke/
rotate buttons.

### Pages

| Route | Contents |
|---|---|
| `/` | Redirect to `/pods`. |
| Shell | Header counts (pods / categories / connections), server health badge, dark mode toggle, top nav with **Pods**, **Connections**, and **Tunnel**. Add a sidebar only if the top nav cannot hold the routes. |
| `/pods` | Table/card toggle. Both views show name, category, project, updated, content snippet. Search uses the existing FTS index; category and project filters combine with search; pagination uses limit/offset. Row or card click opens `/pods/:id`. Edit changes name, content, category, project — name required, max 200 chars; content non-empty. Soft-delete asks for confirmation. |
| `/pods/:id` | Full content, category, project, created/updated timestamps, inline edit, delete confirmation. |
| `/connections` | Three rows: `claude`, `chatgpt`, `gemini`. Columns: connected state, connected time, last used, token expiry. Read-only. Below the table show `pod oauth status`, `pod oauth revoke <platform>`, and `pod oauth rotate <platform>` as the CLI path for actions. |
| `/tunnel` | Tailscale and ngrok status (installed/running/URL) with Start/Restart/Stop buttons. Actions call the tunnel API; no UI auth gate. |
| `/showcase` | Hidden route with mock states for development. Never linked from nav; never used as app data. |

### Data

Real local REST API through a Vite dev proxy. The proxy forwards `/api` to
`PODS_API_TARGET` (default `http://127.0.0.1:8000`). The table and filters use
`/api/pods`, `/api/categories`, and `/api/projects`; the health badge and the
header counts use `/api/ping` plus those list endpoints. Connections uses
`/api/oauth/status`, which returns connected state, connected time, last used,
and expiry per platform — no tokens, secrets, authorization codes, or PKCE
values. Tunnel uses `/api/tunnel` and `POST /api/tunnel/{action}` with
`start`, `stop`, or `restart`. The UI must not read the `as_*` tables directly.
No seed data in app screens; mocks live only in `/showcase`. No new pod
endpoints.

### Done when

1. From opening the UI, any pod can be found by keyword and read in full in
   under 10 seconds, in either table or card view.
2. A pod can be edited or soft-deleted without the CLI.
3. Connector status and last-used time are visible for all three platforms.
4. Tunnel status and Start/Restart/Stop actions work for Tailscale and ngrok.
5. Dark mode toggle and hidden `/showcase` work without affecting app data.
6. The whole UI runs at one local URL, with no login, no seed data, and no
   secret values shown.

### Deferred to later phases

Setup wizard, file upload, settings, migrations/backup, revoke/rotate buttons,
mocked auth, agents.

## Phase 2 — later (decision pending)

Goal: set up and configure Pods from the UI.

### Candidate scope

Owner password generation/set, client secrets with copyable connector
instructions, server mode, config values, revoke/rotate.
Client secrets and the owner password are shown once and never again; the
server stores only hashes.

The config mechanism is not chosen yet. `pod config` commands are planned but
not implemented, so the decision must name where settings are stored.

### Pending decision: UI wizard vs skill + config

| Option | Tradeoff |
|---|---|
| GUI setup wizard | Good for a visual one-time walkthrough. Costs screens and state handling for a rare task. |
| Repo-local skill + versioned config | Setup already has a CLI; an agent can run it and record choices in config. UI then only displays the resulting state. Best if setup is mainly AI-assisted. |

Decision rule: if setup is an AI-assisted flow, prefer the skill + config path;
if a human-only path is required, build the wizard. Pick one before building
this phase. Acceptance criteria are set after the decision.

## Phase 3 — later

Goal: turn uploaded files into pod memory, text only.

### Scope

Drag/drop or pick `.txt`, `.md`, `.pdf`, `.docx`. Extract text, preview it,
then dry-run → review → commit. Default chunking is one pod per file;
splitting is opt-in and shows chunk boundaries before commit. Default
name/category/project come from the file name and the user's selection.
Secret/PII scrub is off by default and enabled per import. Result: per-file
status, failure reason, retry action, and an import history.

Only extracted text becomes pod content. No raw file blobs are stored.

### Done when

An uploaded file becomes searchable pods with visible metadata, failures are
listed per file with a retry action, and raw file bytes are never stored.
