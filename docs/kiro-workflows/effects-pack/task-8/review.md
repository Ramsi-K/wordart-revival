# Outline (task 8): effects-pack review

Task 8 adds hollow letters. `stroke.ts` is split so the point-moving code is reusable as `offsetGlyph`. A new `outline.ts` offsets every contour into the ink and appends the inner contours reversed. The Stroke stage now runs corners, then outline. The Playground gets an Outline checkbox and a wall slider. Golden files are untouched (no entries under `.kiro/specs/style-engine/golden/` in git status), and no existing test was removed or weakened. The only existing-test edit is `arbStyle` in `pipeline.test.ts`, which now also generates `outline`, so P2/P3/P7 cover it.

Watch for: a circular import between `stroke.ts` and `outline.ts` (confirmed, harmless today); P9 is checked on one synthetic glyph, not on the real fonts (confirmed).

**Verdict**: APPROVED

## High-level view

The refactor moves the tail of `applyContour` into `moveContour` unchanged. The diff shows pure extraction, and `applyContour` calls it with the same arguments. Recorded results show the unchanged golden test and the stroke tests passing (430/430, build OK).

Outline follows R6. The wall is capped at t/2, so thin strokes stay solid. It runs after thickness and corners, so it follows the thickened and rounded shape. The spec left open how to measure t along long curves. The coder subdivided to cap/16 and recorded the choice in design.md. That is a reasonable, documented decision, and `applyStroke` is unaffected.

Test coverage matches the task list: P1 (input object returned when off), P9 (band equals wall within 1 unit, ink on the right), thin bar solid, outline follows thickening, and an exported-O check re-parsed in all 6 fonts.

## Issues (2, both non-blocking)

1. **Circular import** (confirmed): `stroke.ts` imports `applyOutline` and `outline.ts` imports `offsetGlyph` from `stroke.ts`. It works because both are only used inside functions. Consider moving the `applyStrokeEffects` composition out of `stroke.ts` before Inline (task 9) adds a second cycle.
2. **P9 scope** (confirmed): P9 uses a rectangle with a hole. Real-font wall accuracy is only covered by the 90% fill / empty-beyond-wall check on O. This meets the task wording, so no change is required.

<details><summary>Details</summary>

### Winding after Outline
Inner contours are reversed with `reverseTagged`, which keeps tags. Nothing calls `normalizeWinding` afterward. This matches the font-engine rule that ink stays on the right of every contour.

### Unused parameter
`offsetGlyph` takes `_ctx` and does not use it. It is harmless and presumably there for Inline.

### Playground
The checkbox turns Inline off, which matches R7.4 exclusivity at the UI level. The slider is disabled while the outline is off.

</details>

<details><summary>File map</summary>

stroke.ts (extract moveContour, add offsetGlyph, compose outline), flip.ts (export reverseTagged), outline.ts (new), outline.test.ts (new), pipeline.test.ts (arbStyle), Playground.tsx (controls), design.md (note), DEVLOG.md (entry). Full diff: `git diff HEAD`.

</details>
