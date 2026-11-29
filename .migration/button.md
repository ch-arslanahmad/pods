# button

2026-11-29 — golden pair (`base-nova`) replayed with project tokens; clean.

## Changed

- `ui/src/components/ui/button.tsx:1-51` — replaced Radix `Slot`/`asChild` with the real `@base-ui/react/button` primitive. `buttonVariants` and semantic classes were preserved.
- Composite wrappers now use Base UI `render`: `dialog.tsx:60`, `dropdown-menu.tsx:14`, `select.tsx:45`.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/button.tsx` returns no matches.

## Left alone

`buttonVariants` and all existing `variant` / `size` call sites. No button was restyled.

## Behavior changes

`asChild` is removed; `render` is the supported composition path. Base UI button supplies its own click/keyboard semantics, so nested-button markup was corrected in the pod actions menu during the app sweep.

## Verify by hand

Click primary, secondary, ghost, and destructive buttons. Tab to a button and press Enter/Space. Compose one via `render={<a />}` and confirm it navigates instead of submitting.
