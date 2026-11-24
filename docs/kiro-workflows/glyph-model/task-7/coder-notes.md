# Task 7 notes
Ran: `npm test -- --run` (7 files, 76 tests, all pass; 6 new in export.test.ts) and `npm run build` (tsc + vite, pass).
Files: new src/engine/export.ts, src/engine/export.test.ts; edited src/engine/opentype.d.ts (added Path.curveTo, Font name/credit options, Font.names/outlinesFormat, Glyph.name).
Spec questions: none blocking. Choices: copyright is `<starter.copyright>. Modified with WordArt Revival.` (design says "plus"; separator is ". "). Space glyph is named "space"; notdef has an empty path. P7 test normalizes generated glyphs first, then checks first contour CCW and counters CW after export.
Not committed, tasks.md not ticked.
