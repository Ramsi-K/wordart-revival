# Task 7: subset builds and chunked download (spec 6, R6)

## What changed

- `src/engine/style/pipeline.ts`
  - `applyStyle(starter, style, opts?: { chars?, zones? })`. With `chars`, only those glyphs and
    space go through the stages. The Stroke zones are `opts.zones`, or `zonesFor(starter, style.base)`
    when a subset is given without zones. Without `chars` the code path is the same as before
    (`measureZones(based)`). One small change: the Stroke `cap` now reads `zones.cap`, which is the
    same value as `capHeight(based)`, so capitals are unchanged. The golden test passes.
  - `zonesFor(starter, base)`: Base stage of the 12 measuring glyphs `H x b d h k l g j p q y` only,
    then `measureZones`. Cached in a `WeakMap` per starter, keyed by `JSON.stringify(base)`.
  - `applyStyleChunked(starter, style, { size = 10, yieldTo, onProgress })`: builds `CHARSET` in
    chunks with the full-font zones, awaits `yieldTo` between chunks, merges in starter order, then
    runs `fitMetrics`. The default style returns the starter, as `applyStyle` does.
  - Both are exported from `src/engine/style/index.ts`.
- `src/ui/font/useEditedFont.ts`
  - `appliedModel(model, style, chars)` keeps one glyph per character for the current
    starter and style, so changing which characters are needed only builds the new ones. It returns
    a model with just those glyphs plus space, with `fitMetrics` run over the subset (design §5).
  - `canvasChars(text, alphabetOpen)` returns the canvas text plus the open Alphabet tab. The text box
    still forces capitals until task 8, so the text is also added in upper case.
    `ALPHABET_TAB_CHARS = CAPITALS` until task 9 adds the tabs.
  - `useEditedFont(starterId, style, chars)` builds only `chars`.
- `src/ui/panels/Canvas.tsx` passes `canvasChars(text, view.alphabet.open)`.
  `AlphabetWindow.tsx` uses `appliedModel(..., ALPHABET_TAB_CHARS)` and shares the cache.
- `src/ui/font/build.ts`: `buildFontFile(doc, names, onProgress?)` uses `applyStyleChunked`
  in chunks of 10, yielding with `requestAnimationFrame` (a 0 ms timer where there is none).
  `editedModel` (sticker PNG) is unchanged and still builds everything.
- `src/ui/panels/NameFontDialog.tsx`: once the build has run for more than 1 s, each chunk sets the
  status bar notice to "Building your font… n of 76". On success the notice becomes
  "Downloaded …" as before. On failure it is cleared.
- Tests: new `src/engine/style/subset.test.ts` (zonesFor equals the full Base zones, and is
  cached; P11 subset equals full, 3 runs × 6 fonts; P11 chunked equals one build, 2 runs × 6
  fonts with a random chunk size from 1 to 40, same model, same re-parsed export, progress ends
  at 76, yield count). `liveFont.perf.test.ts` now builds `canvasChars("Make some Mischief, 2026!", true)`
  with cached zones.

## Surprise

The first version of P11 compared exported bytes. The models were equal, but the bytes were not.
Each export writes the current time into `head`, so two exports a moment apart differ. A
failure made fast-check shrink with 8-second runs, and the worker was killed at my timeout.
The test now re-parses both exports with opentype.js and compares each glyph's name, width and
path commands, as testing.md asks. The design says the result is "byte-identical"; in practice it
is identical except for the export timestamp.

## What I ran

- `npx tsc --noEmit`: clean.
- `npx vitest run src/engine/style/subset.test.ts src/engine/style/golden.test.ts src/engine/style/zones.test.ts`: 3 files, 51 tests passed.
- `npx vitest run src/engine/style/subset.test.ts -t "exported font"`: 6 passed, after the re-parse fix.
- An earlier run of `src/ui` plus golden: 24 UI and golden files passed (the 25th was the
  byte-compare version of subset.test.ts, since fixed).
- `npm run test:perf`: 4 passed. Timings (best of 3, apply + export, about 42 on-screen characters):
  - Poppins: default 5 ms, moderate 11 ms, heavy 245 ms
  - Creepster: default 14 ms, moderate 11 ms, heavy 242 ms
  - The default style exports the full starter. The test bound is 500 ms. The heavy style on
    Poppins was already above the 100 ms target with A–Z only (155 ms, DEVLOG Day 3 open point).
    It now builds about 42 characters, which costs more time than 26 did.
- `npm run build`: passed (only the existing chunk-size warning).
- `timeout 3000 npm test`: 59 files, 862 tests passed, 587 s.
- No vitest processes left running.
