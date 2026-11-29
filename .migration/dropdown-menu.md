# dropdown-menu

2026-11-29 — golden pair (`base-nova`) replayed with project tokens; clean.

## Changed

- `ui/src/components/ui/dropdown-menu.tsx:2` — replaced `radix-ui` DropdownMenu with `@base-ui/react/menu`.
- `ui/src/components/ui/dropdown-menu.tsx:18-47` — added `Positioner` + `Popup`; position CSS variables now come from Base UI (`--available-height`, `--transform-origin`, `--anchor-width`).
- `ui/src/components/ui/dropdown-menu.tsx:49-72` — `GroupLabel` replaced Radix `Label`; submenu parts were added at lines 96-143.
- `ui/src/components/ui/dropdown-menu.tsx:145-218` — checkbox/radio indicators now use Base UI `CheckboxItemIndicator` / `RadioItemIndicator`.
- `pod-actions-menu.tsx` was swept for `render` composition and to remove nested `<button>` markup.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/dropdown-menu.tsx` returns no matches.

## Left alone

Menu item labels, destructive styling, and Lucide icons. No menu content changed.

## Behavior changes

Base UI menu items do not automatically close on click in every configuration; this is flagged, not patched. Alignment now comes from `Positioner` (`align`, `alignOffset`, `side`, `sideOffset`).

## Verify by hand

Open a pod row menu. Keyboard-navigate with arrows, typeahead, open a submenu, and activate an item. Confirm the popup closes as expected and no nested-button warning appears in the console.
