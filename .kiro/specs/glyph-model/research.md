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

| Font | Format | Outer contour | FontForge validate |
|---|---|---|---|
| Arial | TrueType | clockwise | clean |
| Source Sans 3 (Adobe) | CFF | counter-clockwise | (reference) |
| Export, winding kept | CFF | clockwise | wrong direction on all 8 |
| Export, reversed | CFF | counter-clockwise | clean (except g, below) |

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

## Side note

In this shell environment, `node` scripts that write with `console.log` while
stdout is redirected exited with "stdout is not a tty" and no output. Writing
results to a log file worked. Unrelated to the font pipeline, noted so it does
not cost time again.
