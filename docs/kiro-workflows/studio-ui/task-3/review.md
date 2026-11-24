# Task 3 review: Live font and canvas

Verdict: APPROVED. No blockers.

## Evidence
- Read the working-tree diff, new files (useStarter, useEditedFont, boxes, TextBox, Canvas, tests) and coder-notes. Did not re-run suites; notes record npm test 506 passed, build passed, test:perf 3 passed. `scratch/r15-timings.txt` matches the recorded numbers.
- `git status` shows no change under src/engine, src/fonts, or .kiro/specs/style-engine/golden. package.json is unchanged (no new dependencies, no licence question). No Microsoft assets, no mobile work. `?playground` check in App.tsx is untouched.
- No existing test was removed or weakened (only new test files and additive edits).

## Requirements
- R6.1: text is drawn from `WRLive<n>` FontFace built by `exportFont` (useEditedFont). The old face stays until the new one is ready.
- R6.2/R6.5/R6.7: default doc text, primary colour, caption constant, "Show original outline" draws the starter FontFace behind the text (filled grey silhouette, an acceptable reading of "outline").
- R6.3/R6.4: 8 handles, move/resize through pure `moveBox`/`resizeBox` (property tests for inside-canvas and minimum size), one undo step per drag (tested), fit by binary search with wrapping. The `scrollHeight` check still detects overflow of the centred flex column.
- R6.6: zoom steps 25 to 400%, Fit canvas, Hand pan, Zoom tool with Shift, scroll bars write back to pan. Tested.
- R15.1: measured in Node and recorded in coder-notes, design.md and DEVLOG. Default and moderate styles are 2 to 7 ms. The deliberately maxed style takes 155/162 ms of compute plus the design's 80 ms debounce. The worker is not needed to shorten latency (same compute) and the design defers real-browser timings to task 14. Recorded as an open point, not a blocker.
- Accessibility: Zoom in/out have aria-labels, Fit canvas and the checkbox are labelled, the text has role textbox with name "Preview text". Resize handles are drag-only pointer targets with no function other than their drag. No decorative buttons.

## Non-blocking notes (no action required)
- The perf test only asserts under 500 ms, not the R15 budgets, so it records rather than gates.
- Export failures in useEditedFont are swallowed silently.
- FontFace loading and fit-to-box are not exercised in a browser (jsdom limit, disclosed). Task 14 owns the browser check.
