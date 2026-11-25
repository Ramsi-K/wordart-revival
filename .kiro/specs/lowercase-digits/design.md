# Spec 6 design: lowercase, digits and punctuation

Status: design approved by Ramsi (Day 5), including Shapes option C. Requirements: `requirements.md` (approved).
Evidence: `research.md` and `pilot/`.

## Principles

- **Capitals never change.** Every rule below is written so that A to Z come out exactly as they
  do today. The 10 golden examples are the proof, together with property P8.
- **Characters are independent.** Every stage already works glyph by glyph. The only shared
  inputs are the font's zones (`StageContext`) and the final line metrics (`fitMetrics`). That
  independence is what makes it possible to build just the characters on screen (R6).
- **No engine change outside the four areas the pilot found:** character set, zones, Shapes and
  Pixel. Melt, Twist, Rough, Flip, Corners, Outline, Inline, holes, Wave, Slant, Bounce and Gap
  are not touched.

## 1. Character set (R1)

New module `src/engine/charset.ts`:

```ts
export const CAPITALS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
export const DIGITS = '0123456789';
export const SYMBOLS = `.,;:!?'"-()&@#`;
export const CHARSET = CAPITALS + LOWERCASE + DIGITS + SYMBOLS; // 76, export order
export type CharGroup = 'capitals' | 'lowercase' | 'digits' | 'symbols';
export function groupOf(ch: string): CharGroup;
```

- **Loading:** `loadFont(buffer, id, chars = CHARSET)` loads `chars` plus space.
  `MissingGlyphsError` lists the missing ones. The optional `chars` argument exists only so the
  golden test can read the old A–Z reference files (section 7).
- **Export:** glyph order becomes `.notdef`, the character set in `CHARSET` order, then space. The
  export checks compare against the edited model as today, now for 77 glyphs.
- **Types:** the `FontModel.glyphs` doc comment changes from "A-Z in order, then space" to "the
  character set in CHARSET order, then space".

## 2. Font zones (R3)

`metrics.ts` gains:

```ts
export type Zones = {
  cap: number;
  xHeight: number;
  ascender: number;
  descender: number;
};
export function measureZones(model: FontModel): Zones; // tops of H, x; max top of bdhkl; min bottom of gjpqy
export function bodyTop(ch: string, z: Zones): number; // xHeight for lowercase, cap for the rest
```

`StageContext` gains `zones: Zones`. `cap` stays, equal to `zones.cap`, so the other stages are
unchanged.

**Measured on the Base output,** as cap height is today (`pipeline.ts` line 24: an Arch envelope
makes H taller, and golden Cathedral depends on that). The pipeline already calls
`capHeight(based)`. It now calls `measureZones(based)` instead.

**Stroke (rule B):** `groupWeight` gets the body top of the glyph being stroked instead of `cap`:

| Group  | Today                               | Spec 6                                |
| ------ | ----------------------------------- | ------------------------------------- |
| Bottom | `smooth((0.6·cap − y) / (0.6·cap))` | `smooth((0.6·body − y) / (0.6·body))` |
| Top    | `smooth((y − 0.4·cap) / (0.6·cap))` | `smooth((y − 0.4·body) / (0.6·body))` |

`smooth` already clamps to 0..1, so ascenders get the full Top and descenders the full Bottom
(R3.3) with no extra code. For capitals `body = cap`, so the formula is the same as today (R3.4).

**Alphabet highlighting:** `highlightEdges(g, group, zones)` uses the same function (R3.5).

## 3. Shapes (R4, option C)

The pilot compared four ways to measure height for the envelope (`pilot/shapes-*.png`):

| Option                                                      | Result                                                                                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| A. Cap height for everything (today)                        | descenders become hairlines; `' "` keep 7–11% of their ink under Triangle, and `,` 8% under Funnel                             |
| B. Body only                                                | descenders are still squeezed, which is worse for j and f                                                                      |
| **C. Each lowercase letter and symbol uses its own height** | descenders and marks stay readable; every character keeps at least 34% of its ink; the lowercase still clearly takes the shape |
| D. Lowercase uses the whole line                            | the lowercase barely bends, and symbols are still squeezed                                                                     |

**Option C (Ramsi's choice, Day 5).** In `envelopeGlyph`, the height `v` runs over a span chosen per character:

- capitals and digits: `[0, cap]`, exactly as today (R4.3)
- lowercase and symbols: the character's own lowest and highest ink, `[minY, maxY]`
- **flat marks**, where `maxY − minY < 0.25·cap` (`- . ,` in some fonts): one width, the profile at
  `v = 0.5`. They are squeezed evenly instead of pinched. Without this rule, Abril's hyphen turned
  inside out under Heart.

The horizontal centre and the top profile (Arch, Heart) work as today.

## 4. Pixel maximums (R5)

- New dev tool `tools/pixel-ladder.ts` (run with `npm run pixel-ladder`). For each starter it
  renders all 76 characters at grids 40, 50, 60 and so on up to today's maximum, into
  `scratch/pixel-ladder/<font>.png`.
- Ramsi picked one maximum per font on Day 5: Source Sans 3 60, Poppins 80, Bungee 100,
  Abril Fatface 60, Creepster 80, Zilla Slab 60. They are in `PIXEL_MAX_BY_STARTER` (`pixel.ts`),
  with the date in the comment.
- **Per-character fallback (R5.4, approved by Ramsi):** `applyPixel` snaps each character at the
  requested grid (clamped to the font's maximum). If any contour of that character vanishes
  (zero area, fewer than 3 points, or turned inside out), it retries the same character at each
  whole grid below, one unit at a time, and keeps the first result in which every contour
  survives. If none does, it keeps the requested result. Other characters are untouched, and a
  character that only breaks apart keeps its contours, so it does not trigger the fallback.
  Capitals at the new maximums are unaffected (golden test unchanged).
- `pixel.test.ts` proves that no character and no piece of a character goes blank at any whole
  grid up to each maximum, for all 76 characters and all 6 fonts.
- **Guard:** a new test fails if any preset or golden example uses a grid above its font's new
  maximum (R5.3). ARCADE AFTERLIFE uses 65 on Bungee. If Ramsi picks a lower maximum for Bungee,
  we stop and decide together.

## 5. Speed (R6)

**Live preview builds a subset.** `applyStyle(starter, style, opts?: { chars?: string; zones?: Zones })`:

- With `chars`, only those glyphs (plus space) go through the pipeline.
- `zones` must come from the **full** starter's Base output, never from the subset. A subset
  without `H` or `x` would otherwise change the zones. `zonesFor(starter, style.base)` computes
  them from the Base stage of just the 12 measuring glyphs (`H x b d h k l g j p q y`). That is
  cheap, and it is cached per starter and Base values.
- The Studio asks for the characters in the canvas text plus the open Alphabet tab. A one-entry
  cache per character (style, starter, char → glyph) means switching tabs only builds the new tab.

The live `.otf` built for the canvas `FontFace` contains just those characters. Its line metrics
come from the subset. The canvas lays text out with a fixed line height (`LINE_HEIGHT = 1.1`), so
the preview looks the same.

**Download builds everything in chunks.** `buildFontFile` applies the style to 10 characters at a
time and yields to the browser between chunks (`await new Promise(requestAnimationFrame)`). Then
it merges the chunks, runs `fitMetrics` and exports. If the build is still running after 1
second, the status bar shows "Building your font… 30 of 76". The result is byte-identical to one
`applyStyle` over everything: stages are per glyph, and placement depends only on each glyph's
own code. A test checks that.

A Web Worker would also work, but it means moving the font files and the engine into a worker
bundle. Chunking is smaller, and the slowest case seen so far (16 s, Abril with Outline stacked
on six other effects) is rare.

## 6. Studio (R7)

- **Typing:** remove `textTransform: 'uppercase'` and `.toUpperCase()` in `TextBox.tsx`, and
  `.toUpperCase()` in `plainLayout.ts`. Characters outside the set are dropped by `layoutSticker`
  as today. The first time one is typed, the status bar notice says "Fonts can contain A–Z, a–z,
  0–9 and . , ; : ! ? ' " - ( ) & @ #". The default text stays **MAKE SOME MISCHIEF**.
- **Alphabet panel:**
  - Tabs row at the top: `ABC`, `abc`, `123 & symbols`. These are 98.css tabs, 11px like the rest
    of the panel.
  - The open tab is kept in `view.alphabet.tab`, default `ABC`, and saved with the session like
    `open`.
  - The grid stays 7 columns, so capitals and lowercase are 4 rows and `123 & symbols` (24
    characters) is 4 rows.
  - Highlighting works on every tab.
- **Help:** How to use and Install your font list the character set in one sentence.
- **Unchanged:** effect icons (live "A"), gallery tiles, presets and the sticker renderer, apart
  from the mixed-case text.

## 7. Golden examples (R8)

- `golden.test.ts` compares glyphs **by character**, for the characters the reference file
  contains, instead of by position. It reads the reference with `loadFont(ref, id, CAPITALS)`.
  The 10 references stay A to Z, so this spec cannot change them.
- A late task renders sheets of each golden example's new characters (`npm run golden-sheets`).
  Only after Ramsi approves them does `npm run golden` rebuild the references with the full set.
  From then on the test compares all 76.

## 8. Properties and tests

Existing properties extended to the full set, for all six fonts:

- **P2** (deterministic) and **P7** (ink inside metrics): unchanged, now 77 glyphs.
- **P3:** "has A-Z" becomes "has every character of `CHARSET`".
- **P4** (thinning never turns a stroke inside out): runs over the new characters too.
  Task 6 found two Creepster spots where the thinning limit's three rays missed the near side
  of a slanted counter: the bar of `b` between its counters (rays read 146 units, the stroke is
  76; all groups -150 kept 25%) and the `i` under its top-left serif (Top -65 kept 35%). For
  lowercase, digits and symbols the limit now also caps the thickness at the largest circle
  that touches the outline and fits in the ink (`ballThickness` in `stroke.ts`). **Capitals keep
  the three-ray measure:** the circle would change A–Z slightly in 147 of 215 checked styles,
  which would alter the golden references, and that needs Ramsi's approval. Outline and Inline
  keep the three-ray measure for every character.
- **Melt feet on lowercase** (task 11, approved by Ramsi on Day 5): Melt grouped a letter's low
  points into feet when they were less than 0.08 cap apart. Abril Fatface's lowercase serifs sit
  closer, so all of MARSH MELT's `m` became one foot 873 units wide and its middle stem slid
  down as a block. For lowercase a foot is now one continuous low run of the outline, so feet
  never merge across a counter (`findFeet` in `melt.ts`; `m` gets 3 feet). Capitals, digits and
  symbols keep the clustering and stay byte-identical (golden test, P8).

New properties:

| Name                       | Property                                                                                                                                     | Generator                                          |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **P8 Capitals unchanged**  | For any style, the capitals of `applyStyle(full)` equal `applyStyle(capitals only, zones of full)` and match today's A–Z results             | `arbStyle` × starter                               |
| **P9 Shapes keep ink**     | For every envelope at any strength, every character keeps ≥ 25% of its ink (nonzero area)                                                    | envelope id × strength 0–100 × starter × character |
| **P10 Holes stay inside**  | For every hole shape and size, every new hole of every character lies inside its outer contour                                               | hole id × size 30–150 × starter                    |
| **P11 Subset equals full** | For any style and any character subset, the subset glyphs equal the same glyphs from a full build, and a chunked build equals one full build | `arbStyle` × subset of `CHARSET`                   |

`numRuns` stay as today. The pilot measured 2.5–2.9× more time per style, so the full suite
should take about 6 minutes instead of 2.5, still within `maxWorkers: 6`. UI tasks keep the light
test rule from `tech.md`, and the full suite runs once at the end.

Other tests:

- `charset.test.ts`: all 6 starters have the full set.
- UI tests: case is kept, sticker text is mixed case, the out-of-set notice appears, the tabs
  switch, and the edge highlighting works on every tab.
- `liveFont.perf.test.ts`: the R15.1 budgets with the canvas text "Make some Mischief, 2026!".

## 9. Risks

1. **Presets with a Shape.** Option C changes how lowercase and symbols bend, never capitals or
   digits. The 12 gallery tiles show capitals only, so they look the same. A preset applied to
   mixed-case canvas text shows the new lowercase bending, which is new behaviour, not a change.
2. **Speed with Outline.** The subset preview keeps sliders fast. Making Outline itself faster
   is out of scope.
3. **Pixel maximum below a preset's grid.** The guard test stops it, and we decide with Ramsi.

## Decisions

1. **Shapes:** option C (Ramsi, Day 5).
