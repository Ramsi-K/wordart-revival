# Task 1 results: Effects format and Finish stage

## Changes
- `style.ts`: `Effects` type, `FLIP_IDS`, `STYLE_RANGES.effects`, `DEFAULT_STYLE.effects`, `readStyle` reads `effects` (missing section: silent defaults; Inline turned off with a warning when Outline is on; pixel grid < 10 reads as 0; seeds rounded and clamped), `isDefaultStyle` uses new `areEffectsOff`.
- New `effects-util.ts` (`rng` FNV-1a + mulberry32, `inkBounds`, `smoothstep`; stroke.ts now imports `smoothstep`), new `finish.ts` (empty `applyFinish`), empty `applyStrokeEffects` / `applyWarpEffects` hooks, `pipeline.ts` order Base, Stroke(+fx), Warp(+fx), Finish, Placement.
- `font-engine.md`: "Winding after Outline and Inline" section.
- Playground: empty Effects section; Copy settings includes `effects` after `thinLimit`.
- Tests: `style.test.ts` (golden styles load with every effect off, effects round-trip property, readStyle clamps/fills, Inline off when both on, isDefaultStyle), `finish.test.ts` (P1), `pipeline.test.ts` generator gets `effects` at defaults.
  - Adapted one existing assertion in style.test.ts: the golden round-trip `toEqual` now expects `effects: DEFAULT_STYLE.effects`, since readStyle always adds the section. Nothing weakened.

## Commands
- `npm test`: exit 0, 17 files, 256 tests passed (includes `golden.test.ts`, unchanged, and the four golden examples).
- `npm run build`: exit 0 (tsc --noEmit + vite build).

## Spec questions and choices
Recorded in design.md, "Open questions and choices".

## Notes
- I accidentally launched a bare `python` in the shell once (stray heredoc line); it timed out after 120 s. Other python.exe processes already existed, so I did not kill any.
- Not committed, as instructed. DEVLOG.md not touched (finalize step).
