# input

2026-11-29 — engine (Base UI Input primitive); clean.

## Changed

- `ui/src/components/ui/input.tsx:2` — added `InputPrimitive` from `@base-ui/react/input`.
- `ui/src/components/ui/input.tsx:5-16` — root element is now `InputPrimitive` while retaining `type`, `data-slot`, and the exact class list.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/input.tsx` returns no matches.

## Left alone

All input styling and every `Input` call site.

## Behavior changes

None flagged. Native input semantics are preserved with a Base UI wrapper.

## Verify by hand

Type into search, title, and content inputs. Confirm focus ring, disabled styling, and that form submission still works.
