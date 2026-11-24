# Review: studio-ui task 4 (menus, dialogs, status bar, shortcuts)

Verdict: APPROVED. No blockers.

Evidence (read from diff and untracked files; suites not re-run, coder's record used):
- Six menus come from one table (`chrome/menus.ts`) and one action table (`chrome/actions.ts`); item lists match R2.2 to R2.7. The Font menu lists starter fonts with a check in place of a sub-menu, which is recorded in design.md.
- R2.1/R14.2: `MenuBar.tsx` handles Alt, arrows, Home/End, Enter/Space, Escape, click-away and hover switching. Greyed items and separators are skipped. Focus ring CSS exists. Roles and aria-labels are present. Dialog has aria-modal, a labelled title, a Close button, a focus trap and focus restore.
- R2.8: no silent no-ops. The 17 Effects items are greyed until task 6. Features owned by later tasks open a "not available in this build yet" MessageBox. The tests (`MenuBar.test.tsx`) include the table-driven "every item does something" via `runAction` and by clicking each item. They also check that only the Effects items are greyed in a busy state, and cover keyboard navigation.
- R13.1/R13.2: the status bar shows the hint, else the warning, else "Style an alphabet. Download a real font." The Shortcuts and About dialogs exist. About names the starter fonts, 98.css and "Made with Kiro for Kiroween 2026". How to use and Install your font are honest placeholders owned by a later task.
- R14.3: `shortcuts.ts` table covers Ctrl+Z/Y/S/O/E, Escape and +/-, with tests including a fast-check "never throws". Shortcuts are ignored while typing or while a dialog is open.
- Scope: src/engine, src/fonts and style-engine golden are untouched. No test was changed or deleted (only new test files). package.json is unchanged, so there are no new dependencies. No Microsoft assets and no mobile work. The playground is still wired (Canvas, `fitTick` refit). The `.gitignore` addition for `.playwright-mcp/` is harmless.
- Verification: the coder's record shows UI and golden tests passing and the build passing. The full-suite run in round 2 hit its time limit, and the one test it killed passed when run alone.

Non-blocking: a menu item's hint stays in the status bar after the pointer leaves it, until the menu closes or another item is hovered.
