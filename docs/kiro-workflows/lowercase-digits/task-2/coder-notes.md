# Task 2 coder notes

## Changes
- New `src/engine/charset.ts`: CAPITALS, LOWERCASE, DIGITS, SYMBOLS, CHARSET (76), `CharGroup`, `groupOf`.
- `load.ts`: `loadFont(buffer, id, chars = CHARSET)`; `MissingGlyphsError` lists the missing characters. Export order follows CHARSET (glyph order comes from the model).
- Doc comments updated in `types.ts` (FontModel.glyphs) and `export.ts`.
- `.kiro/steering/font-engine.md`: export checks and invariant now say "the character set".
- Tests: new `charset.test.ts` (all 6 starters have the 76 characters, groupOf); `load.test.ts` (77 glyphs in order, missing-characters lists); `export.test.ts` (77 glyphs in CHARSET order, widths round trip); `pipeline.props.ts` P3 checks the whole set; `golden.test.ts` compares by character and loads base, export and references with CAPITALS.
- `stroke.test.ts` and `pixel.test.ts` now load capitals only (comment points to tasks 3 and 6). With 76 characters they failed on lowercase and symbols (Top/Bottom use cap height until task 3; Pixel blanks `-` until task 6). No engine behaviour was changed to hide this.
- Golden references untouched. App unchanged (text box still forces capitals).

## Ran
- `npx vitest run charset load export roundtrip golden`: 66 passed.
- `npm run build`: passes.
- Full `npm test` (before the two test-file fixes): 8 failed, all in stroke.test.ts and pixel.test.ts; 55 other files passed.
- After the fix: `npx vitest run stroke pixel golden`: 46 passed. No other engine code changed since the full run, so the full suite was not rerun.
- No vitest processes left.

## Review fixes (round 2)
- Passed `CAPITALS` to `loadFont` in `src/ui/font/useStarter.ts`, `src/playground/Playground.tsx`, `tools/make-golden.ts` and `tools/export-effects.ts`, so the app, the golden tool and the effects export stay A-Z until task 8.
- `tools/export-starters.ts` left on the default 76 characters on purpose: it writes plain starter fonts for FontForge checks, which should cover the whole set.
- Ran `npx vitest run src/ui src/engine/style/golden.test.ts`: 24 files, 343 tests passed. `npm run build`: OK. Only call sites changed, no engine code, so no full-suite rerun. Golden references untouched.
