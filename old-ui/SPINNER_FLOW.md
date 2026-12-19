# Spinner and logo animation flow

## Purpose

This file explains two different animations in the old UI:

1. The reusable loading spinner.
2. The rotating Pods box in the header.

The loading spinner shows that an action is in progress. The box is an
interactive logo. The box is not the loading spinner.

File paths in this document are relative to the repository root.

## Reusable loading spinner

Source file: `old-ui/ui/src/components/ui/spinner.tsx`

The file exports a named React component called `Spinner`. It uses the
`Loader2Icon` SVG from `lucide-react`. It does not use an image file.

### Render flow

1. A page imports `Spinner`.
2. The page renders `<Spinner />` while it waits.
3. `Spinner` renders the loader SVG.
4. The `animate-spin` class rotates the SVG.
5. The SVG has `role="status"` and the accessible label "Loading".
6. The page removes `Spinner` when the work is complete.

The component uses `cn` to combine its default classes with the optional
`className` prop. The default size is `size-4`. The component also passes other
SVG properties to the icon.

Example:

```tsx
import { Spinner } from "@/components/ui/spinner"

<Spinner className="size-5" />
```

The component does not start a timer. It does not call an API. The CSS class
controls the rotation. The component rotates for as long as it stays mounted.

The component showcase uses this spinner in loading examples. The showcase
button has a separate copy at `old-ui/ui/src/showcase/spinner.tsx`. Keep the
copies in sync if both files remain in use.

The tunnel controls use `LoaderCircle` from `lucide-react` directly. They do not
use the reusable `Spinner` component.

## Rotating Pods box

Source file: `old-ui/ui/src/components/app-header.tsx`

The header defines a private component called `PodsInteractiveLogo`. The file
does not export this component for reuse. The component builds the box from
inline SVG and HTML elements. The CSS places six faces in 3D space.

### Start and update flow

1. The header sets the starting view to the 3D box.
2. `PodsInteractiveLogo` stores the icon state, rotation offset, drag state,
   and transition progress in refs.
3. One `requestAnimationFrame` loop starts when the component mounts.
4. The loop reads the current icon state and motion preference.
5. The loop updates the cube and favicon transforms and opacity.
6. The loop runs until the component unmounts.
7. The cleanup function cancels the last animation frame.

The component uses refs for animation values. React does not render again for
each animation frame.

### Click flow

1. A click changes the state between the box and the favicon.
2. The animation changes the cube rotation, scale, and opacity.
3. The favicon changes its rotation, scale, and opacity.
4. The transition takes about 380 milliseconds when reduced motion is off.
5. The transition changes immediately when reduced motion is on.

### Drag flow

1. A pointer press starts a drag on the box.
2. The box captures that pointer.
3. Pointer movement changes the X and Y rotation offsets.
4. The user can rotate the box in any direction.
5. Pointer release or cancellation ends the drag and releases pointer capture.
6. The offsets return toward zero with a spring effect.
7. A movement greater than four pixels prevents the drag from also triggering
   the click action.

The logo sways when reduced motion is off. The animation loop removes this sway
when reduced motion is on.

## Do not confuse the two animations

| Item | Loading spinner | Header box |
| --- | --- | --- |
| Source | `old-ui/ui/src/components/ui/spinner.tsx` | `old-ui/ui/src/components/app-header.tsx` |
| Purpose | Show that work is in progress | Show the interactive brand mark |
| Rendering | SVG loader icon | Inline SVG faces and HTML elements |
| Motion | CSS `animate-spin` class | JavaScript animation frame loop |
| Reuse | Named `Spinner` export | Private `PodsInteractiveLogo` function |
| Stops when | The page removes the component | The component unmounts |
