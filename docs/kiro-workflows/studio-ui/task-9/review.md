# Task 9 review (Colour palette, R8): APPROVED

Evidence read: diff, Palette.tsx, Canvas/sticker/persist/studio changes, test diffs, coder record (tsc clean, 283 UI and golden tests pass, build passes). Suites not re-run.

- R8.1: 28 swatches, 14 x 2 grid, primary/secondary pair. Left click sets primary, right click sets secondary (context menu prevented on the palette only).
- R8.2: both clicks switch to Fill. Paint-can cursor on the canvas (`.tool-fill`) and a Fill button in the toolbox.
- R8.3: a pour hit-tests the real glyph outlines (`letterAt`, nonzero rule). Left = primary, right = secondary. One undo step per pour. Clicks outside the stage are ignored. Colours are saved in the doc. Old files load defaults silently, and invalid values warn.
- R8.4: the sticker uses the text colour. Its background is transparent while null and opaque once poured. Canvas and Alphabet use the text colour.
- R8.5 (Help sentence) belongs to the Help dialogs task, which is still a placeholder. It is not in task 9's text.
- Tests cover each R8 behaviour. Edits to existing tests follow the approved requirement changes (R6.5, R7.1, R5.1) and do not weaken them.
- Each swatch has an aria-label and the Fill button is named. No decorative buttons. No changes in src/engine, src/fonts/catalog.ts, golden/ or package.json (no new dependencies). No Microsoft assets or mobile work. Playground untouched.
- Non-blocking: picking the colour already set still adds an undo step. This does not violate a requirement.
