# Alphabet panel tabs: ABC, abc, 123 & symbols

Task 9 adds a three-tab row to the Alphabet panel. The open tab is kept in `view.alphabet.tab` (default `ABC`). The grid and the canvas both build only the open tab's characters. The panel keeps its 7 columns and 11px text. No engine files changed.

Watch for: the tab row is `li[role=tab]` markup with a click-only mouse path and no arrow-key navigation (possible, minor); the tab is kept for the Studio session only (confirmed, matches how `open` is handled today).

**Verdict**: APPROVED

## High-level view

The tab id lives in the view state next to `open`. A shared `ALPHABET_TABS` map gives the characters of each tab, and both the panel and `canvasChars` read it. Switching a tab therefore builds only the new tab's glyphs, as task 7 and R6.2 require.

The tab row uses 98.css tab markup at 11px, inside the panel's existing compact size. The screenshots show the panel at 360x234 on all three tabs (about 10px taller for the tab row). Capitals fill 4 rows, and symbols fill 4 rows with 24 characters. Edge highlighting reads the open tab's glyphs, so it works on every tab.

Capitals and the golden references are untouched. `git status` shows no changes under `src/engine` or the golden folder. The `ABC` tab maps to `CAPITALS`, which is the same string the panel showed before.

<details>
<summary>Issues (2)</summary>

1. **Tab keyboard navigation (possible, minor)** — tabs are focusable and respond to Enter and Space, but arrow keys do not move between them. Optional follow-up.
2. **Lowercase screenshot not informative (confirmed, informational)** — Bungee's lowercase looks like its capitals, so the `abc` shot cannot show a visual difference. The tests cover the character order. Consider a quick look with a font that has distinct lowercase when task 11 sheets are made.

</details>

<details>
<summary>Details</summary>

### Tab state and what gets built

`canvasChars(text, open, tab)` returns the canvas text plus the open tab's characters, defaulting to `ABC`. The Alphabet panel's `appliedModel` call and the Canvas memo both depend on the tab, so a tab switch triggers a rebuild of exactly the new tab. When the panel is closed, no tab characters are requested. The remembered tab survives close and reopen because `set` spreads the existing `alphabet` object. View state is not written by `persist.ts` (only the document is), so "saved with the session" means in memory, the same as `open` and the position.

### Test coverage

Four new tests cover: tab labels and initial selection; each tab's characters in exact order; edge highlighting on `abc` (an `h` glyph gets `.alphabet-edge` on hover and loses it on leave); and the tab kept across close and reopen. Not tested: keyboard activation of a tab, and the highlight on the symbols tab. The coder ran the UI suite and golden test before a small markup tweak and reran only `AlphabetWindow.test.tsx` after it. That is acceptable because the tweak touched only that panel. I did not rerun the suites, per the instructions.

</details>

<details>
<summary>File map</summary>

Full diff: `git diff` in the repo root (uncommitted).

- `src/ui/state/studio.ts`: `AlphabetTab` type and `tab` in the alphabet view state.
- `src/ui/font/useEditedFont.ts`: `ALPHABET_TABS` map, `canvasChars` takes the tab.
- `src/ui/panels/AlphabetWindow.tsx`: tab row and tab-driven grid.
- `src/ui/panels/Canvas.tsx`: passes the tab to `canvasChars`.
- `src/ui/styles.css`: 11px tab styling inside the panel.
- `src/ui/panels/AlphabetWindow.test.tsx`: four new tests.

</details>
