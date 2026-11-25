# Task 4: Shapes option C (coder notes)

## Changes
- `src/engine/style/base.ts`, `envelopeGlyph`: per-character height span.
  - Capitals and digits: `[0, cap]`, same arithmetic as before (lo = 0).
  - Lowercase and symbols: the character's own ink `[minY, maxY]`; the top profile scales about `minY`.
  - Flat marks (`maxY - minY < 0.25 * cap`): one width, profile at v = 0.5.
  - Deviation from design §3: symbols get a width floor of 0.3 (capitals, digits and lowercase keep 0.06).
    Reason: Diamond at 100% kept only 22.7% (Poppins) and 24.8% (Zilla Slab) of the colon `:`.
    The pilot did not test Diamond. P9 requires 25%, so the floor is needed. Ramsi may want to look at `:` under Diamond.
- `src/engine/style/base.test.ts`: P9 test, 6 fonts x 8 envelopes x strengths 0..100 step 10 x every character, ink = net signed area.

## Ran
- `npx vitest run src/engine/style/base.test.ts src/engine/style/golden.test.ts`: 30 passed (first run found the colon failure above).
- `npm run build`: OK.
- `timeout 3000 npm test`: 58 files, 833 tests passed (626 s).
- Golden references untouched; nothing committed.
