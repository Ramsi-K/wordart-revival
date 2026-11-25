# Task 8 coder notes
- useStarter loads the full CHARSET (was CAPITALS) so lowercase glyphs exist in the canvas model.
- Removed forced capitals: TextBox `.toUpperCase()` and CSS uppercase, plainLayout `.toUpperCase()`, canvasChars upper-casing. Sticker and Fill hit test share layoutSticker.
- TextBox: first character outside CHARSET (on input or commit) sets view.notice "Characters: fonts can contain ..." once (useRef). Default text unchanged.
- Tests: Canvas.test.tsx (case kept, notice once, old doc opens), new src/ui/font/mixedCase.test.ts (layout, lowercase sticker ink on Poppins, canvasChars).
- Ran: `npx vitest run src/ui src/engine/style/golden.test.ts` all passed except my first Bungee ink test (Bungee has capital-shaped lowercase); switched to Poppins and reran the file: see below. `npm run build` OK. No files committed.
