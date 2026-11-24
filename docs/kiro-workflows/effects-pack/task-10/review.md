# Surprise me: seeded random font and style generator

Adds `surprise(seed)` in `src/engine/style/surprise.ts`. It picks a starter font and 2 to 4 of 11 control families, each with values inside a sub-range table, and avoids the Pixel conflicts. The playground gets a Surprise me button, a seed readout and a seed input. A new test file covers P10 and the readability check over 200 seeds. The envelope strength range was tightened from 30..80 to 30..70 after seed 601845 failed the near-identical check. The design records this, and the check itself was left alone.

Watch for: nothing blocking. The 200-seed export test is slow (about 85 s for the file, about 1100 s for the full suite), which is a (confirmed) cost for every later `npm test`.

**Verdict**: APPROVED

## High-level view

`surprise` is a pure function of the seed. It draws from the existing `rng(seed, 'surprise')`, so the same seed gives the same starter and style. Families are drawn without replacement and a conflicting pick is dropped, which matches the design's "skip it and pick again". The sub-range table matches design.md, with the strength change recorded there.

The tests cover repeatability (200 fast-check runs), range and `readStyle` round trip, the conflict rules, and a 200-seed export check. That check covers A-Z, finite points, integer widths, no clipping, positive area, no near-identical pair at Hausdorff < 0.03, and agreement with the edited font (glyph count plus `.notdef`, metrics, advance widths). The design's rule of tightening the range rather than the check was followed. Seed 601845 is kept as a named example that fails at strength 76 and passes inside the range.

The playground already had controls for all eight effects: Melt with Reroll, Rough with Reroll, Twist, Pixel, Flip chips, Outline and Inline toggles with sliders, and Corner radius. This change adds Surprise me at the top, as the design says.

<details>
<summary>Issues (2)</summary>

1. **Slow 200-seed test** — (confirmed, non-blocking) `surprise.test.ts` takes about 85 s and lengthens the suite. Consider a smaller default seed count with the full 200 behind an env flag later.
2. **Readability check covers only the 200 fixed seeds** — (likely, non-blocking) seeds outside `i * 7919 + 1` could still produce near-identical letters. This is accepted by the requirement's wording (200 seeds), but the playground's random seeds are unchecked.

</details>

<details>
<summary>Details</summary>

### Seed 601845 and the strength sub-range

The check found Heart at strength 76 plus Square holes on Zilla Slab making O and Q near-identical (0.0294 against the 0.03 limit). The range was tightened to 30..70 in code (`SURPRISE_RANGES.envelopeStrength`) and in the design table. The test named example runs the same look at 76 and asserts it fails, so the check is shown to bite. The margin is thin: 0.0294 against 0.03 means other font and envelope combinations may sit close to the limit. The 200 fixed seeds pass, and nothing further is required.

### Playground

The Surprise me button sets the starter font and style from a random seed and shows the seed. The seed input accepts integers 0..2^31-1 and is validated before "Use seed" enables. The only unrelated change is the shortened Effects helper text.

</details>

<details>
<summary>File map</summary>

- `src/engine/style/surprise.ts` (new): generator, conflict rules, sub-range table
- `src/engine/style/surprise.test.ts` (new): P10, range, conflict, readability and export checks
- `src/engine/style/index.ts`: exports `surprise`, `SURPRISE_RANGES`, `Surprise`
- `src/playground/Playground.tsx`: Surprise me button, seed readout and input
- `.kiro/specs/effects-pack/design.md`: strength 30..70 and recorded choices
- `DEVLOG.md`: new entry

Full diff: `git diff HEAD` plus the two untracked surprise files. The golden directory is unchanged and no existing tests were deleted or weakened.

</details>
