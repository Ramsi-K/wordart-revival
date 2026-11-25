# Subset builds and chunked download (spec 6, task 7)

The live preview now builds only the characters on screen (canvas text plus the open Alphabet tab). Download font builds all 76 characters in chunks of 10, yielding between chunks, and shows "Building your font… n of 76" after 1 s. Subset and chunked builds take their Stroke zones from a cached `zonesFor` (12 measuring glyphs), so a glyph comes out the same whichever subset it is built in. Capitals and the golden path are unchanged: the full-font path still computes zones from the whole Base output, and `zones.cap` equals `capHeight(based)`.

Watch for: (1) the heavy style on Poppins takes 245 ms and on Creepster 242 ms against budgets of 100 and 250 ms; the test only bounds 500 ms (confirmed, likely not blocking since the heavy-Poppins overage predates this task); (2) the new UI behaviour (progress notice, per-character cache) has no test (confirmed); (3) the build yields with `requestAnimationFrame`, which pauses in a background tab (possible).

**Verdict**: APPROVED

## High-level view

Zones are the only font-wide input that a subset could change, so the design computes them once from the Base output of `H x b d h k l g j p q y` and passes them in. Both the live subset and the chunked download use them. The unit test shows they equal the zones of the full Base output for all six fonts, and the property test shows subset glyphs equal full-build glyphs.

The Studio keeps one built glyph per character for the current starter and style. Changing the text or switching the tab builds only what is new. The canvas font and the download are built from the same glyph code, so they agree glyph for glyph. Only line metrics differ (subset `fitMetrics` versus full), and the canvas uses a fixed line height.

Download builds through `applyStyleChunked`, which merges chunks in starter order and runs `fitMetrics` over the whole set. The notice appears only after 1 s, and the failure path clears it.

Speed is the open edge. Building about 42 characters instead of 26 raised the heavy-style cost from about 155 ms to about 245 ms on Poppins. That style was already over the 100 ms target.

<details>
<summary>Issues (4)</summary>

1. **Heavy-style budget (likely)** — Heavy style is 245 ms on Poppins (target 100) and 242 ms on Creepster (target 250, plus 80 ms debounce and font decode). The test asserts only < 500 ms. Keep the DEVLOG open point current and have Ramsi check on her laptop; consider asserting the real budgets or lowering them knowingly.
2. **No test for the UI parts (confirmed)** — `appliedModel` cache reuse, `canvasChars`, and the 1 s progress notice and its clearing on failure are untested. Add a small test (a fake slow `buildFontFile`, or a call-count check on `applyStyle`) in a later task.
3. **Hidden-tab stall (possible)** — `nextFrame` waits on `requestAnimationFrame`, which browsers pause in background tabs, so a download started and then switched away from may not finish until the tab is visible. A timer fallback race would avoid it. Verify in a browser.
4. **Design wording and failure notice (confirmed, minor)** — Design §5 says "byte-identical". The export timestamp differs, so the test compares re-parsed glyphs; update the design wording. The failure path also clears any notice that was showing, not just the progress one.

</details>

<details>
<summary>Details</summary>

## Zones from 12 glyphs instead of the full Base output

`applyStyle` with `chars` takes zones from `opts.zones` or `zonesFor(starter, style.base)`. Without `chars` it still uses `measureZones(based)`, and the Stroke `cap` is now read from `zones.cap`. `measureZones` sets `cap` to `capHeight(model)`, so that is the same value as the old `capHeight(based)`. That is why capitals and the 10 golden references are unchanged, which the golden test confirms in the coder's run. The remaining risk is a Base effect that reads other glyphs, which would make the 12-glyph Base output differ from the full one. `zonesFor` is tested only with one Arch/star Base per font, but P11 compares subset glyphs to full glyphs under random styles (`arbStyle`), which exercises zones indirectly. P11 runs only 3 times per font for subsets and 2 for chunks, so coverage of unusual Base values is thin (likely acceptable; each run is slow).

`applyStyle` still recomputes `capHeight` and `measureZones(starter)` on every call for the Base context. That is small next to the pipeline.

## Per-character cache and the Alphabet window

`appliedModel(model, style, chars)` resets its glyph map when the starter model or the style object changes, and otherwise builds only missing characters. It returns a fresh model of the wanted glyphs plus space with `fitMetrics` over that subset. `AlphabetWindow` passes the constant `ALPHABET_TAB_CHARS` and its memo does not depend on a tab, so task 9 must add the tab to the memo dependencies or the grid will not update. The canvas adds `text.toUpperCase()` because the text box still forces capitals; task 8 should remove that.

## Chunked download

`buildFontFile` loads the starter, calls `applyStyleChunked` with size 10 and a frame yield, and exports. The default style returns the starter object, so it exports the full starter as before. The sticker PNG still goes through `editedModel` and builds everything, which is correct since the sticker is not on the live path. The progress callback fires after each chunk, so the first notice appears at the first chunk boundary after 1 s. The sticker and download share no cache, so each full build repeats work; fine at this scale.

## Speed numbers

Best of 3, about 42 characters: Poppins default 5 ms, moderate 11 ms, heavy 245 ms. Creepster default 14 ms, moderate 11 ms, heavy 242 ms. The ordinary slider styles are well inside budget. Only the deliberately heavy style is over, and DEVLOG already records heavy Poppins as an open point (155 ms). The increase comes from the extra characters in the on-screen set, not from the subset mechanism.

</details>

<details>
<summary>File map</summary>

- `src/engine/style/pipeline.ts`: `zonesFor`, `applyStyle` options, `applyStyleChunked`
- `src/engine/style/index.ts`: exports
- `src/engine/style/subset.test.ts`: P11 tests (new)
- `src/ui/font/useEditedFont.ts`: per-character cache, `canvasChars`, `chars` argument
- `src/ui/font/build.ts`: chunked `buildFontFile` with progress
- `src/ui/panels/NameFontDialog.tsx`: "Building your font…" notice
- `src/ui/panels/Canvas.tsx`, `AlphabetWindow.tsx`: pass the characters to build
- `src/ui/font/liveFont.perf.test.ts`: measures the mixed-case canvas text with cached zones

Full diff: `git diff` in the repo root (uncommitted).

</details>
