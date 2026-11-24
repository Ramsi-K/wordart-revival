# Task 8 coder notes (Alphabet window, R7)
Changed: src/ui/panels/AlphabetWindow.tsx (+ test), StudioApp.tsx (renders it), state/studio.ts (View.edgeGroup; alphabet open by default at 60,140),
controls/Field.tsx (thickness rows set edgeGroup on hover/focus), font/useEditedFont.ts (appliedModel one-entry cache), styles.css, design.md (Task 8 note).
Choices (recorded in design.md): open at start; "icon or pop-out" = the seven thickness rows; toolbar icon itself highlights nothing.
Ran: `npx vitest run src/ui` 14 files / 260 tests pass. `npm run build` passes. `timeout 3000 npm test`: 47 files / 711 tests pass (354 s), golden.test.ts included unchanged.
Not committed; tasks.md not ticked.
