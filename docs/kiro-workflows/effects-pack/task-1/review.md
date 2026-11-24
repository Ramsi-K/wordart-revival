# Effects format and Finish stage (effects-pack task 1)

Task 1 adds the `effects` section to `Style` (type, ranges, defaults, `readStyle`, `isDefaultStyle`) and the `effects-util.ts` helpers `rng`, `inkBounds` and `smoothstep`. It adds an empty `applyFinish` stage plus empty Stroke and Warp hooks, a steering rule for winding after Outline and Inline, and an empty Effects section in the playground. Copy settings now includes `effects`. The golden examples are untouched, and the recorded results show 256 tests passing and a clean build. The suites were not re-run for this review.

Watch for: nothing blocking. Two minor, non-blocking points are listed below (possible confidence).

**Verdict**: APPROVED

## High-level view

The style format gains an optional `effects` section that always exists after `readStyle`. Old styles, including the four golden `style.json` files, read with no warnings and every effect off. Outline and Inline are made mutually exclusive at read time, with a warning that turns Inline off.

The pipeline order is now Base, Stroke (+effects hook), Warp (+effects hook), Finish, Placement. All three new hooks return their input object, so the default style is unchanged. The hooks are separate functions because `applyStroke` and `applyWarp` return early at their own defaults, which is a sound choice and is recorded in design.md.

The golden test and the golden files have no diff. The only existing assertion that changed is the golden round-trip `toEqual`, which now expects the default `effects` that `readStyle` always adds. The assertion is not weakened, and a new check confirms every effect is off.

<details>
<summary>Issues (2)</summary>

1. **Pixel grid below 10 is silent** (possible) — `readEffects` reads `pixel.grid` values from 1 to 9 as 0 with no warning. This is documented and tested, but a hand-edited style loses the value without telling the user. Consider a warning if it matters.
2. **Helpers untested** (possible) — `rng` and `inkBounds` have no direct tests. The tasks that use them (melt, rough, P5) will cover determinism. Make sure they do.

</details>

<details>
<summary>Details</summary>

## Requirement and test coverage

The task 1 test list is met. Golden styles load with every effect off and no warnings. A property test round-trips any in-range effects through JSON with no warnings. `readStyle` fills missing fields, clamps out-of-range values and rounds seeds, and it turns Inline off when both Outline and Inline are on. `isDefaultStyle` is covered, including the case where a seed is ignored while its effect is off. `finish.test.ts` covers P1 for Finish only. P1 for the other stages arrives with their effects. The pipeline property generator pins `effects` to defaults, which is correct until the effect tasks widen it.

## Pipeline and winding rule

`stroke.ts` now imports the shared `smoothstep`, which has identical maths to the old local helper, so there is no behaviour change. The steering rule "ink is on the right of every contour; no `normalizeWinding` after Stroke" matches the design.

</details>

<details>
<summary>File map</summary>

- `.kiro/specs/effects-pack/design.md`: open questions and choices recorded
- `.kiro/steering/font-engine.md`: winding rule after Outline and Inline
- `src/engine/style/style.ts`: Effects type, ranges, defaults, readStyle, isDefaultStyle
- `src/engine/style/effects-util.ts` (new): rng, inkBounds, smoothstep
- `src/engine/style/finish.ts` (new): empty Finish stage
- `src/engine/style/pipeline.ts`: new stage order
- `src/engine/style/stroke.ts` and `warp.ts`: empty effect hooks, shared smoothstep
- `src/engine/style/index.ts`: exports
- `src/playground/Playground.tsx`: empty Effects section, effects in Copy settings
- Tests: `style.test.ts`, `finish.test.ts` (new), `pipeline.test.ts`

Full diff: `git diff HEAD` plus the untracked files.

</details>
