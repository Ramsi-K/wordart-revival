# Task 4 review (Stroke stage)

Verdict: APPROVED. No blockers.

Evidence checked (recorded results only, suites not re-run):
- Coder notes: stroke tests 7/7, full suite 206 pass, build passes.
- `stroke.ts` implements `applyStroke` (returns the same object when all groups are 0), `groupWeight`, `groupEdgeCounts` and `highlightEdges`. It also adds a thinning limit with a per-contour WeakMap cache, as the task asks. The final inward move of each on-curve point and each curve handle is capped at share × thickness, which is what R3.9 needs.
- `stroke.test.ts` has the listed tests:
  - Defaults return the input object.
  - Creepster reports exactly 2 horizontal edges.
  - Zero flipped contours at -150 on each group and on all groups, in all six fonts, with the default limit. A control run without a limit must flip some contours, so the test can fail.
  - P4 is measured independently of the engine, on all -150 plus random negative styles.
  - Purity and finite-coordinate tests.
- P4 bound is 40% where design.md says 60%. The coder records that Ramsi approved this fallback via the parent. design.md and the DevLog record it, so I treat it as approved behavior.
- No tests were deleted or weakened. Changes are limited to the new stroke files, design.md notes, a tasks.md checkbox plus the task 7 note, the DEVLOG, and a `.gitignore` entry for `*.stackdump`. `src/playground/` and `golden/` are untouched, and `requirements.md` is unchanged.

Non-blocking: the header comment in `stroke.ts` still says "behavior unchanged", which is no longer true after the R3.9 change.
