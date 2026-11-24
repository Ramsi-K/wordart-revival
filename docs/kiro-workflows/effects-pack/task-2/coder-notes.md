# Task 2: Melt, results
Files: src/engine/style/melt.ts (new), melt.test.ts (new), finish.ts (calls applyMelt), pipeline.test.ts (arbStyle now generates melt), Playground.tsx (Melt slider + Reroll melt), tasks.md (ticked), design.md (one choice recorded).
Ran:
- `npx vitest run src/engine/style/melt.test.ts` -> 30 passed (P1, P4, P5, 1-3 drips for every letter of every font at amount 200 with 4 seeds, contour count unchanged).
- `npm test` -> exit 0, 18 files, 286 tests passed (includes golden.test.ts, unchanged; P2/P3/P7 pipeline properties now include melt).
- `npm run build` -> exit 0.
Golden files untouched. Not committed (finalize step commits).
Question/choice (also in design.md): feet fallback when nothing is below 0.15 cap; only clockwise outer contours searched.
Test note: first run failed on a point-count mismatch caused by warpContour dropping the closing line; fixed in the test comparison, not in the code.
