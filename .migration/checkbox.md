# checkbox

2026-11-29 — golden pair (`base-nova`) replayed with project tokens; clean.

## Changed

- `ui/src/components/ui/checkbox.tsx:3` — replaced `radix-ui` Checkbox with `@base-ui/react/checkbox`.
- `ui/src/components/ui/checkbox.tsx:7-24` — updated props to `CheckboxPrimitive.Root.Props`, switched checked selectors from `data-[state=checked]` to `data-checked`, and added `CheckboxPrimitive.Indicator` around the check icon.
- Leftover scan: `grep -n "radix-ui\|@radix-ui" ui/src/components/ui/checkbox.tsx` returns no matches.

## Left alone

Icon choice (`SquareIcon` / `CheckSquareIcon`) and the compact 16px sizing.

## Behavior changes

Checked state is exposed via Base UI's `data-checked` attribute and an Indicator part instead of Radix's `data-state="checked"`. Visual output is intended to be identical.

## Verify by hand

Toggle a checkbox with the mouse and with Space. Confirm the square/check swap, disabled state, and focus ring in both palettes.
