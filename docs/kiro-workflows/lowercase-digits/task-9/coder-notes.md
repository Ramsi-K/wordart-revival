# Task 9: Alphabet panel tabs (coder notes)

## Changes
- `src/ui/state/studio.ts`: `AlphabetTab` type ('ABC' | 'abc' | 'symbols'); `view.alphabet.tab`, default 'ABC'.
- `src/ui/font/useEditedFont.ts`: `ALPHABET_TABS` (ABC = capitals, abc = lowercase, symbols = digits + symbols, 24 chars) replaces `ALPHABET_TAB_CHARS`; `canvasChars(text, open, tab = 'ABC')` builds only the open tab.
- `src/ui/panels/AlphabetWindow.tsx`: 98.css tab row (`menu[role=tablist]`, `li[role=tab]`, keyboard Enter/Space), grid shows the open tab's characters in order, 7 columns.
- `src/ui/panels/Canvas.tsx`: passes the tab to `canvasChars`.
- `src/ui/styles.css`: tabs at 11px inside the compact panel.
- `src/ui/panels/AlphabetWindow.test.tsx`: 4 new tests (tab labels; each tab's characters in order; highlight on abc tab; tab kept after close and reopen).

## Ran
- `npx vitest run src/ui src/engine/style/golden.test.ts`: 25 files, 353 tests passed (before a small tab-markup tweak); `AlphabetWindow.test.tsx` rerun after it: 10 passed.
- `npm run build`: passed (rerun after the tweak, log scratch/t9-build2.log).
- Golden references untouched; no engine change.

## Screenshots (panel 360x233 on all tabs)
- scratch/task9-abc-tab-ABC.png
- scratch/task9-abc-tab-lower.png
- scratch/task9-abc-tab-symbols.png
Note: the live font in the screenshots is Bungee, whose lowercase glyphs look like its capitals.
Panel grew by about 10px in height for the tab row.
Not committed, per instructions. scratch/t9-*.cjs are throwaway edit scripts.
