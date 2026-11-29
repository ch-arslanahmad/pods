# toggle-group

2026-11-29 — golden pair (`base-nova`) replayed with project tokens; clean.

## Changed

- `ui/src/components/ui/toggle-group.tsx:2-3` — replaced Radix ToggleGroup with Base UI `ToggleGroup` and `Toggle`.
- `ui/src/components/ui/toggle-group.tsx:21-55` — root uses `ToggleGroupPrimitive.Props`; context still drives variant/size.
- `ui/src/components/ui/toggle-group.tsx:57-85` — items render `TogglePrimitive` instead of `ToggleGroupPrimitive.Item`.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/toggle-group.tsx` returns no matches.

## Left alone

`spacing`, `variant`, `size`, and the write/preview item labels.

## Behavior changes

Items are now independent Base UI Toggles coordinated by the group. Single-selection behavior and pressed styling should be verified by hand; no patch was added.

## Verify by hand

Click and arrow-key through Write/Preview. Confirm only one item is active and that active styling matches the reference.
