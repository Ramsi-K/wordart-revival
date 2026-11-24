# Task 4: Flip results
- Added `src/engine/style/flip.ts` (`applyFlip`), hooked after Twist in `applyWarpEffects` (warp.ts). Playground: None / Mirror / Upside down chips. `flip` added to the pipeline test generator. `flip.test.ts`: P1, P6, winding sign kept, baseline/cap line, coordinate mapping, tags kept, finite coordinates.
- `npm test`: 20 files, 347 tests passed (golden.test.ts unchanged, golden files untouched).
- `npm run build`: passed.
- Spec questions/choices (also in design.md): Flip uses its own tag-keeping reversal because `reverseContour` drops tags; Upside down swaps overshoots/tails across the baseline/cap line.
- Not committed, as instructed.
