# Task 7: Corner rounding

Changes: `src/engine/style/corners.ts` (new), `corners.test.ts` (new), `stroke.ts` (`applyStrokeEffects` calls `applyCorners`), `contour-ops.ts` (exports `splitCubic`, `Cubic`), `Playground.tsx` (Corner radius slider 0..100), design.md (choices), tasks.md, DEVLOG.md.

Ran:
- `npx vitest run src/engine/style/corners.test.ts`: 17 tests passed.
- `npm test` (before a type-only test fix): 23 files, 415 tests passed, golden.test.ts unchanged and passing.
- `npm run build`: first failed on a TS error in corners.test.ts (tag typing), fixed, then passed.

Spec questions and choices: recorded in design.md ("Task 7, corner rounding choices"): concave corners also rounded; cusps capped at 179.9 degrees; arc handles along trimmed neighbours' tangents; sharp-free contours returned unchanged; explicit trailing line kept when its tag differs from geometric.
Not committed, as instructed.
