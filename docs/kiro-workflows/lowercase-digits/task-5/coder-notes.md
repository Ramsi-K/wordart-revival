# Task 5 coder notes (spec 6, Pixel maximums)

## Done
- `tools/pixel-ladder.ts`, `tools/render-pixel-ladder.py`, `npm run pixel-ladder` (config entry in `tools/vitest.export.config.ts`). Sheets: `scratch/pixel-ladder/<font>.png`, 76 characters at grids 40, 50, ... up to each font's old maximum (the old tops are kept in the tool).
- Stop (a): sheets sent to Ramsi. Her answer (Day 5): poppins 80, bungee 100, abrilfatface 60, creepster 80, sourcesans3 60, zillaslab 60. Also approved: per-character fallback.
- `src/engine/style/pixel.ts`: new `PIXEL_MAX_BY_STARTER` (all 6 fonts). `applyPixel` now snaps each character at the clamped grid; if any contour vanishes (zero area, under 3 points, or turned inside out) it tries each whole grid below, one unit at a time, and keeps the first that keeps every contour. Otherwise it keeps the requested result. Characters that only break apart keep their contours, so they do not trigger it. Deterministic.
- `pixel.test.ts`: loads all 76 characters; new proof that no character and no piece goes blank at every whole grid 10..max for all 6 fonts; a and e stay on the requested grid at the maximum; guard test (presets and golden examples vs maximums; ARCADE AFTERLIFE 65 < Bungee 100, so stop (b) not needed); on-grid and hand-made-contour tests updated for the fallback.
- `EffectsToolbar.test.tsx`: Source Sans 3 slider maximum 80 -> 60 (expected consequence).
- Docs: requirements R5.4 and R5.5, design §4, tasks.md task 5 (ticked).

## Ran
- `timeout 3000 npm test`: 840 passed, 1 failed (the EffectsToolbar maximum above, fixed afterwards). 57 of 58 files passed, including golden on A-Z.
- After the fix: `npx vitest run src/ui src/engine/style/golden.test.ts src/engine/style/pixel.test.ts`: 25 files, 378 tests passed.
- `npm run build`: passed.
- No golden reference changed; no capital in a golden or preset changed (golden test green). No vitest processes left.
