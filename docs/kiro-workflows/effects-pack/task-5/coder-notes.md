# Task 5: Rough (not committed)
- `npm test`: 21 files, 372 tests passed (includes golden.test.ts, unchanged; golden references untouched).
- `npm run build`: passed.
- New: `src/engine/style/rough.ts`, `rough.test.ts` (P1, P5, max move, seam), Finish stage calls `applyRough` after melt, playground Rough slider + Reroll rough, pipeline P2 generator includes rough.
- Choices recorded in design.md ("Task 5, Rough normals and handles"). The seam test compares displacement magnitudes, because direction jumps at outline corners are legitimate.
