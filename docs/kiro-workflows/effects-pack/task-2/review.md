# Melt effect (effects-pack task 2)

Melt is added as a displacement field in `melt.ts` and called from `applyFinish`. It finds the lowest parts of each letter, picks 1 to 3 seeded drips, and moves points straight down by a smooth bump that fades to zero at half the cap height. The playground gets a Melt slider and a Reroll button, and the pipeline property generator now varies melt. The implementation matches the design step by step. Golden files are untouched, and no tests were deleted or weakened.

Watch for: the test titled "drips stay connected... at most 100% of the amount" asserts only contour count and advance width, not the length bound its title claims (confirmed, minor, non-blocking).

**Verdict**: APPROVED

## High-level view

Melt follows design steps 1 to 4. Edges are cut to `cap/24`, feet are found as local minima of outer clockwise contours below 0.15 cap, and drips are chosen with `rng(seed, unicode)`. Points move down by `L * bump * fall(y)`. Because `fall` is 0 at and above 0.5 cap, requirement R1.5 holds by construction. Because only y changes, drips stay connected and the contour count is unchanged.

One deliberate deviation is recorded in design.md. When no minimum lies below 0.15 cap, for example after another effect lifts the letter, the code falls back to minima near the letter's own lowest point. This guarantees every letter gets at least one drip. This is a reasonable, documented choice.

Tests cover P1 (amount 0 returns the same object), P4 (points at or above 0.5 cap are unchanged, x never changes, y never rises), P5 (repeatable), and 1 to 3 drips for every glyph of every font across 4 seeds at amount 200. The pipeline arbitrary now generates melt, so the P2, P3 and P7 properties include it. The coder recorded 286 tests and the build passing.

<details>
<summary>Issues (2)</summary>

1. **Misleading test title (confirmed)**: the "drips stay connected" test title claims a 100%-of-amount length bound that is not asserted. Rename the test, or add an assertion that the largest downward move is at most `amount * scale`.
2. **Stale playground hint (confirmed)**: the "Effects are added here one by one" text remains. This is fine for now and can be dropped when the UI lands.

</details>

<details>
<summary>Details</summary>

### Hole and overlap behaviour is untested

`fall(y)` also applies to inner contours. A hole's bottom sits higher than the outer edge below it, so its `fall` is smaller and it moves less than the outer edge. Holes therefore stay inside the letter (likely, by reasoning, not traced). Two drips from nearby feet can also sum their displacements where their bumps overlap. The effect stays bounded and finite, and no test asserts it. The task's listed tests do not require either check, so this is informational only.

</details>

<details>
<summary>File map</summary>

- `src/engine/style/melt.ts` (new): feet, drips, displacement.
- `src/engine/style/melt.test.ts` (new): P1, P4, P5, drip count, connectedness.
- `src/engine/style/finish.ts`: calls `applyMelt`.
- `src/engine/style/pipeline.test.ts`: the style generator now varies melt.
- `src/playground/Playground.tsx`: Melt slider and Reroll melt button.
- `.kiro/specs/effects-pack/tasks.md` and `design.md`: task ticked, choice recorded.

Full diff: `git diff HEAD`.

</details>
