# Round-trip test on all six starter fonts, with integer rounding in export

Task 8 adds `roundtrip.test.ts`, which loads each of the six starter fonts, exports it, re-parses the bytes and loads again. It checks glyph count, unitsPerEm, exact advance widths and sample points within 1 font unit. The first run failed (extra closing line, up to 3.2 units of drift on Bungee). The coder fixed the cause in `export.ts` by rounding absolute coordinates before they reach opentype.js. The diff matches the task and requirements R4.1 to R4.3.

Watch for: the rounding fix in `export.ts` is a production change made while writing a test (confirmed, small, documented in the notes). The test does not check winding, which is covered elsewhere.

**Verdict**: APPROVED

## High-level view

opentype.js rounds relative CFF moves, so fractional coordinates, such as quadratics converted to cubics, accumulated drift along a contour. Rounding absolute coordinates in `toPath` bounds each point error to 0.5 units and closes contours exactly. The new test runs this for every catalog font through the same load path on both sides, as design.md specifies. No spec file changed, and design.md stays valid because the fix lies inside the existing 1-unit tolerance.

<details>
<summary>Issues (2)</summary>

1. **Rounding is not in design.md** (confirmed, minor) — the export-time integer rounding is a behavior choice that the design does not record. Add one line to design.md, or leave it, since it only implements the CFF integer constraint in tech.md.
2. **Rounding can collapse tiny segments** (possible) — rounding could produce zero-length segments on very small edited shapes. The starter fonts pass. Check this when the edge-group work lands.

</details>

<details>
<summary>Details</summary>

## Rounding in toPath

Every coordinate passed to `moveTo`, `lineTo` and `curveTo` is now rounded. This also applies to edited fonts, so exported outlines are always integers. That matches the integer storage in CFF and the rule in tech.md. The change is contained in one helper. The existing export tests pass, per the notes, so none were weakened or deleted (the git diff shows only `export.ts` modified and one new file).

## Test coverage

Three tests per font (18 in total, 15 new in the notes' count by their own tally of 94 overall). They cover glyph count and unitsPerEm plus CFF format, exact advance widths, and the max sample-point distance, which includes matching contour counts and sample counts. Because the point comparison indexes contours and samples in order, a contour reordering would fail loudly. Not tested here: winding direction (the export tests cover it) and external validation (task 9).

</details>

<details>
<summary>File map</summary>

- `src/engine/export.ts`: round absolute coordinates in `toPath`
- `src/engine/roundtrip.test.ts`: new, round trip per starter font

Full diff: `git diff HEAD` plus the untracked test file.

</details>
