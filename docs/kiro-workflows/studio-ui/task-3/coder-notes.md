# Task 3 coder notes (Live font and canvas)

## Added
- `src/ui/font/useStarter.ts`, `useEditedFont.ts` (starter cache, applyStyle memo, debounced export + FontFace `WRLive<n>`, original face `WROriginal<n>`).
- `src/ui/panels/boxes.ts` (pure move/resize/fit/zoom maths), `TextBox.tsx`, `Canvas.tsx`; wired into `StudioApp`; CSS in `styles.css`.
- Tests: `panels/boxes.test.ts` (fast-check properties), `panels/Canvas.test.tsx` (jsdom, only `fetch` stubbed), `font/liveFont.perf.test.ts` (run by `npm run test:perf`; appends timings to `scratch/r15-timings.txt` because the reporter hides console output).
- Design note added to `design.md` (Implementation notes, Task 3). requirements.md unchanged. No new dependencies, engine and golden untouched.

## Choices not in requirements
Min box 40 units; caption 8 units under box, held in canvas, grey; Text tool stores uppercase; temporary view bar (zoom -/+, Fit canvas, Show original outline) until menus/toolbox land; no tool switcher until task 7 (tools tested via state).

## Ran
- `npm test`: 37 files, 506 tests passed (includes golden.test.ts unchanged).
- `npm run build`: passed.
- `npm run test:perf`: 3 passed.

## R15 timings (Node, best of 3, applyStyle + exportFont, no browser FontFace decode)
| style | Poppins | Creepster |
| default | 2 ms | 5 ms |
| wave 30 + slant 10 | 6 ms | 7 ms |
| heavy (arch 80, star holes, thickness x4, width 120, slant, wave, curve 100, bounce, gap) | 155 ms | 162 ms |
Plus 80 ms debounce and browser font decode. Typical slider moves are far inside 100/250 ms. The deliberately heavy style costs about 150 ms in applyStyle on the main thread, so Poppins would miss 100 ms in that extreme case. A worker would not cut that latency (same compute), only keep the page responsive, so none was added. Decision for Ramsi/task 14: confirm in a real browser on her laptop.

## Not verified
No browser run (Playwright) of the canvas; FontFace loading and fit-to-box are untested under jsdom (no layout, no FontFace).

## Review fix
Added DEVLOG.md entry for Task 3 with R15 table and no-worker decision.
