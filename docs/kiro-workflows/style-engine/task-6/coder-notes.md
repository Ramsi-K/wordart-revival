# Task 6: Pipeline and vertical metrics (coder notes)

## Exporter and model.metrics (for the DevLog)

**The exporter did NOT fully follow `model.metrics`. I fixed it.**

Checked in `node_modules/opentype.js/dist/opentype.mjs` (2.0.0, `fontToSfntTable`):

- `hhea.ascender` / `hhea.descender` = `font.ascender` / `font.descender` (followed model.metrics already).
- `OS/2.sTypoAscender` / `sTypoDescender` = the same (followed already).
- `OS/2.usWinAscent` / `usWinDescent` = **glyph bounding box** (`globals.yMax`, `abs(globals.yMin)`), not the
  ascender/descender. Windows uses these for clipping and line spacing.

Fix in `src/engine/export.ts`: pass `tables: { os2: { usWinAscent: ascender, usWinDescent: -descender } }`
to `new opentype.Font` (opentype.js merges `font.tables.os2` over the generated values). P7 now asserts all
six values equal `model.metrics` in the parsed export. Before the fix P7 failed on all six fonts, e.g.
Poppins `usWinAscent` 424 instead of 1050 for a squashed style.

Starter A-Z ink is inside each starter's ascender/descender (docs/kiro-workflows/style-engine/task-6/starter-metrics.txt),
so the default style (which skips `fitMetrics`) is safe with the new usWin values. Example: Poppins
asc 1050 / desc -350, ink 706 / -132; Creepster asc 974 / desc -223, ink 766 / -32.

## What changed

- `src/engine/style/metrics.ts`: `capHeight` (ported from `playground/thicken.ts`, same code) and `fitMetrics`.
- `src/engine/style/pipeline.ts`: `applyStyle` (tag, Base, Stroke, Warp, Placement, fitMetrics). Default style
  returns the starter object before doing any work.
- `src/engine/style/index.ts`: public exports.
- `src/engine/export.ts`: usWinAscent/usWinDescent fix above.
- `src/engine/opentype.d.ts`: typings for `tables` option, `font.tables`, `glyphs.length`, `Glyph.getBoundingBox`.
- `src/engine/style/pipeline.test.ts`: P1, P2 (15 runs per font), P3 (40 runs per font), P7 (25 runs per font,
  parses the export, checks hhea/OS/2 values and every glyph's exact bounding box), metric growth example,
  `fitMetrics` identity, `capHeight` sanity.
- `src/engine/style/pipeline.perf.test.ts`: performance test (R1.6), 500 ms bound, best of 3 after a warm-up.

Playground untouched (task 8 switches it).

## Spec questions and choices

1. **fitMetrics precision.** The design says "flattened at 16 steps". Sampled points can miss a curve's
   true extremum, and the exporter rounds coordinates, so a 16-step result can sit up to ~1 unit inside the
   exported outline. That breaks R6.3 by a hair. Choice: `fitMetrics` computes exact cubic y-extrema of the
   outline **after rounding every coordinate the way `export.ts` does**, then `ceil`/`floor`. P7 then needs
   no slack (1e-6 only). Result is the same as the design or at most ~1 unit larger.
2. **fitMetrics identity.** Returns its input when ascender/descender do not change (keeps P1-style identity
   for stages that change nothing vertically).
3. **Perf test placement.** In the first run, with the perf test at the end of `pipeline.test.ts` after the
   heavy property tests, Poppins measured 560 ms once. Isolated stage timing (docs/kiro-workflows/style-engine/task-6/perf.txt):
   Poppins ~140 ms total (stroke ~133 ms), Creepster ~150 ms (stroke ~142 ms). Choice: own file (fresh worker),
   warm-up plus best of 3. Bound unchanged at 500 ms. Note for R1.6: Node is already above the 100 ms
   Poppins browser target; the Stroke stage is the cost. The real check is the browser (task 9).
4. **P2 run count.** Not specified; 15 runs per font to keep the suite time reasonable (each run applies twice).

## What I ran

- `npx vitest run src/engine/style/pipeline.test.ts` (first version): 7 failures: P7 on all six fonts
  (usWinAscent, see above) and perf 560 ms. Fixed both.
- `timeout 1500 npm test`: **16 files, 247 tests passed**, exit 0, 305 s (log: docs/kiro-workflows/style-engine/task-6/test.log).
- `timeout 600 npm run build`: **exit 0, "✓ built", no type errors** (run by the parent session after the
  shell tool broke; log: scratch/b6.log).
