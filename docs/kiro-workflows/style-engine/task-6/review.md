# Review: task 6 (pipeline and vertical metrics)
Verdict: APPROVED. No blockers.

- `applyStyle` runs tag, Base, Stroke, Warp, Placement, fitMetrics, always from the starter. It returns the starter object for the default style (R1.3, R1.4).
- `fitMetrics` uses exact cubic extrema of the outline after the exporter's rounding, then ceil/floor. It never shrinks the starter metrics (R5.1). The design says 16-step flattening. The coder chose this stricter method and recorded why.
- Exporter check: hhea and sTypo* already followed `model.metrics`. usWinAscent/usWinDescent did not, because opentype.js derives them from the glyph bounds. `export.ts` now sets them through `tables.os2`. This matches design.md's fallback. The coder's notes record it.
- Tests exist: P1 (all fonts), P2, P3 (all six fonts, parse, A-Z, finite coordinates, integer widths), P7 (parses the export, checks all six metric values, checks every glyph's bounds with no slack), a growth example and a performance test. No tests were weakened or deleted, because all test files are new.
- Recorded evidence: npm test passed, 16 files and 247 tests. npm run build exited 0.
- Playground, golden references and spec files are untouched (git status shows only export.ts, opentype.d.ts and the new style files).
- Non-blocking: the Poppins Stroke stage takes about 133 ms in Node. R1.6 is judged in the browser in task 9. The DevLog entry for the exporter finding is not written yet. It must be added when this task is committed.
