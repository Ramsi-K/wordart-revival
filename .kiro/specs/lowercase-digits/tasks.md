# Tasks: lowercase, digits and punctuation

Every task leaves `npm run build` passing, the app working and the 10 golden examples unchanged
on A to Z. Engine tasks (1–7) run the affected test files while iterating, then the full suite
once before review. UI tasks (8–10) follow the light test rule in `.kiro/steering/tech.md`
(`npx vitest run src/ui src/engine/style/golden.test.ts`). The full suite runs once more in task
12. Requirements refer to `requirements.md`, properties and sections to `design.md`.

Tasks 5 and 11 stop for Ramsi's choices.

- [x] 1. Check the other four starter fonts
  - Rerun the pilot checks from `research.md` (rules, effect sheets, FontForge sample) on Bungee,
    Creepster, Source Sans 3 and Zilla Slab. Add the results to `research.md` and the sheets to
    `pilot/`.
  - If a font shows a problem the pilot didn't, stop and report it before task 2.
  - No app or engine code changes.
  - _Requirements: R1, R2_

- [x] 2. Character set in the engine and the export
  - `src/engine/charset.ts` (design §1): `CHARSET`, the groups and `groupOf`.
  - `loadFont(buffer, id, chars = CHARSET)`. `MissingGlyphsError` lists the missing characters.
    Export order follows `CHARSET`. Update the `FontModel` doc comment.
  - `golden.test.ts` compares by character and reads references with `CAPITALS` (design §7).
  - P3 checks the whole set. Update the export checks in `.kiro/steering/font-engine.md` from
    "A-Z" to "the character set".
  - The Studio keeps showing capitals for now. The text box still forces capitals until task 8,
    so the app is unchanged for users.
  - Tests: `charset.test.ts` (all 6 starters have the set); `load.test.ts` and `export.test.ts`
    for 77 glyphs in order, with round-trip widths; golden test passes unchanged.
  - _Requirements: R1, R8.1_

- [x] 3. Font zones and Top/Bottom rule B
  - `measureZones` and `bodyTop` in `metrics.ts`. `StageContext.zones`, measured on the Base
    output (design §2).
  - `groupWeight` uses the body of the glyph being stroked. `highlightEdges` takes the zones, and
    the Alphabet panel passes them.
  - Tests: zones per starter match the pilot table (`research.md`); P8 (capitals unchanged);
    Top and Bottom weights at x-height, baseline, ascender and descender for a lowercase glyph;
    golden test unchanged.
  - _Requirements: R3_

- [x] 4. Shapes option C
  - `envelopeGlyph` takes a per-character span: capitals and digits `[0, cap]`, lowercase and
    symbols their own ink extent, flat marks one width (design §3).
  - Tests: P9 (≥ 25% ink kept, every envelope, every strength, every character, all 6 fonts);
    capitals identical to before (P8 covers it); golden test unchanged.
  - _Requirements: R4_

- [x] 5. Pixel maximums (stops for Ramsi)
  - `tools/pixel-ladder.ts` and the `npm run pixel-ladder` script: per starter, all 76 characters
    at grids 40, 50, 60 and so on up to today's maximum (design §4).
  - **Stop:** send the sheets to Ramsi and wait for her maximum per font. Zilla Slab's ladder must
    show `- : ! '` at every grid (they vanish at 80 and 120 today, see `research.md`), and the
    maximum she picks for Zilla must keep them visible.
  - Then set `PIXEL_MAX_BY_STARTER` with her choices and the date in the comment.
  - Guard test: no preset or golden example uses a grid above its font's maximum. If one does,
    stop and ask.
  - Done with Ramsi on Day 5: maximums Source Sans 3 60, Poppins 80, Bungee 100, Abril Fatface 60,
    Creepster 80, Zilla Slab 60. She also approved a per-character fallback in `applyPixel`: a
    character that would lose a whole piece (hyphen, dot of i or j, dots of `! ? : ;`) uses the
    largest whole grid at or below the requested one that keeps every piece (design §4).
  - Tests: `pixel.test.ts` proves no character and no piece of a character goes blank at any whole
    grid up to each maximum, for all 76 characters and all 6 fonts. The guard test passes
    (ARCADE AFTERLIFE's 65 is below Bungee's 100).
  - _Requirements: R5_

- [x] 6. Holes and thinning on the new characters
  - Extend the hole and thinning tests to all 76 characters: P10 (holes stay inside), P4
    (thinning never inside out).
  - Fix only what fails. The pilot found a hole poking out of Abril's g at +200 and in two
    Surprise styles.
  - Tests: P10, P4 for all 6 fonts; P2, P3 and P7 still pass.
  - _Requirements: R2.3, R2.4_

- [ ] 7. Subset builds and chunked download
  - `applyStyle(starter, style, { chars, zones })` and a cached `zonesFor(starter, base)` (design
    §5).
  - `useEditedFont` builds the canvas text plus the open Alphabet tab, with a per-character
    cache.
  - `buildFontFile` builds in chunks of 10 with yields between them. If it takes longer than 1 s,
    the status bar shows "Building your font… n of 76".
  - Tests: P11 (subset equals full; chunked equals one build); `liveFont.perf.test.ts` meets the
    R15.1 budgets with "Make some Mischief, 2026!".
  - _Requirements: R6_

- [ ] 8. Mixed-case typing
  - Remove the forced capitals in `TextBox.tsx` and `plainLayout.ts`. The sticker and the Fill
    hit test use the same text.
  - Status bar notice the first time a character outside the set is typed. The default text stays
    MAKE SOME MISCHIEF.
  - Tests: typed case is kept and saved; sticker PNG has lowercase ink; `%` is dropped and the
    notice appears once; old saved documents still open.
  - _Requirements: R7.1, R7.4_

- [ ] 9. Alphabet panel tabs
  - Tabs `ABC`, `abc` and `123 & symbols` (98.css tabs, 11px). `view.alphabet.tab`, default
    `ABC`. Same panel size, 7 columns.
  - Edge highlighting works on every tab. Only the open tab is built (task 7).
  - Playwright screenshot of each tab for Ramsi.
  - Tests: tabs switch and show the right characters in order; highlighting on a lowercase tab;
    the tab is remembered when the panel closes and reopens.
  - _Requirements: R7.2_

- [ ] 10. Help, README and DevLog
  - How to use and Install your font list the character set (R7.3). README: what the downloaded
    font contains.
  - DevLog entry for the spec so far.
  - Tests: Help dialog text test updated.
  - _Requirements: R7.3_

- [ ] 11. Golden references for the new characters (stops for Ramsi)
  - `npm run golden-sheets`: for each of the 10 golden examples, a sheet of its new characters
    and a mixed-case line.
  - **Stop:** Ramsi approves the sheets, or asks for changes.
  - After approval: `npm run golden` rebuilds the references with the full set,
    `tools/render-golden.py` (FontForge venv Python) updates the images, and the golden test compares all 76.
  - Tests: golden test passes on the full set.
  - _Requirements: R8.2_

- [ ] 12. Final check
  - Full suite once (`timeout 3000 npm test`) and `npm run test:perf`.
  - FontForge validation of one exported font per starter with a few effects: no open or
    wrong-direction contours.
  - `npm run build` and `npm run zip:itch`. Playwright run through the Studio with mixed-case
    text, every Alphabet tab and both downloads.
  - Tick the tasks, update `research.md` with the final numbers.
  - _Requirements: all_
