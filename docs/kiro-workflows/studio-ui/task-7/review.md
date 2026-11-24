# Task 7 review: Toolbox (R5)

Verdict: APPROVED. No blockers.

Evidence
- Toolbox.tsx has Select, Text, Hand, Zoom (each dispatches view.tool, aria-pressed follows state), Shapes and Holes (one button with a 2x2 shape face, dropdown of ENVELOPE_CHOICES / HOLE_CHOICES, choosing sets base.envelope / base.hole in one doc dispatch, closes on choice, Escape and outside click) and Surprise me (runs `effects.surprise`, which calls `surprise(seed)`).
- Status bar hints come from useHint on every button. Every button has aria-label and title. The dropdown is a labelled group. No decorative buttons.
- Canvas.tsx already acts on hand and zoom tools (lines 52-55). Select and Text box behavior belong to R6, a later task.
- Tests: Toolbox.test.tsx has 7 tests covering names, view.tool and pressed state, status hints, both dropdowns (count, undo step, style kept), closing, and Surprise matching surprise(seed). Date.now is mocked so the seed is known. No test was deleted or weakened. Coder notes record the full suite (705 tests), the UI suite and the build as passing.
- Dropdown is not clipped: `.studio-toolbox` and `.studio-main` have no overflow rule.
- `git status` shows src/engine, src/fonts and style-engine golden untouched. No new dependencies, no Microsoft assets, no mobile work.
- Unrequested but harmless: a .gitignore line for .playwright-mcp/, a width change 56 to 64 px, and a design.md note. The design note records these.
