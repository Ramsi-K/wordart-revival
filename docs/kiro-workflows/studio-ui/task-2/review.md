# Review: studio-ui task 2 (State, undo/redo, persistence)

Verdict: APPROVED. No blockers.

Evidence
- Recorded in coder-notes.md: `src/ui` and App tests 33 passed, full `npm test` 482 passed (golden test unchanged), `npm run build` passed. I did not re-run suites.
- `src/engine`, `src/fonts/catalog.ts`, `.kiro/specs/style-engine/golden/` and `package.json` are not in `git status`. No new dependencies, so no README credit is needed. No Microsoft assets, no mobile work. `App.tsx` (playground) is untouched.
- R10.1: `history.ts` caps `past` at 100 (`pushPast`). Reducer tests cover undo/redo of starter, style, text, colours and box. A property test checks `past.length <= 100` over random action sequences of up to 400 actions.
- R10.2: `begin`/`preview`/`end` makes a drag one undo step (tests for one step, no-op drag, undo mid-drag).
- R11.3: `chooseStartDoc` gives `#s=` priority over autosave. `StudioApp` clears the hash after loading. A damaged link falls back to autosave and shows its message in the status bar. A round-trip property for share links is present (200 runs).
- R11.4: debounced 500 ms autosave and restore, with storage failure handled. Tested in `StudioApp.test.tsx` and `state.test.ts`.
- No tests weakened or deleted. No new buttons added. The existing status bar has `role="status"`.

Notes (not blockers)
- The `box` field in files and links is an addition to R11.1. It is documented in design.md and keeps the round trip exact.
- If a `commit` happens while a transaction is open, `end` pushes the transaction start a second time, giving a duplicate undo entry. No current caller does this. Check it when sliders are wired in task 6.
- design.md was reformatted by prettier (table, spacing) beyond the Task 2 note. This adds diff noise but no content change.
