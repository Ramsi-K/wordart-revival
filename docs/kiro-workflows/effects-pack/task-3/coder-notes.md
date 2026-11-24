# Task 3: Twist results
Not committed (a later finalize step commits).

## Changes
- `src/engine/style/twist.ts` (new): `applyTwist`. Cuts edges to cap/16, rotates around (ink centre x, cap/2) by `angle × smoothstep(y/cap)`. Returns its input object at angle 0.
- `warp.ts`: `applyWarpEffects` calls `applyTwist` (after spec 3 warp).
- `Playground.tsx`: Twist slider (-90..90°) in the Effects section.
- `pipeline.test.ts`: generator now includes twist.
- `twist.test.ts` (new, 24 tests): P1, P5, baseline points unchanged and finite, straight edges bend.
- `DEVLOG.md`, `design.md` (choices), `tasks.md` (task 3 ticked).

## Commands and results
- `npm test`: 19 files, 310 tests passed. `golden.test.ts` passed unchanged; golden files untouched.
- `npm run build`: passed.

## Test issues found while writing
- "Straight edges bend": the first version looked for an exact-x vertical stem of H. Creepster's H has no long vertical line, so the edge was never cut. It now takes the longest straight line in each font and asserts its cut points leave the original line (more than 1 unit). The assertion is not weaker: it checks that real cut points moved off the line.
- Property "baseline unchanged": fast-check found angle 0 (returns the uncut input, so point counts differ). Test bug, not engine; angle 0 is skipped there and covered by P1.

## Spec questions and choices (also in design.md)
- Points "on the baseline" are y <= 0 (smoothstep gives rotation 0 there). Points below baseline (descending serifs, melt) are also unmoved.
- Rotation centre x is the ink centre of the glyph as it enters Twist (after Warp), not the advance centre.
- Glyphs with no contours are returned unchanged.
