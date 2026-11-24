# Task 9: Inline results
- Added `src/engine/style/inline.ts`, wired into `applyStrokeEffects` (Outline wins if both on), Playground toggle + width/inset sliders (toggles turn each other off), `inline.test.ts`, inline in the pipeline arbitrary style.
- `npm test`: 25 files, 441/441 passed (golden.test.ts unchanged, ~1234 s). `npm run build`: passed (only the existing chunk-size warning).
- Shrunk counterexample [width 20, inset 10, stroke 50] kept as a named example test.
- Spec question: between 2d+w and 2(d+w) the gap is narrower than w; also the gap tapers near stroke ends. Recorded in design.md. Chose to keep design's formulas.
- Not committed (finalize step commits).
