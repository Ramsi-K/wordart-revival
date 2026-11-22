# Tasks: glyph model and export round trip

Each task leaves `npm test` and `npm run build` passing. Tests are written with
the code in the same task. Requirement numbers refer to `requirements.md`,
properties to the table in `design.md`.

- [x] 1. Data model and geometry helpers
  - Create `src/engine/types.ts` with `Point`, `Segment`, `Contour`, `GlyphModel`, `FontMetrics`, `FontModel` as in the design.
  - Create `src/engine/geometry.ts`: `quadToCubic`, `flatten`, `signedArea`, `pointInPolygon`, `reverseContour`, `samplePoints`.
  - Create the shared `fast-check` contour and glyph generators in `src/engine/test-generators.ts` (star-shaped outer contour, 0-2 counters inside, random segment kinds and directions).
  - Tests: example tests for each helper; P8 (`reverseContour` twice is identity); `quadToCubic` matches the quadratic at sampled t within 1e-9.
  - _Requirements: R2.2, R2.3_

- [x] 2. Winding normalization
  - `normalizeWinding(contours)` in `src/engine/normalize.ts` using containment depth.
  - Tests: an O with both contours in the wrong direction gets fixed; a B with two counters; P1 (idempotent), P2 (absolute area preserved).
  - _Requirements: R2.1_

- [x] 3. Path commands to contours, with cleanup
  - `commandsToContours(commands)` in `src/engine/load.ts`: M/L/Q/C/Z handling, drop zero-length segments, drop the redundant closing line, drop empty contours, quadratic to cubic.
  - Tests: hand-built command lists with `M 99,714 L 99,714` style duplicates; P6 with injected duplicate commands; P3 (model to path to model is stable within 1 unit).
  - _Requirements: R2.3, R2.4, R2.5, R2.6_

- [x] 4. Starter font catalog
  - `src/fonts/catalog.ts` with the six fonts. Values copied from each `public/fonts/<id>/CREDITS.md`.
  - Test: every entry's font file and license file exist on disk; ids are unique; reserved names match the `CREDITS.md` files.
  - _Requirements: R5.1, R5.2_

- [x] 5. Load a starter font
  - `loadFont(buffer, starterId)`: parse, look up A-Z by Unicode, convert, normalize, add space, keep metrics. `FontLoadError` and `MissingGlyphsError`.
  - Tests with the real files: all six load with 26 letters plus space; `unitsPerEm` kept (1000 and 1024); Zilla Slab loads by Unicode; Source Sans 3 (CFF) loads; corrupt buffer and missing-letter cases give the right errors with the right details.
  - _Requirements: R1.1-R1.6, R2.1_

- [x] 6. Export names
  - `resolveFamilyName(typed, starter)` in `src/engine/naming.ts`, with `NameError`.
  - Tests: generated fallbacks for a font with and without reserved names; rejection message names the reserved word; PostScript name rules; P5 with targeted reserved-name strings.
  - _Requirements: R3.3, R3.4, R3.6_

- [x] 7. Export to .otf
  - `exportFont(model, names, starter)` in `src/engine/export.ts`: `.notdef`, A-Z, space, reverse to CFF winding, name and credit fields.
  - Tests: output starts with `OTTO` and re-parses as CFF; outer contours counter-clockwise (P7); name table has family name, copyright and license; `unitsPerEm` kept; P4 (advance widths survive).
  - _Requirements: R3.1, R3.2, R3.5, R3.7, R3.8_

- [x] 8. Round trip on all six fonts
  - Test: for each starter font, load, export, re-parse, load again. Same glyph count, same advance widths, every sample point within 1 font unit.
  - _Requirements: R4.1, R4.2, R4.3_

- [x] 9. External validation (dev-time, manual)
  - Script `tools/export-starters.ts` (run with `npm run export:starters`) that writes an unedited export of each starter font to `scratch/exports/`.
  - Validate each export with FontForge MCP `ff_validate` and compare with the starter font's own result: no new problems.
  - Run `tools/validate_font.py` on each export.
  - Record the results in `DEVLOG.md`.
  - _Requirements: R4.4, R4.5_
