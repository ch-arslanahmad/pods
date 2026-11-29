# badge

2026-11-29 — golden pair (`base-nova`) replayed with project tokens; clean.

## Changed

- `ui/src/components/ui/badge.tsx:1-46` — replaced Radix `Slot` and `asChild` with Base UI `useRender` + `mergeProps` and a `render` prop. `badgeVariants` and all visual tokens were preserved.
- No consumer files changed; every `Badge` call site already used plain children.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/badge.tsx` returns no matches.

## Left alone

`badgeVariants`, category/project badge wrappers, and all badge colors. This was a primitive swap only.

## Behavior changes

`asChild` is no longer accepted; consumers that need a different element must pass `render`. No existing call site used `asChild`.

## Verify by hand

Render one badge as a `span` and one with `render={<a />}`. Confirm link semantics, token colors, and border radius in both palettes.
