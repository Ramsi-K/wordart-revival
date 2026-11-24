# Task 6 coder notes
Implemented: controls/effectGroups.ts, controls/Field.tsx, EffectPanel.tsx, shapePictures.tsx, font/icons.ts,
chrome/Popout.tsx (+PinnedWindows), FloatingWindow.tsx, EffectsToolbar.tsx; actions.ts (openGroup, togglePopout,
real Reset selected effect, Effects items from EFFECT_GROUPS), menus.ts, StudioApp.tsx, styles.css.
Tests added: controls/effectGroups.test.ts, chrome/EffectsToolbar.test.tsx.
Test changed: chrome/MenuBar.test.tsx. The "greyed until task 6" cases became "Effects items are enabled and open
their pop-out" and "no item greyed in a busy state"; the table-driven "every item does something" test now covers
the Effects items too (no filter), with a different pop-out open in each start state. Nothing deselected.
Choices recorded in design.md (Task 6 entry). No engine, catalog, golden or requirements.md changes. No new dependencies.
Not committed, tasks.md not ticked.
## Ran
- npx vitest run src/ui/controls src/ui/chrome/EffectsToolbar.test.tsx src/ui/chrome/MenuBar.test.tsx: pass (after fixing 3 test-side mistakes)
- npm run build: pass
- timeout 3000 npm test: 45 files, 698 tests pass (golden.test.ts unchanged); npm run build: pass (re-run after last edits not needed: only test/doc edits followed)
