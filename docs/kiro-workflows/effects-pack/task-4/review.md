# Flip effect (mirror and upside down) in the Warp stage

Task 4 adds `applyFlip` (`flip.ts`), called after Twist in `applyWarpEffects`. Mirror maps x to advanceWidth - x. Upside down maps y to cap - y, which is a flip around half the cap height. Each contour is then reversed with a tag-keeping function so the ink stays on the right. A None / Mirror / Upside down chips row is in the playground, and `flip` was added to the pipeline property generator. Golden files and `golden.test.ts` are untouched, and no tests were deleted or weakened. The only edit to an existing test file widens the generator. The coder's recorded results are 347 tests passing and a clean build (not re-run, as instructed).

Watch for: Upside down moves overshoots and Q's tail across the baseline and cap line (confirmed, recorded in design.md, and fitMetrics runs after Placement so nothing clips). The DEVLOG says "five fonts", which may be a miscount (possible).

**Verdict**: APPROVED

## High-level view

Flip reflects every point and then reverses each contour with its own function, because `reverseContour` drops construction tags. It does not call `normalizeWinding`, which matches the design's rule for Outline and Inline. The fixed pipeline order is kept (Base, Stroke, Warp, Placement), and Flip sits inside Warp.

The tests cover P1 and P6, the winding sign and area, the exact coordinate mapping, tag multisets, and the baseline and cap line. They check the requirement and are not tautological. For example, the winding test compares signed area against the input contour for both kinds.

<details>
<summary>Issues (2)</summary>

1. **DEVLOG font count** — the entry says "all five fonts", but the spec says six. Check the count in `STARTER_FONTS` and fix the wording if it is wrong. Non-blocking, possible.
2. **Baseline test is weak for letters with overshoot** — the test only asserts the baseline and cap line for letters that sit exactly in 0..cap, plus H. Overshoot letters (O, Q) are not checked, though design.md records the choice. Non-blocking, confirmed.

</details>

<details>
<summary>Details</summary>

## Tag-keeping reversal and winding

`reverseTagged` makes the implied closing line explicit, reverses the edges, swaps c1 and c2 on cubics, and re-derives the tag for the closing edge from geometry. Reflection preserves line angles, so the group is the same. The `flip.test.ts` tag test compares edge-tag multisets via `toEdges`, so it covers the closing edge. P6 compares every node after two flips within 1e-9, and also checks that segment kinds match. `normalizeWinding` is not called anywhere in the new code (confirmed).

## Upside down and the baseline

R5.2 says letters "still sit on the baseline". With y to cap - y, ink that touched the baseline touches the cap line instead. Letters that span 0..cap keep both lines. Overshoots and tails swap sides, and this is recorded in design.md. The test asserts this for letters that span 0..cap and for H. Overshoot letters are only covered by the finite-coordinate and pipeline properties.

## Control, pipeline and docs

The playground control is present (`FLIPS` chips bound to `style.effects.flip`). The pipeline test generator now draws `flip` from `FLIP_IDS`, so the pipeline properties (finite coordinates, valid export with A-Z) exercise it. `tasks.md` has task 4 checked off. `design.md` has two notes.

</details>

<details>
<summary>File map</summary>

- `src/engine/style/flip.ts` (new): `applyFlip` and `reverseTagged`
- `src/engine/style/flip.test.ts` (new): P1, P6, winding, mapping, tags, baseline, finite
- `src/engine/style/warp.ts`: call Flip after Twist
- `src/engine/style/pipeline.test.ts`: `flip` added to the style generator
- `src/playground/Playground.tsx`: Flip chips row
- `.kiro/specs/effects-pack/design.md`, `tasks.md`, `DEVLOG.md`: notes and checkbox

Full diff: `git diff HEAD` plus the untracked flip files.

</details>
