# Inline effect (spec 4, task 9)

Adds `inline.ts`, which cuts a thin gap inside every stroke. It reuses Outline's `offsetGlyph` and adds two inner shapes, one reversed, so the nonzero fill leaves only the band between them empty. `applyStrokeEffects` now applies Outline if it is on and Inline otherwise. The playground gets an Inline toggle (mutually exclusive with Outline) and width and inset sliders. Tests are in `inline.test.ts`, plus inline added to the pipeline property arbitrary.

Watch for: (1) the "ink on the right of every added contour" claim is in a test title but never asserted (confirmed); (2) the gap tapers in near stroke ends and is narrower than `w` for strokes between `2d + w` and `2(d + w)`, both departures from R7.2/R7.3 wording that are documented in design.md (confirmed); (3) property tests use only rectangular bars, not real glyph curves (confirmed).

**Verdict**: APPROVED

## High-level view

Inline follows the design recipe exactly: two offsets with the thickness rule `t < 2d + w ? t/2 : d` and `d + w`. Contours are subdivided to `cap / 16` first, as Outline does. The file is short, and the old `stroke.ts` behaviour is untouched apart from the dispatch line.

Exclusivity is enforced twice. `readStyle` turns Inline off with a warning, and the pipeline applies Outline only when a `Style` arrives with both on. The playground toggles switch each other off.

The coder found that the design formulas give a narrower gap between `2d + w` and `2(d + w)`, and that thin strokes show a taper near their ends. Both are recorded in design.md. The golden directory shows no changes. No tests were deleted or weakened: the only existing-test edit is one line adding inline to the pipeline arbitrary.

<details>
<summary>Issues (4)</summary>

1. **Winding claim untested** — the test "ink stays on the right of every added contour" only checks finite coordinates and the 3x contour count. Add a signed-area check or rename the test. Non-blocking. (confirmed)
2. **Taper at thin-stroke ends vs R7.3** — within about 100 units of a thin bar's end a gap appears, so R7.3 ("keep no gap") is not met there. The test samples only x 300 to 600. It is documented, so decide whether to accept it or fix it. Non-blocking. (confirmed)
3. **Partial gap width between `2d + w` and `2(d + w)`** — R7.2 says the gap has the line width, but it is narrower in this band. It follows the design formulas and is covered by a named example test. Consider adding a line to requirements R7. Non-blocking. (confirmed)
4. **Property test uses only rectangular bars** — curved strokes, such as Abril Fatface's hairline-to-stem curves that motivated the subdivision in Outline, are not covered for Inline. The real-letter test checks only the contour count and finiteness. Non-blocking. (confirmed)

</details>

<details>
<summary>Details</summary>

### Winding test name overstates its checks

The test titled "the thick gap stays open on a real letter and ink stays on the right of every added contour" asserts `contours.length === original * 3` and finite coordinates. It does not check the thick gap on a real letter, and it does not check contour direction. The project rule says ink must be on the right of every contour after the Stroke stage, so this invariant deserves a real assertion (the sign of each contour's own area: the first copy of the original sign, the `a` copies reversed, the `b` copies as the original).

### Gap geometry departs from the requirement wording

R7.2 promises a gap of the line width. R7.3 promises no gap where the stroke is thinner than `2d + w`. The recipe yields a full-width gap only from `2(d + w)` upward, and the example test (width 20, inset 10, stroke 50) pins the 10-wide gap in between. Near stroke ends, thickness smoothing makes a gap appear in thin bars, which the thin-stroke property skips by sampling only the middle. Both are honest, recorded in design.md and the DEVLOG, and not regressions. The requirements text should be brought in line, or the end taper fixed in a later task.

### Playground and dispatch

The Inline toggle and the `Inline width` and `Inline inset` sliders are present, disabled while Inline is off, with ranges taken from `STYLE_RANGES`. The Outline toggle was changed so that unchecking it no longer forces Inline off, which is correct. The coder's recorded results (441 of 441 tests, build passing, golden test unchanged) were taken as given and the suites were not re-run.

</details>

<details>
<summary>File map</summary>

Full diff: `git diff HEAD` plus the untracked files.

- `src/engine/style/inline.ts` (new): two-offset Inline effect.
- `src/engine/style/inline.test.ts` (new): P1, gap present or absent, shrunk example, exclusivity, ranges.
- `src/engine/style/stroke.ts`: dispatch Outline or Inline.
- `src/engine/style/pipeline.test.ts`: inline added to the arbitrary style.
- `src/playground/Playground.tsx`: Inline controls, exclusive toggles.
- `.kiro/specs/effects-pack/design.md`, `tasks.md`: implementation notes, task 9 ticked.
- `DEVLOG.md`: new entry.

</details>
