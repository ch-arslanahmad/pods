# textarea

2026-11-29 — not migrated (no Radix dependency); no files changed.

## Changed

No files changed in this migration run. `ui/src/components/ui/textarea.tsx` is a native textarea wrapper.
Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/textarea.tsx` returns no matches.

## Left alone

All textarea styling and call sites. It is part of the 13-primitive UI set but had no Radix primitives to convert.

## Behavior changes

None.

## Verify by hand

Type into New Pod and pod editor content fields. Confirm resize, focus ring, and content validation.
