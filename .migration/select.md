# select

2026-11-29 — golden pair (`base-nova`) replayed with project tokens; clean.

## Changed

- `ui/src/components/ui/select.tsx:2` — replaced `radix-ui` Select with `@base-ui/react/select`.
- `ui/src/components/ui/select.tsx:6` — `Select` is now `SelectPrimitive.Root`.
- `ui/src/components/ui/select.tsx:30-55` — trigger icon uses `render`; value styling was made explicit.
- `ui/src/components/ui/select.tsx:57-95` — `Content` became `Positioner` + `Popup` + `List`; added `side`, `sideOffset`, `alignOffset`, and `alignItemWithTrigger`.
- `ui/src/components/ui/select.tsx:137-181` — scroll buttons became `ScrollUpArrow` / `ScrollDownArrow`.
- `select-field.tsx` and all filter/editor call sites were checked against the new props.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/select.tsx` returns no matches.

## Left alone

Filter labels (`All Categories`, `All Projects`, `All Time`, `Updated`) and all option lists.

## Behavior changes

The Radix `position` prop is gone; `alignItemWithTrigger` controls trigger alignment. Base UI supplies its own typeahead and scroll arrows. These are flagged for manual QA.

## Verify by hand

Open each filter select. Check keyboard navigation, typeahead, selected-item rendering, scroll arrows, and that the popup aligns to the trigger in both palettes.
