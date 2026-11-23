# Tasks: style engine

Each task leaves `npm test` and `npm run build` passing and the playground
working. Requirements refer to `requirements.md`, properties to `design.md`.
Port behavior from `src/playground/` faithfully; do not "improve" it except
where a requirement says so (R2.6, R3.9 check, R5).

- [x] 1. Style format
  - `src/engine/style/style.ts`: `Style` type, `STYLE_RANGES`, `DEFAULT_STYLE`, `readStyle`, `writeStyle`, `isDefaultStyle`.
  - Tests: each golden `style.json` reads with no errors; out-of-range and missing values; non-objects rejected; P8 with `fc.anything()`.
  - _Requirements: R1.1, R7_

- [x] 2. Construction tags and contour operations
  - `src/engine/style/tags.ts` (`tagModel` plus the prototype's helpers) and `src/engine/style/contour-ops.ts` (`subdivide`, `warpContour`, edge helpers), ported from the prototype.
  - Tests: `tagModel` tags every segment of all six fonts; P6 for every envelope (using `subdivide` + `warpContour` directly).
  - _Requirements: R3.2_

- [x] 3. Base stage with the hole-overlap fix
  - `src/engine/style/base.ts`: `applyBase`, envelopes and hole shapes. Holes check against already-placed new holes (design "Base").
  - Tests: defaults return the input object; P5 for every hole shape and size; named regression tests for the three B overlap cases.
  - _Requirements: R2_

- [x] 4. Stroke stage
  - `src/engine/style/stroke.ts`: `applyStroke`, group weights, thinning limit with cache, `groupEdgeCounts`, `highlightEdges`.
  - Tests: defaults return the input; P4 (minimum stroke width); Creepster reports 2 horizontal edges; zero inside-out contours at -150 on every group in all six fonts with the default limit.
  - _Requirements: R3_

- [x] 5. Warp and Placement stages
  - `src/engine/style/warp.ts` and `placement.ts`, split from the prototype's `applyShape` with the same order of operations.
  - Tests: each at defaults returns its input; integer, non-negative advance widths; wave and curve bend straight edges.
  - _Requirements: R4_

- [x] 6. Pipeline and vertical metrics
  - `src/engine/style/metrics.ts` (`capHeight`, `fitMetrics`), `pipeline.ts` (`applyStyle`), `index.ts`.
  - Confirm the exported `hhea`/`OS/2` ascender and descender follow `model.metrics`; fix in the exporter if not. Record which in the DevLog.
  - Tests: P1, P2, P3 (all six fonts), P7 (parse the export and check every glyph's bounds); performance test.
  - _Requirements: R1, R5, R6.1, R6.3_

- [x] 7. Golden example test
  - `src/engine/style/golden.test.ts` as in the design (Hausdorff distance, 2 units).
  - If a golden fails only because of the R2.6 hole fix or the R3.9 thinning-limit fix (task 4), do not change the reference. Write both images to `scratch/golden-diff/` and stop with a clear message, so Ramsi can approve (R9.4).
  - _Requirements: R9.3, R9.4, R6.4_

- [x] 8. Switch the playground to the engine
  - `Playground.tsx` imports from `src/engine/style/`. Delete `src/playground/tags.ts`, `base.ts`, `thicken.ts`, `shape.ts` and move any tests that still matter. Keep the thinning-limit slider and Copy settings (R8, R9.1). `tools/make-golden.ts` keeps using the prototype only if task 7 is still waiting for approval; otherwise point it at `applyStyle`.
  - Check in the browser that the four golden styles, pasted into the playground, look like their reference images.
  - _Requirements: R8, R9.1_

- [x] 9. Dev-time validation (manual)
  - FontForge MCP `ff_validate` on the four golden exports: no open or wrong-direction contours.
  - Ramsi checks the four golden fonts in Chrome, Firefox, and installed on Windows; record results and measured browser timings (R1.6) in the DevLog.
  - _Requirements: R6.2, R6.5, R1.6_
