# Task 12 review (Help and credits, R13.2)

Verdict: APPROVED. No blockers.

Evidence (diff HEAD, new HelpDialogs.tsx and test, coder-notes; suites not re-run):
- Four Help items open real dialogs (howto, install, shortcuts, about). help.how and help.install no longer open the placeholder. The unused `pending` helper was removed and no caller remains.
- Install your font covers Windows (right-click Install) and macOS (Font Book, Install Font) for the .otf. About shows "Made with Kiro for Kiroween 2026", 98.css with author and MIT (matches node_modules/98.css license), and every STARTER_FONTS credit with the OFL 1.1 name. The Shortcuts dialog is generated from the SHORTCUTS table, so it cannot drift.
- How to use carries the R8.5/R9.8 sentence. The menu names it mentions exist ("Name your font…", the Download font button).
- Tests check R13.2 behaviour: dialog names, Windows/macOS text, one credit per starter font with copyright and licence, and every shortcut listed. They also check Escape and OK closing. No test was removed or weakened.
- Each dialog has a titled role=dialog and a labelled OK button. There are no decorative buttons. No mobile work.
- src/engine, src/fonts/catalog.ts, the golden folder and the playground are untouched. No Microsoft assets. The only dependency credited is 98.css, as R13.2 requires.
- Recorded verification: ui + golden 331 passed, build passed, as tech.md requires for spec 5 tasks 9-13.
