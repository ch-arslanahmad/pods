# Frontend audit follow-up

Implemented against the audit findings in the current working tree.

## Fixed

- Added the UI TypeScript config files and exempted them from the JSON ignore rule; include these new files with the code change.
- Preserve arbitrary API categories and PATCH only fields that changed, preventing title-only edits from overwriting category/project.
- Warn on unsaved exits, with Save and leave / Discard changes / Keep editing; also guard hard reload/close.
- Keep last successful library data on request failure; display unavailable/error separately from empty, with retry.
- Load metadata independently so an OAuth or tunnel failure does not blank unrelated categories/projects. Integrations now distinguish unavailable status.
- Reconcile successful/failed bulk deletes and moves individually, clear only successful selections, and refresh the active list/counts.
- Removed tag controls and tag-search promises because the REST contract does not persist tags.
- Added workspace-total vs filtered-result counts, corrected search/date copy, and use project counts from the API.
- Added labeled mobile navigation through tablet widths, made GitHub a working link, labeled Settings unavailable, and corrected Overview accessible names.
- Locked the project field during project-scoped creation; added native required/length validation and disabled Create while pending.
- Removed the remote font dependency, kept Nordic semantic surfaces, and added copy controls for tunnel URLs and one-time client secrets.
- Render Markdown preview and clarify when a tunnel action succeeded but its status refresh failed.
- Expanded browser smoke checks for custom-category title-only edit, draft guard, mobile nav, partial delete, and offline-versus-empty.

## Remaining / not claimed as complete

- Filters are still not fully bookmarkable in the URL; project-query stale-response ordering is not guarded.
- The broader workbench redesign is not complete: Overview still has summary tiles, the reader does not yet open in a dedicated reading-first/split layout, and the library remains card/table based.
- Full manual verification is still needed for all 320–768 px widths, browser-history draft blocking, reduced-motion behavior, and screen-reader announcements.
- Apple Safari, live provider/tunnel lifecycle, remote dashboard isolation, and a newly provisioned live connector remain unverified; do not expose the local dashboard to test these casually.
- The production bundle still emits a >500 kB JavaScript chunk warning.

## Verification

- `pnpm --dir ui build` — passed with the now-trackable config; bundle-size warning remains.
- `pnpm --dir ui lint` — passed.
- `pnpm --dir ui typecheck` — passed.
- `ui/tests/browser_smoke.py` — passed against local Vite with mocked API responses, including custom-category preservation, unsaved draft handling, partial bulk delete, and simulated offline state.
- No live account, public tunnel, credential, or database writes were performed.
