# table

2026-11-29 — not migrated (no Radix dependency); no files changed.

## Changed

No files changed in this migration run. `ui/src/components/ui/table.tsx` is a semantic HTML table wrapper with project tokens.
Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/table.tsx` returns no matches.

## Left alone

All table part exports and class lists. It is part of the 13-primitive UI set but had no Radix primitives to convert.

## Behavior changes

None.

## Verify by hand

Open `/pods` in table view and confirm header, row hover, and horizontal overflow at narrow widths.
