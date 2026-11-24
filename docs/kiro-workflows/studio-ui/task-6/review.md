# Task 6 review: Effects toolbar, live icons, pop-outs

Verdict: APPROVED. No blockers.

Evidence checked (read-only; suites not re-run, coder records 698 tests and build passing):
- R2.6/R3.2: `EFFECT_GROUPS` has the 17 groups in R2.6 order. The Effects menu, toolbar and actions all read it. The menu items are enabled and share `openGroup` with the icons. Surprise me is in both.
- R3.3: `font/icons.ts` renders "A" of `applyStyle(starter, demo(DEFAULT_STYLE))` per starter and group, computed in idle time and cached by starter/group. A test checks each demo differs from the plain A and lights only its own group.
- R3.4: aria-pressed, plus an "in use" dot from `isGroupActive`. `isDefaultStyle` already ignores the quiet fields, so the dot logic matches. R3.5: `.studio-toolbar` already has `flex-wrap`.
- R4.1: sliders with number boxes, chips, toggles and Reroll. The table test covers all 29 `STYLE_RANGES` leaves exactly once. Pixel uses `pixelMaxFor`, which was agreed with the user (per-font max).
- R4.2: Pin turns the pop-out into a `FloatingWindow`. Several can be pinned, the windows are draggable, and they survive Escape and outside clicks.
- R4.3: icon toggle, another icon, outside pointerdown and Escape all close an unpinned pop-out. The menu bar counts as inside, so Edit → Reset selected effect still works.
- R4.4: the Reset link and Edit → Reset selected effect both use `resetGroup`. A property test checks other groups are untouched. Each reset is one undo step.
- R4.5 / one undo step per drag: `begin` on pointer down, `preview` on change, `end` on pointer up, key up or blur. `history.begin` is idempotent and `end` records a step only if the value changed. The test sends 5 changes, then 1 past entry, and undo restores the start. Keyboard and number box paths are tested.
- Tests: the listed groups-table, open/pin/Escape and drag-undo tests exist and test the requirement. The only edit to an existing test is MenuBar.test.tsx, where the "greyed until task 6" cases were replaced with enabled-and-opens checks. The table-driven "every item does something" test now covers the Effects items too. The coder's notes say this is the one expected change. Nothing was weakened or deleted.
- Accessibility: every icon button has an aria-label and a title. Pin, Close, Reset, chips, number boxes and sliders have names. Existing `:focus-visible` outline applies.
- No decorative buttons found. Each button acts.
- `src/engine`, `src/fonts`, `.kiro/specs/style-engine` (including golden) and package files have no diff. No new dependencies, so no license question. Only emoji and in-app SVG are used, with no Microsoft assets. No mobile work.
- The `.gitignore` change (`.playwright-mcp/`) is harmless.
- Playground: the app shell (`StudioApp`) mounts the toolbar and pinned windows. The StudioApp-level Escape test passes per the coder's record.

Non-blocking: the design.md Task 6 entry documents the choices (quiet fields, Outline/Inline exclusion, pinned toggle).
