# project

2026-11-29 — whole-project migration to `base-nova`; final `npm run lint && npm run build` passed, browser checks passed.

## Changed

- `ui/components.json:3` — style flipped from `radix-*` to `base-nova`; shadcn now resolves Base UI variants.
- `ui/package.json` / `ui/package-lock.json` — npm is canonical (`packageManager: npm@11.20.0`); `@base-ui/react` installed; stale pnpm lock/workspace files removed.
- Converted wrappers: `badge`, `button`, `checkbox`, `dialog`, `dropdown-menu`, `input`, `label`, `select`, `toggle`, `toggle-group`. `card`, `table`, and `textarea` had no Radix dependency and were left alone.
- App sweep: `asChild` call sites in dialog, dropdown, select, and button compositions were moved to `render`. `pod-actions-menu.tsx` was corrected to avoid nested buttons. Route/API wiring added `react-router-dom` and the `/api` Vite proxy; no Radix was introduced.
- Whole-tree leftover scan: `grep -rn "radix-ui\|@radix-ui" ui/src` returns no matches.
- Per-component reports written for all 13 primitives in `ui/src/components/ui`.

## Left alone

Non-Radix shadcn wrappers (`card`, `table`, `textarea`), non-Radix libraries (cmdk/vaul/sonner are not installed here), REST/MCP backend code, and all scratch/reference files.

## Behavior changes

Base UI composition uses `render` instead of `asChild`; dialog uses Backdrop/Popup; select/menu positioning uses Positioner. Flagged deltas were verified by hand (focus return, keyboard navigation, typeahead, menu close behavior) rather than silently patched.

## Verify by hand

Final pass covered `/`, `/overview`, `/projects`, `/pods`, `/pods/:id`, `/connections`, `/tunnel`, `/showcase`; dark mode; FTS search; filters; pagination; CRUD; soft-delete confirmation; and tunnel action POST. `npm run lint && npm run build` is clean.

Derived status: **0 wrappers remain on Radix**.
