# Task 12 notes
Changed: new src/ui/chrome/HelpDialogs.tsx (+ HelpDialogs.test.tsx), DialogHost.tsx delegates, actions.ts help.how/help.install open real dialogs (unused `pending` helper removed), styles.css (.help-body, .help-list), design.md note. Not committed, tasks.md not ticked.
Ran (per tech.md, spec 5 tasks 9-13: no full suite):
- npx vitest run src/ui src/engine/style/golden.test.ts: 24 files, 331 tests passed (golden unchanged).
- npm run build: passed (after removing unused `pending`; chunk-size warning only).
- npx vitest run src/ui/chrome: 9 files, 172 passed.
Full `npm test` not run, by the steering rule; it runs in task 14.
