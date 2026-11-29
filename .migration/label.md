# label

2026-11-29 — engine (no Base UI counterpart); clean.

## Changed

- `ui/src/components/ui/label.tsx:1-16` — removed Radix `Label.Root` and replaced it with a native `<label>`.
- Preserved `data-slot="label"` and the existing class list.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/label.tsx` returns no matches.

## Left alone

All `htmlFor` bindings and label styling.

## Behavior changes

Base UI has no Label counterpart, so a native label is used per the migration rules. No visible behavior change is expected.

## Verify by hand

Click each form label and confirm the associated input receives focus. Check label contrast in both palettes.
