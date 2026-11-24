# Task 5 notes: load a starter font

Ran: `npm test -- --run` -> 5 files, 59 tests passed. `npm run build` (tsc --noEmit + vite build) passed.
Not committed, tasks.md not ticked.

Files changed:
- src/engine/load.ts: added `loadFont`, `FontLoadError` (`.file`), `MissingGlyphsError` (`.file`, `.missing`).
- src/engine/opentype.d.ts (new): minimal typings, since opentype.js 2.0.0 ships none.
- src/engine/load.test.ts: new `loadFont (real starter fonts)` block (all six load with A-Z + space, unitsPerEm set is {1000,1024}, Zilla Slab by Unicode, Source Sans 3 CFF outer clockwise, Y up, corrupt buffer, missing letters C/Q/Z via a generated font).

Spec questions and choices:
- Design says errors name "the file", but `loadFont` only receives `starterId`. Choice: `starterId` is used as the file name in errors.
- Glyph outlines are read from `glyph.path.commands` (font units, Y up). `getPath` flips Y for screens, so it is not used.
- Space glyph fallback `round(unitsPerEm/4)` is used when the cmap has no space (index 0), as in design.
