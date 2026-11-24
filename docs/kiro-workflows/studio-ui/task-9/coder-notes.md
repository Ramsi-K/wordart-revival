# Task 9 (Colour palette + Fill tool) coder notes

## What changed
- `src/ui/panels/Palette.tsx` (new): 28 Paint colours, 14 × 2 grid, primary/secondary swatch pair. Left click = primary, right click = secondary (context menu prevented on the palette only); each is one undo step and switches to the Fill tool (R8.1, R8.2).
- `src/ui/state/studio.ts`: `Colors = { primary, secondary, text, background: string | null }`; defaults primary `#7a1fa2`, secondary white, text black, background null (= white, not poured). New tool `'fill'`.
- `src/ui/state/persist.ts`: reads `text`/`background`; older files without them get defaults silently; invalid values reset colours with a warning.
- `src/ui/panels/Canvas.tsx`: Fill tool pours on pointerdown (left = primary, right = secondary, context menu suppressed in fill mode). Letters vs background decided by **real glyph outlines** (`letterAt`); text box bounds are the fallback only while the edited model loads. Stage background = background colour (default white). Clicks outside the stage do nothing.
- `src/ui/panels/TextBox.tsx`, `AlphabetWindow.tsx`: use the text colour.
- `src/ui/font/sticker.ts`: `renderSticker` takes `{ text, secondary, background }`; letters in text colour, opaque background once poured, transparent while null (R8.4). New `letterAt` hit test sharing the sticker layout.
- `src/ui/chrome/Toolbox.tsx`: Fill button with paint-can icon; `styles.css`: paint-can cursor (`.tool-fill`), palette styles, canvas default white.
- `.kiro/specs/studio-ui/design.md`: Task 9 note with the smallest reasonable choices.

## Tests
- New `src/ui/panels/Palette.test.tsx` (28 distinct colours, row order, left/right click, tool switch, no pour on pick, context menu prevented, one undo step each).
- `Canvas.test.tsx`: new Fill tool block (letter → text colour, gap inside the box → background via glyph hit test, right click → secondary, undo per pour, outside canvas ignored, other tools don't pour, cursor class).
- `sticker.test.ts`: poured background fills the image; `letterAt` ink / gap / O counter.
- `state.test.ts`: old files without text/background; bad background resets with warning.
- Updated for the changed requirements (R6.5, R7.1, R5.1, R8.4), not weakened: Canvas default text colour now black on white; Alphabet test checks the text colour; sticker test passes an explicit purple text colour; Toolbox lists include Fill; colour fixtures/generators carry the new fields.

## Ran
- `npx tsc --noEmit`: clean.
- `timeout 1200 npx vitest run src/ui src/engine/style/golden.test.ts`: 16 files, 283 tests passed (golden test unchanged and passing).
- `npx vitest run src/ui/panels/Palette.test.tsx src/ui/panels/Canvas.test.tsx`: 2 files, 26 tests passed.
- `timeout 600 npm run build`: passed.
- Full `npm test` NOT run: tech.md and the parent's instruction say tasks 9-13 run only `src/ui` + golden test + build (memory crashes on Day 3).

## Not done / open
- R8.5 Help → How to use sentence: Help dialogs are still placeholders (`pending('help.how', ...)` in actions.ts); belongs to the Help dialogs task.
- Sticker shape / Download sticker button: task 10.
- Nothing committed, tasks.md not ticked.
