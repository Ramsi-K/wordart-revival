# Per-character height span for shape envelopes (spec 6, task 4)

`envelopeGlyph` now measures height per character. Capitals and digits keep the span `[0, cap]`. Lowercase and symbols use their own ink extent `[minY, maxY]`, and marks shorter than 0.25·cap get one width (profile at v = 0.5). A P9 test checks that every character keeps at least 25% of its ink across 6 fonts, 8 envelopes and strengths 0 to 100 in steps of 10. The change matches design §3 and R4, with one disclosed deviation: symbols get a width floor of 0.3 instead of 0.06.

Watch for: the symbol width floor is outside the design (confirmed, disclosed, needed for P9). Lowercase letters with different minY values (round overshoot, descenders) shift against each other under Arch and Heart (possible, a visual check only).

**Verdict**: APPROVED

## High-level view

The height span is chosen per character inside `envelopeGlyph`, so capitals and digits go through the same arithmetic as before (lo = 0, span = cap, width floor 0.06). Capital output and the golden references are therefore unchanged. The coder's record shows the golden test and the full suite passing, and the diff touches only `base.ts` and `base.test.ts`.

Lowercase and symbols bend within their own extent, which stops descenders from collapsing to hairlines. Flat marks use a single width. Symbols also get a larger minimum width (0.3) than the design specifies. The coder added it because Diamond at 100% kept only 22.7% and 24.8% of the colon's ink in Poppins and Zilla Slab, and P9 requires 25%.

<details>
<summary>Issues (3)</summary>

1. **Symbol width floor not in design** (confirmed) — add the 0.3 floor for symbols to design §3 so the spec matches the code. Ramsi should look at `:` under Diamond, since the pilot never tested Diamond.
2. **Baseline drift between lowercase letters** (possible) — the bottom of each span stays fixed, so letters with a different minY (round overshoot, descenders) move differently under the Arch and Heart top profiles. Check the mixed-case sheets visually. No change is needed unless it looks wrong.
3. **P9 measures ink area only** (likely) — the test does not assert finite coordinates or non-inverted flat marks. Other tests may cover this, but nothing in this diff does for the new characters. Task 6 (P4, P10) covers part of it.

</details>

<details>
<summary>Details</summary>

## Symbol width floor deviates from design §3

Design §3 specifies the span rules and the flat-mark rule but no change to the width floor. The code adds `SYMBOL_MIN_WIDTH = 0.3` for characters in the symbols group, applied through `groupOf`. It is scoped correctly: capitals, digits and lowercase keep 0.06, so R4.3 holds. The coder found the failure by running P9 and recorded it. The pilot only measured the options at the time and did not include Diamond, so the design's "at least 34%" claim did not cover that envelope. The floor also applies to flat marks such as `-` and `.`, which is harmless since they already take a single width.

## Capitals unchanged

For capitals and digits the new code computes `v = clamp((y - 0) / cap)`, `w` with floor 0.06, and `y' = 0 + (y - 0) * (1 + (t - 1) * v)`. These are the old expressions, so P8 and the golden test cover them without new tests. The coder reports the golden references untouched and nothing committed.

## Lowercase span and baseline drift

Because the bottom of the span stays fixed and the top profile scales about `lo`, a letter with overshoot (`o`, minY slightly below 0) or a descender (`g`, `p`) anchors at its own bottom, not at the baseline. For descenders this is the intended option C result. For overshoot letters the offset is a few font units, probably invisible. The mixed-case sheets are the place to confirm.

## Test coverage

P9 covers all 76 characters in 6 fonts at 8 envelopes and 11 strengths, using net signed area as ink, which is consistent with the winding rules. Not tested: finite coordinates and non-inverted flat marks for the new characters (task 6 partly covers these), and a direct assertion that the flat-mark rule applies to the characters it should.

</details>

<details>
<summary>File map</summary>

- `src/engine/style/base.ts`: per-character span, flat marks, symbol width floor in `envelopeGlyph`
- `src/engine/style/base.test.ts`: new P9 test

Full diff: `git diff` in the repo root (uncommitted).

</details>
