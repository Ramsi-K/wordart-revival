# Task 2 coder notes (State, undo/redo, persistence)

Changed (uncommitted, tasks.md not ticked):
- `src/ui/state/history.ts`, `studio.ts`, `persist.ts`, `StudioContext.tsx` (new)
- `src/ui/StudioApp.tsx`: reducer + context, debounced (500 ms) autosave, `#s=` loading (wins over autosave), hash cleared after load, first warning shown in status bar
- Tests: `src/ui/state/state.test.ts` (history, reducer, persistence, both fast-check properties: past <= 100; Doc survives share-link and file round trips, plus named counterexample test), `src/ui/StudioApp.test.tsx` (autosave, share link, damaged link)
- `design.md` Implementation notes: Task 2 entry. Spec deviations (smallest choices): `History.tx` field; `box` also saved in files and share links; Outline+Inline never both on in generators (readStyle turns Inline off).

Ran:
- `npx vitest run src/ui src/App.test.tsx`: 3 files, 33 tests passed.
- `npm test` (full, incl. golden.test.ts unchanged): 29 files, 482 tests passed (about 22 min, engine tests are slow; an earlier run with a 600 s timeout was cut off in pipeline.test.ts, not a failure of my code).
- `npm run build`: passed (see scratch/t2-build2.txt).

Not done: no commit, no README credits needed (no new dependencies). No engine/golden changes.

Shell warning: session-start hook reports 25 of 32 Git Bash shells open. Please run `npm run reap-shells` before the next step.
