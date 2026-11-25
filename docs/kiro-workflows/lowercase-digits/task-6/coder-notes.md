# Task 6 coder notes

## What changed

- `src/engine/style/stroke.ts`: new `ballThickness` (shrinking-ball cap on the stroke thickness)
  and `thinThicknessOf`, used only by the thinning limit in `applyStroke`. Lowercase, digits and
  symbols get min(three-ray thickness, ball). Capitals return the unchanged `thicknessOf`.
  Outline and Inline (`offsetGlyph`) still use `thicknessOf` for every character. Comment says
  why capitals keep the three-ray measure (golden references, Ramsi's approval).
- `src/engine/style/stroke.test.ts`: loads all 76 characters (P4 and the inside-out check now
  cover them). The R3.11 check ("Creepster has 2 horizontal edges") filters to capitals, since
  it is a capitals expectation. Two new example tests keep the shrunk counterexamples:
  Creepster `b` all -150, Creepster `i` Top -65.
- `design.md` section 8: the finding, the fix and why capitals keep the old measure.
- `research.md`: new section "Thinning width on the new characters", including the candidate
  for later unification (147 of 215 capitals snapshots would change).
- `DEVLOG.md`: Day 5 task 6 entry.
- `base.test.ts` (P5/P10) already loaded the full set; no change needed.

## Decision

Option A (orchestrator, on Ramsi's behalf of the spec's "capitals never change" rule): the
tighter bound applies to non-capitals only.

## Findings before the fix

- P10: passed on all 76 characters, 6 fonts, every shape at 30/100/150% and 60 random runs.
- P4: failed only at Creepster `b` contour 1 edge 12 (19.4 of 76.2 kept, 29.5 needed) and
  Creepster `i` contour 0 edge 35 (32.4 of 93.2, 36.3 needed). Nothing inside out.
- +200 thickening closes and flips counters (Abril g, etc.); allowed by R2.3 and capitals do it
  today, so not changed.

## Ran

- `npx vitest run src/engine/style/base.test.ts src/engine/style/stroke.test.ts src/engine/style/golden.test.ts src/engine/style/zones.test.ts`: 4 files, 61 tests passed (golden and P8 included).
- Capitals snapshot: SHA-1 of A-Z output for 35 styles x 6 fonts (25 random arbStyle seed 42,
  thinning/thickening extremes, each group at -150), before vs after: identical (215 lines).
- `P4_RUNS=200 npx vitest run src/engine/style/stroke.test.ts -t vanish`: passed.
- `npm run build`: passed.
- `timeout 3000 npm test`: 58 files, 843 tests passed, 467 s (P2, P3, P7 included).
- Scratch scripts and pictures in `scratch/task6/` (not committed).
