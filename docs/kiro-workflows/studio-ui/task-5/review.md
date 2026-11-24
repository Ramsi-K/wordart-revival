# Task 5 review (File actions and downloads)

Verdict: APPROVED. No blockers.

Evidence (git status, diff HEAD, source read; suites not re-run, coder-notes record `npm test` 43 files / 652 tests passed and `npm run build` passed):

- R3.1: `FileToolbar` has New, Open, Save, Undo, Redo, Download font. Each button runs the same action as its menu item, has an `aria-label` and a `title` from the action table, and is disabled with the action. Test "File toolbar (R3.1)" checks order and tooltips.
- R11.1/R11.2: Save downloads `<fileName>.json` through `docToJson`. Save as asks for a name and strips unsafe characters. Open goes through `parseDocJson` and `replaceDoc` (one undo step). Errors and warnings show in a message box. The UI round trip test does Save, New, Open, equality, then Undo.
- R12.1: `NameFontDialog` runs `resolveFamilyName` live, disables Download while the name is invalid, and exports with `exportFont(..., starterInfo)`, so renaming and license credit stay in the engine. It downloads `<PostScript>.otf`. Tests cover reserved-name messages (Abril, Creepster, Source), same-as-starter, length, the suggestion, and re-parsing the .otf with opentype.js (A-Z and the family name).
- R12.2: the sticker is 2× the box (as in design.md), with primary letters, a secondary-colour round border and a transparent background. It grows rather than clips. Tests decode the PNG and check RGBA, transparent corners, primary and border pixels, and a fast-check layout property.
- The rasterizer replaces the design's `<canvas>`. The reason is documented in design.md and the result meets R12.2. Characters missing from the font (digits, punctuation) are left out of the sticker. This is documented and not blocking.
- No pending stubs remain for these actions. No decorative buttons. The bottom Download font button runs `file.download`.
- Existing tests were updated, not weakened (`shortcuts.test.tsx` now asserts the real effects; `MenuBar.test.tsx` mocks only file and network access).
- git status shows no changes under `src/engine`, `src/fonts/catalog.ts`, `.kiro/specs/style-engine/golden/`, `package.json` or the lockfile. No new dependencies, so no new licenses. The icons are drawn in-app, with no Microsoft assets. No mobile work.
- Not verified: a real browser run (file picker, download, clipboard). The coder defers it to task 14, and the plan allows that.
- Note: the shell hook blocked further bash calls during this review (28 of 32 shells leaked), so I read files directly. Ramsi should run `npm run reap-shells`.
