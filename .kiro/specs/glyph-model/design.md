# Design: glyph model and export round trip

Implements `requirements.md`. Facts this design relies on are measured in
`research.md`; rules shared with later specs are in `.kiro/steering/font-engine.md`.

## Overview

```
public/fonts/<id>/*.ttf|otf
        │  fetch (browser) or readFile (tests)
        ▼
src/fonts/catalog.ts ── metadata for the 6 starter fonts (R5)
        │ ArrayBuffer
        ▼
src/engine/load.ts      opentype.js parse → clean → quad→cubic → normalize   (R1, R2)
        │ FontModel (plain data, no opentype.js objects)
        ▼
   [later specs edit the FontModel here]
        │
        ▼
src/engine/export.ts    validate name → reverse winding → build opentype.Font → .otf   (R3)
        │ ArrayBuffer
        ▼
download in browser / re-parse in tests (R4)
```

`opentype.js` is imported **only** in `load.ts` and `export.ts`. Everything
between works on plain data, so it can be property tested without fonts.

## Data model (`src/engine/types.ts`)

```ts
type Point = { x: number; y: number };

type Segment =
  | { kind: 'line'; to: Point }
  | { kind: 'cubic'; c1: Point; c2: Point; to: Point };

type Contour = { start: Point; segments: Segment[] }; // always closed

type GlyphModel = {
  char: string; // "A".."Z", or " " for space
  unicode: number;
  advanceWidth: number;
  contours: Contour[]; // normalized: outer CW, counters CCW (Y up)
};

type FontMetrics = { unitsPerEm: number; ascender: number; descender: number };

type FontModel = {
  starterId: string; // catalog id, e.g. "poppins"
  metrics: FontMetrics;
  glyphs: GlyphModel[]; // A-Z in order, then space
};
```

- A contour is closed implicitly. The last segment's `to` may differ from
  `start`; closing adds an implied line. A final line whose `to` equals `start`
  is never stored (R2.6).
- Segments are addressed as `(contourIndex, segmentIndex)`. The edge-group spec
  depends on this staying stable, so load is deterministic: same file in, same
  indices out.
- Only `line` and `cubic`. Quadratic curves become cubic on load (R2.3).

## Module design

### `geometry.ts` (pure helpers)

- `quadToCubic(p0, q, p)`: exact conversion, `c1 = p0 + 2/3 (q - p0)`,
  `c2 = p + 2/3 (q - p)`.
- `flatten(contour, stepsPerCurve = 16): Point[]`: polyline for area and
  containment tests. Lines contribute their end point; cubics contribute
  `stepsPerCurve` samples.
- `signedArea(points)`: shoelace formula. Positive = counter-clockwise (Y up).
- `pointInPolygon(p, polygon)`: even-odd ray casting.
- `reverseContour(contour)`: see below.
- `samplePoints(contour)`: points at t = 0, 0.25, 0.5, 0.75, 1 on every
  segment, for tolerance comparisons (R2.4, R4.3).

**Reversing a contour.** Make the implied closing line explicit when the last
`to` is not `start`, walk the segments backwards (each cubic swaps `c1`/`c2`
and ends at the previous node), keep the same `start`, then drop a final line
that returns to `start`. Reversing twice returns the original contour exactly.

### `load.ts`

`loadFont(buffer: ArrayBuffer, starterId: string): FontModel`

1. `opentype.parse(buffer)`. Any throw becomes `FontLoadError` naming the
   file (R1.3). Nothing partial is returned.
2. For each code point A-Z, `font.charToGlyphIndex(char)`. Index 0 means
   missing (R1.6 uses the character map, so Zilla Slab's `uni0041` names work).
   Collect all missing letters, then throw one `MissingGlyphsError` listing
   them (R1.4).
3. Convert path commands to contours (`commandsToContours`):
   - `M` starts a contour, `Z` ends it.
   - `L`: drop when `to` equals the current point (R2.5).
   - `Q`: drop when the control point and `to` equal the current point,
     otherwise `quadToCubic`.
   - `C`: drop when both control points and `to` equal the current point.
   - After `Z`, drop a final line back to `start` (R2.6). Drop contours left
     with no segments.
4. Normalize winding (below).
5. Space glyph: `charToGlyphIndex(" ")`, keep its advance width, no contours.
   If missing, use `round(unitsPerEm / 4)`.
6. Metrics from the parsed font: `unitsPerEm`, `ascender`, `descender` (R1.5).

**Normalizing winding (R2.1).** For each contour, take its first flattened
point. Its depth is the number of _other_ contours whose flattened polygon
contains that point. Testing only against other contours means the point never
has to be inside its own contour, and since contours do not overlap, any point
on a contour gives the same depth. Even depth = outer, so it must be clockwise
(negative signed area). Odd depth = counter, so it must be counter-clockwise.
Reverse contours that disagree. This handles B (two counters), works the same
for TrueType and CFF sources, and does not depend on the source convention.

Limitation: overlapping contours have no well-defined depth. None of the six
bundled fonts have overlaps (`research.md`, check 3). The loader does not try to
fix them.

### `naming.ts`

`resolveFamilyName(typed: string, starter: StarterFont): NameResult`, where
`NameResult = { ok: true; names } | { ok: false; error: NameError }`. It does
not throw. `NameError.reservedName` holds the reserved name that matched, or null.

- Trim. Empty means generate: `"<displayName> Remix"` when
  `starter.reservedNames` is empty, else `"WordArt Revival Custom"` (R3.3).
- Reject when the name contains any reserved name, case-insensitively, and
  return which one (R3.4). Also check the PostScript form: "Ab ril" would
  otherwise become `Abril-Regular`. (Added after review of task 6.)
  Reject when it equals the starter's family name.
- Reject names longer than 31 characters or with control characters. 31 is the
  conservative limit some older apps use for family names. This is our rule,
  not a format requirement.
- `postScriptName`: remove every character outside ASCII 33-126 and every one
  of `[](){}<>/%`, cut the base to 55 characters so `-Regular` always fits,
  then append `-Regular`, 63 characters at most (R3.6). If nothing is left,
  use `WordArtRevivalCustom-Regular`.

### `export.ts`

`exportFont(model: FontModel, names: Names, starter: StarterFont): ArrayBuffer`

1. Glyph 0 is `.notdef`: an empty glyph with advance width
   `round(unitsPerEm / 2)`. Then A-Z, then space (R3.7).
2. Each glyph's contours are reversed into CFF convention (R3.2), then written
   with `moveTo`, `lineTo`, `curveTo`, `close` on an `opentype.Path`. Every
   coordinate is rounded to an integer first. `opentype.js` rounds each
   _relative_ CFF move, so fractional points (from quadratic-to-cubic
   conversion) drifted up to 3.2 units on Bungee and broke R4.3 until this was
   added in task 8. Edge-group work should check that rounding does not
   collapse very small segments.
3. `new opentype.Font({...})` with the model's metrics, `familyName`,
   `styleName: "Regular"`, `postScriptName`, and credit fields (R3.5):
   - `copyright`: the starter's copyright line, plus
     `"Modified with WordArt Revival."`
   - `license`: `"SIL Open Font License 1.1"`, `licenseURL`:
     `"https://openfontlicense.org"`
   - `designer`: the starter's designer, `description`: `"Based on <starter>."`
4. `font.toArrayBuffer()`. The library writes CFF (`OTTO`), so the file is
   `.otf` (R3.1). `unitsPerEm` is passed through unchanged (R3.8).

The browser download (`Blob`, object URL, `<a download>`) belongs to the UI
spec. This spec only produces the bytes.

### `src/fonts/catalog.ts`

```ts
type StarterFont = {
  id: string; // folder name in public/fonts
  displayName: string; // "Poppins"
  file: string; // "Poppins-Regular.ttf"
  designer: string;
  copyright: string;
  sourceUrl: string;
  license: 'OFL-1.1';
  licenseFile: string; // "OFL.txt"
  reservedNames: string[];
};
```

A constant array of the six fonts, with values copied from each `CREDITS.md`.
R5.2 is enforced by a test, not at runtime: the test checks that every
catalog entry's font file and license file exist on disk, so a font without a
license cannot be merged. `loadStarter(id)` fetches `/fonts/<id>/<file>` and
calls `loadFont`.

## Error handling

| Case                | Behavior                                                       |
| ------------------- | -------------------------------------------------------------- |
| File will not parse | `FontLoadError` with file name and parser message (R1.3)       |
| Missing letters     | `MissingGlyphsError` listing every missing letter (R1.4)       |
| Bad export name     | `NameError` naming the reserved word or the rule broken (R3.4) |
| Fetch fails         | Error from `loadStarter` naming the URL. UI shows it           |

Errors are typed classes so the UI spec can show specific messages.

## Testing strategy

Tests run in Node with Vitest. Real-font tests read the files in
`public/fonts/` directly.

**Example tests (real fonts)**

- Each of the six fonts loads, has 26 letters plus space, and keeps
  `unitsPerEm` (R1.1, R1.5). Zilla Slab covers lookup by Unicode (R1.6).
  Source Sans 3 covers the CFF path (R1.2).
- A corrupt buffer gives `FontLoadError`. A font missing letters gives
  `MissingGlyphsError` with the right list (R1.3, R1.4).
- Round trip for each font: load, export, re-parse, load again. Glyph count
  and advance widths are equal. Every sample point is within 1 font unit (R4.1
  to R4.3). Comparing load-of-export with the original load means both sides
  go through the same cleanup and normalization.
- Exported `.otf` starts with `OTTO`, re-parses with `outlinesFormat === "cff"`,
  and its outer contours read counter-clockwise (R3.1, R3.2).
- Name table holds the family name, the starter's copyright and the license
  (R3.5).
- Catalog test: every entry's font and license file exist (R5).

**Property tests (`fast-check`)**

Generator: closed contours built from a circle of `n` points (3 to 12), with
random radii (so shapes are star-like but never self-intersecting), random
center, random choice of line or cubic per segment, and random direction. A
glyph is one outer contour plus 0 to 2 smaller counters placed fully inside
it, also with random direction.

| Property                                                                        | Requirement     |
| ------------------------------------------------------------------------------- | --------------- |
| P1 normalize is idempotent                                                      | R2.1            |
| P2 normalize preserves absolute area                                            | R2.1            |
| P3 model → opentype path → model is stable within 1 unit                        | R2.4            |
| P4 export then parse keeps advance widths (widths 0 to 4 × unitsPerEm)          | R4.2            |
| P5 resolved names never contain a reserved name, any typed string               | R3.4            |
| P6 loaded glyphs have no zero-length segments (inputs with injected duplicates) | R2.5            |
| P7 exported outer contours are counter-clockwise                                | R3.2            |
| P8 `reverseContour` twice is the identity                                       | geometry helper |

P5 uses `fc.string()` plus strings built around each reserved name with
random case and padding, so it does not rely on luck to hit them.

**External validation (not in `npm test`)**

- R4.4: export all six fonts with a small script, then validate each with
  FontForge MCP `ff_validate`. Compare against the starter font: no new
  problems allowed. Recorded in the DevLog.
- R4.5: `tools/validate_font.py` on each export.

These need FontForge and Python, which judges and CI may not have, so they are
dev-time checks, run once per spec completion.

## Decisions and alternatives

| Decision                                 | Alternative                     | Why                                                                        |
| ---------------------------------------- | ------------------------------- | -------------------------------------------------------------------------- |
| Convert quadratic to cubic on load       | Keep both curve types           | Later geometry (offsetting, skewing) handles one type. Conversion is exact |
| Winding by containment depth             | Largest contour is outer        | Depth handles B and letters with several outer parts                       |
| Reverse to CFF on export                 | Store CFF convention internally | Internal model matches TrueType, which 5 of 6 fonts use                    |
| Name check is case-insensitive substring | Exact match                     | "creepster remix" still uses the reserved name                             |
| Catalog test for R5.2                    | Runtime license fetch           | Fails before merge instead of in front of a user                           |
