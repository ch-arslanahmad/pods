# card

2026-11-29 — not migrated (no Radix dependency); no files changed.

## Changed

No files changed in this migration run. `ui/src/components/ui/card.tsx` is a plain styled `div` composition.
Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/card.tsx` returns no matches.

## Left alone

All card markup and styling. It is part of the 13-primitive UI set but had no Radix primitives to convert.

## Behavior changes

None.

## Verify by hand

Confirm cards keep the reference border, radius, and elevation in both palettes.
