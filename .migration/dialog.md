# dialog

2026-11-29 — golden pair (`base-nova`) replayed with project tokens; clean.

## Changed

- `ui/src/components/ui/dialog.tsx:2` — replaced `radix-ui` Dialog with `@base-ui/react/dialog`.
- `ui/src/components/ui/dialog.tsx:8-22` — Root/Trigger/Portal/Close now use Base UI `*.Props` types.
- `ui/src/components/ui/dialog.tsx:24-38` — `Overlay` became `DialogPrimitive.Backdrop`.
- `ui/src/components/ui/dialog.tsx:40-78` — `Content` became `DialogPrimitive.Popup`; close button uses `render` instead of `asChild`.
- `ui/src/components/ui/dialog.tsx:90-114` — footer close uses `render` as well.
- App sweep updated `new-pod-dialog.tsx` and `delete-confirmation-dialog.tsx` to Base UI `DialogClose render`.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/dialog.tsx` returns no matches.

## Left alone

`showCloseButton`, header/footer layouts, and the existing `Button` used for close actions.

## Behavior changes

Base UI uses Backdrop/Popup parts and `render` composition. Focus return and Escape behavior should be matched by hand; no silent patches were added.

## Verify by hand

Open New Pod and the delete confirmation. Confirm backdrop, Escape and Cancel close, focus returns to the trigger, and the delete dialog never shows a close "x" (`showCloseButton={false}`).
