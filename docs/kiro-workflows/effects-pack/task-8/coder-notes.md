# Task 8 (Outline): results

## Changes

- `src/engine/style/stroke.ts`: the point-moving part of `applyContour` moved into `moveContour`, unchanged. New export `offsetGlyph(g, amount, ctx)` moves every point into the ink by `amount(t)`, where t is the shared stroke thickness. It uses the same corner and curve rules, and the inward move is capped at t. `applyStrokeEffects` = corners, then outline.
- `src/engine/style/flip.ts`: `reverseTagged` exported (reverses a contour and keeps the tags).
- `src/engine/style/outline.ts`: `applyOutline`. Off returns its input object. On: subdivide each contour (cap/16), `offsetGlyph(t => min(wall*scale, t/2))`, append the inner contours reversed.
- `src/engine/style/outline.test.ts`:
  - P1: off returns the input object, per font and via `applyStyle`.
  - P9: a letter rectangle with a hole, fast-check over wall 10-70 and stroke 150-250. The band equals the wall within 1 unit, and the reversed inner contours keep the ink on the right.
  - Thin bar (60 < 2x40): the inner shape has zero area and every sample is ink.
  - Outline follows the thickened shape: thickness vertical 60 + outline 30 on I.
  - Exported O, re-parsed with opentype.js in all 6 fonts: at least 90% of samples in the outer half of the wall are ink, and every sample deeper than wall + 4 is empty.
- `src/engine/style/pipeline.test.ts`: `arbStyle` generates `outline` (on/off and wall), so P2/P3/P7 cover it.
- `src/playground/Playground.tsx`: an Outline checkbox (it turns Inline off) and an "Outline wall" slider (disabled while off).
- `.kiro/specs/effects-pack/design.md`: implementation note on subdivision (below). `DEVLOG.md`: entry.

## Spec question and choice

The spec did not say how to measure t along long curves. The thickness is sampled at on-curve points, so Abril Fatface's O (one curve from a 21-unit hairline to a 205-unit stem) got a wall of about 10 instead of 30 at the stems (81% band fill).
Choice: Outline subdivides contours to at most cap/16 before offsetting (96% fill). cap/32 gave 98% but was about 10x slower and failed the thin-bar test. `applyStroke` is untouched. Recorded in design.md under Outline.

## Runs

1. Full `npm test`: 8 failures, all in the new outline.test.ts. Two were test bugs (the opentype path y-flip, and a P9 stroke too thick for the ray); the third was the real Abril issue above.
2. Full `npm test`: 429/430 (only the Abril hollow-O check). `npm run build`: passed.
3. Paused by the shell-leak guard (28/32 shells); Ramsi cleaned up.
4. Final, after the subdivide fix and deleting the temporary debug test: `timeout 1500 npm test` gave 24 files and 430/430 tests passed (818 s), including the unchanged `golden.test.ts`. `timeout 600 npm run build` passed (only the existing chunk-size warning).

Golden references were not touched. Not committed: the original task prompt says the finalize step commits. My files are the stroke.ts, flip.ts, outline.ts, outline.test.ts, pipeline.test.ts, Playground.tsx, effects-pack/design.md and DEVLOG.md changes. The orchestrator's files (.kiro/specs/studio-ui/, .kiro/steering/design.md, tools/reap-shells.mjs) were not touched.
