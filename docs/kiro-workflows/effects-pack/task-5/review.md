# Rough effect (Task 5 of effects-pack)

Adds `rough.ts`, which cuts each contour into pieces of `cap / 40`. It then moves every on-curve point along its away-from-ink normal by seeded, periodic value noise. Handles move with the node they hang from. The Finish stage now runs rough after melt. The playground has a Rough slider (0 to 40) and a "Reroll rough" button. The P2 style generator in `pipeline.test.ts` now varies rough. The implementation matches design.md "Rough" and R3.1 to R3.3, and the coder recorded its small choices in design.md. Golden examples under `.kiro/specs/style-engine/golden/` are untouched (`git status` is clean there). No tests were deleted or weakened. The coder's recorded results (372 tests passed, build passed) were read, not re-run.

Watch for: the output seam test checks displacement magnitudes only, and its bound is the largest neighbouring step (likely, minor). The noise-level seam test is the strong one.

**Verdict**: APPROVED

## High-level view

Rough follows the design's periodic-noise approach. The noise wraps from the last value to the first, so the contour start and end share one value. Amount is multiplied by `ctx.scale`, so no point moves more than `amount × scale`. Direction uses the bisector of the averaged incoming and outgoing tangents, so corners stay intact instead of tearing.

<details>
<summary>Issues (2)</summary>

1. **Weak output seam test** (likely, non-blocking) — the output-level seam test compares magnitudes against the largest neighbouring step, so it would pass a modest discontinuity. Consider a tighter bound later; the noise-level test already proves continuity at 0 and `length`.
2. **P1 only covers amount 0** (confirmed, non-blocking) — P1 is tested as "amount 0 returns the same object". Task 5 also lists P1 for the style as a whole, and that is covered by the existing pipeline default-style tests.

</details>

<details>
<summary>Details</summary>

### Seam and noise continuity
`periodicNoise` indexes `values[i % k]` and `values[(i + 1) % k]` with `s / length` wrapped. This makes `f(length) == f(0)`. A property test checks this to 12 digits across seeds, letters, contours and lengths. It also checks continuity within 1e-3 on both sides of the seam and that values stay within ±1. The output-level test checks that the first and last pieces differ by no more than the largest step along the contour. It compares magnitudes because the direction changes at outline corners, which is legitimate.

### Movement bound and determinism
Tests over all starter fonts check that every point and handle moves at most `amount × scale`. They also check finiteness, contour count and advance widths. The same style applied twice gives equal output (P5). With amount 0 the input object is returned (P1). The design's "move at most the amount" holds because the displacement is a unit vector times `amount × noise`, and handles reuse their node's displacement.

### Playground
The slider and a Reroll button (disabled at amount 0) are present. The button follows R-wide rule 7 and uses `Math.floor(Math.random() * 2**31)`.

</details>

<details>
<summary>File map</summary>

- `src/engine/style/rough.ts`: new effect.
- `src/engine/style/rough.test.ts`: new tests (P1, P5, max move, seam).
- `src/engine/style/finish.ts`: calls `applyRough` after melt.
- `src/engine/style/pipeline.test.ts`: generator covers rough.
- `src/playground/Playground.tsx`: Rough slider and Reroll.
- `.kiro/specs/effects-pack/design.md`: records the Task 5 choices.

Full diff: `git diff HEAD` plus the untracked `rough.ts` and `rough.test.ts`.

</details>
