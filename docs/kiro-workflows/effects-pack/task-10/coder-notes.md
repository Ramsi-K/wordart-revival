# Task 10: Surprise me

## Changes (uncommitted, as asked)
- `src/engine/style/surprise.ts`: `surprise(seed)` returns `{ starter, style, seed }`; sub-range table (`SURPRISE_RANGES`), weighted pick of 2 to 4 of 11 families, Pixel conflicts with Rough, Melt, Outline and Inline. Exported from `src/engine/style/index.ts`.
- `src/engine/style/surprise.test.ts`: P10 repeatable (fast-check, 200 runs); 200 seeds in range, readStyle round trip without warnings, never default; conflict and variety checks; named example for the tightened range; 200-seed export, A-Z, finite, integer widths, positive area, no near-identical pair (Hausdorff < 0.03).
- `src/playground/Playground.tsx`: Surprise me button at the top (random seed, sets starter and style, shows seed). Controls for all eight effects and Reroll melt/rough were already there.
- `.kiro/specs/effects-pack/design.md`: table strength 30..70, plus decisions in "Open questions and choices". `DEVLOG.md`: new entry. requirements.md untouched; golden directory untouched.

## Spec question and choice
Readability check failed for seed 601845 (Heart strength 76 + Square holes, Zilla Slab: O and Q at Hausdorff 0.0294). Per design, tightened the sub-range: envelope strength 30..80 -> 30..70. Check unchanged. Recorded in design.md.

## Runs
- `npm test` (final): 26 files passed, 446 of 446 tests passed, 1269 s. golden.test.ts passed unchanged.
- `npm run build`: passed (tsc --noEmit and vite build; 508 kB bundle).
- Earlier surprise-only runs: first run found the -0 round-trip bug (fixed with `+ 0`) and the seed 601845 failure; after tightening, 4 of 4 passed in 128 s.

## Incident
A mistyped command started a bare `python` REPL that hung the shell call for 26 minutes. It exited with the call; no repo files were affected. A first, slower readability test took 1380 s and was optimised (row scan plus early exit) to about 130 s.
The shell-leak-guard hook now reports 28 of 32 Git Bash shells open. Ramsi should run `npm run reap-shells` before the next step.

## Review round 2 fixes
- Clipping: the 200-seed test (now `lookFailures` helper) asserts every exported A-Z outline lies inside the exported ascender/descender. Passes for all 200 seeds, no sub-range change needed.
- Edited font comparison: exported glyph count (edited + `.notdef`, which the exporter adds), ascender/descender and each A-Z advance width equal the edited font's. Passes.
- Readability example: now runs seed 601845's look. At strength 76 the check reports near-identical letters; inside the 30..70 range it passes.
- Seed entry: playground has a seed input and "Use seed" button next to Surprise me (valid integers 0..2^31-1).
- Runs: `surprise.test.ts` 5 of 5 passed (85 s). `npm test`: 26 files, 446 of 446 passed (1110 s), golden.test.ts unchanged and passing. `npm run build`: passed. Golden directory unmodified. Nothing committed.
