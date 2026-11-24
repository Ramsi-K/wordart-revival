# Task 3 coder notes

## Changes (uncommitted)
- `src/engine/style/base.ts`: `applyBase(model, base, ctx)`, `PROFILES`, hole shapes, envelope. Ported from `src/playground/base.ts`. Uses `Style['base']`, `EnvelopeId`, `HoleId` from `style.ts` instead of redefining them.
- `src/engine/style/context.ts`: `StageContext = { cap, scale }` (design "Stage design"), for later stages.
- `src/engine/style/base.test.ts`: defaults return the same object, input not mutated, P5 (all 6 fonts x 6 shapes x 30/100/150%, plus fast-check over font/shape/size 30-150), CCW holes, three named B regression tests.
- Playground and `tags.test.ts` (still imports `PROFILES` from the prototype) untouched.

## Behavior changes vs prototype
- R2.6: a candidate hole is checked against the other holes' current outlines (replaced ones for earlier holes, originals for later ones). Also checks no other hole's point lies inside the candidate (swallowing), per design.
- Added (spec question below): edge-crossing checks of the grown candidate against the parent outline and other holes.

## Spec questions and choices
1. Question: the design checks only vertices. P5 at Abril Fatface triangle 117% (A) and Zilla Slab triangle 150% (A) had a hole edge crossing the outer outline though all vertices were inside. R2.5 says holes stay inside the letter. Choice: also reject a candidate whose edges cross the parent or another hole (extra shrink step only; falls back per R2.7). Original behavior otherwise unchanged.
2. Question: `applyBase` signature. Prototype takes `cap: number`; design says `(model, values, ctx)`. Choice: ctx `StageContext`.
3. Defaults identity: returns input when envelope and hole are both `none` (strength/holeSize ignored), matching `isDefaultStyle`.

## Verification
- `npx vitest run src/engine/style/base.test.ts`: 13 passed.
- Ran the three regression tests against the prototype `applyBase`: all 3 fail (so they catch the bug); with the new code they pass.
- `timeout 600 npm test`: 12 files, 199 tests passed.
- `timeout 600 npm run build`: succeeded.
- Logs in this folder: npm-test.txt, npm-build.txt, base-run.txt, proto-check.txt.
