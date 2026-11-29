# toggle

2026-11-29 — golden pair (`base-nova`) replayed with project tokens; clean.

## Changed

- `ui/src/components/ui/toggle.tsx:1-3` — added `"use client"` and replaced Radix Toggle with `@base-ui/react/toggle`.
- `ui/src/components/ui/toggle.tsx:29-38` — `TogglePrimitive.Root` became `TogglePrimitive` with `TogglePrimitive.Props`.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/toggle.tsx` returns no matches.

## Left alone

`toggleVariants`, icon sizing, and the existing write/preview toggle group usage.

## Behavior changes

Base UI exposes pressed state through `aria-pressed`/its own data attributes; the legacy `data-[state=on]` selector is retained but `aria-pressed:bg-muted` covers the active state. Flagged for visual confirmation.

## Verify by hand

Toggle Write/Preview in the pod editor. Confirm active styling, keyboard toggling, and that preview content does not become editable.
