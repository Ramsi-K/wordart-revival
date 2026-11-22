# Risk checks for spec 1 (glyph model)

Run on Day 1 with `opentype.js` 2.0.0 and FontForge 20251009 through the
FontForge MCP. Test fonts: Arial (TrueType, local system font, used only for
testing and never bundled) and Adobe Source Sans 3 Regular (CFF, OFL) as a
reference for a professionally made CFF font. Scripts were throwaway files in
`scratch/` (gitignored); the method and results are recorded here.

## Check 1: do quadratic curves survive CFF export?

**Method:** parse Arial, copy A O B R S g a e into a new font, export with
`opentype.js`, re-parse, compare. Then open the export in FontForge and run
validation on each glyph, with Arial's own glyphs as a control.

**Results**

- Curves are converted, not flattened. Source commands `Q` become `C` in the
  export. Contour counts and advance widths match exactly for all 8 glyphs.
- Enclosed area differs by at most 2.8e-4 relative (letter e). Cause: CFF
  stores integer coordinates, so TrueType's implied half-unit points (for
  example 447.5) are rounded (to 448). This is within the 1 font unit tolerance.
- **Defect found:** FontForge flagged every exported glyph as self-intersecting,
  while the same Arial glyphs validated clean. Cause: the `opentype.js` TrueType
  parser emits zero-length `L` commands (for example `M 99,714` followed by
  `L 99,714`), and the CFF writer copies them. Arial's O had 8 of them.
  Dropping zero-length segments before export removed every self-intersection
  report.

## Check 2: CFF winding direction

**Method:** export the cleaned glyphs twice, once with the source winding and
once with every contour reversed. Validate both in FontForge. Separately, read
the outer-contour direction (shoelace sign, Y up) of A O B R with `opentype.js`
in Arial, Source Sans 3, and both exports.

**Results**

| Font                  | Format   | Outer contour     | FontForge validate       |
| --------------------- | -------- | ----------------- | ------------------------ |
| Arial                 | TrueType | clockwise         | clean                    |
| Source Sans 3 (Adobe) | CFF      | counter-clockwise | (reference)              |
| Export, winding kept  | CFF      | clockwise         | wrong direction on all 8 |
| Export, reversed      | CFF      | counter-clockwise | clean (except g, below)  |

- `opentype.js` does **not** convert winding. It writes whatever direction it
  is given, so the exporter must reverse contours itself.
- The reversed export matches Adobe's CFF convention and validates clean.
- `g` reports "missing extrema" in both Arial and our export, so it is
  inherited from the source and not caused by the pipeline.

## Decisions for the design

1. On load, drop zero-length segments (a line, or a curve whose control points
   all equal its endpoints, that starts and ends at the same point).
2. On load, drop a final line that only returns to the contour start, since
   close (`Z`) implies it.
3. Internal model keeps the TrueType convention (outer clockwise). On export,
   reverse every contour into the CFF convention (outer counter-clockwise).
4. Round-trip comparisons use a 1 font unit tolerance because CFF rounds to
   integers. Advance widths are compared exactly.
5. FontForge validation is the acceptance check for exports (R4.4).
   "Missing extrema" is compared against the starter font, not required to be zero.

## Check 3: starter font shortlist

**Method:** downloaded 9 OFL candidates (Google Fonts repo, plus Adobe's
Source Sans 3 release). FontForge `ff_python` inspected A-Z in each: missing
letters, contour and point counts, composite references and validation state.
A comparison sheet rendered `HOARGMSQ WORDART` in every candidate (Pillow from
the FontForge MCP venv) to compare construction, proportions, contrast,
openings, endings and spacing.

**Results**

| Font               | Outlines | A-Z contours / points | Reserved Font Name   | Decision                                                                                  |
| ------------------ | -------- | --------------------- | -------------------- | ----------------------------------------------------------------------------------------- |
| Poppins            | TrueType | 34 / 570              | none                 | **keep**: geometric sans, simple outlines                                                 |
| Source Sans 3      | CFF      | 34 / 523              | Source               | **keep**: humanist sans, only CFF source                                                  |
| Zilla Slab         | TrueType | 34 / 720              | none                 | **keep**: slab serif                                                                      |
| Abril Fatface      | TrueType | 34 / 855              | Abril, Abril Fatface | **keep**: extreme stroke contrast                                                         |
| Bungee             | TrueType | 34 / 1009             | none                 | **keep**: chunky, squared display                                                         |
| Creepster          | TrueType | 34 / 3988             | Creepster            | **keep**: Halloween theme. Drips will make edge groups harder                             |
| Varela Round       | TrueType | 34 / 1162             | Varela, Varela Round | drop: too close to Poppins. Rounded ends can be a shape choice instead                    |
| Monoton            | TrueType | 179 / 2372            | Monoton              | drop: letters are parallel lines (Q has 14 contours), so thickness edits would merge them |
| UnifrakturMaguntia | TrueType | 36 / 2764             | UnifrakturMaguntia   | drop: too complex for the MVP                                                             |

- All 9 had full A-Z, no composite glyphs, and no direction, open-contour or
  self-intersection problems in their source outlines.
- Zilla Slab's glyphs are named `uni0041` and so on. The loader must use the
  character map (requirement R1.6).

**Winding and cleanup across the six bundled fonts** (read with `opentype.js`):

| Font                | Outer contours       | Zero-length segments in A-Z |
| ------------------- | -------------------- | --------------------------- |
| Abril Fatface       | 26 clockwise         | 94                          |
| Bungee              | 26 clockwise         | 248                         |
| Creepster           | 26 clockwise         | 729                         |
| Poppins             | 26 clockwise         | 73                          |
| Source Sans 3 (CFF) | 26 counter-clockwise | 0                           |
| Zilla Slab          | 26 clockwise         | 74                          |

This confirms the design decisions above on real starter fonts: CFF sources
are reversed on load, and zero-length segments come only from TrueType parsing.

## Side note

In this shell environment, `node` scripts that write with `console.log` while
stdout is redirected exited with "stdout is not a tty" and no output. Writing
results to a log file worked. Unrelated to the font pipeline, noted so it does
not cost time again.
