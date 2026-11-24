# Task 8 notes
Ran: `npm test -- --run` -> 8 files, 94 tests pass (15 new in roundtrip.test.ts: 3 per font x 6). `npm run build` passes.
Files: new src/engine/roundtrip.test.ts; changed src/engine/export.ts (round absolute coordinates before writing).
Spec question: the first run failed (extra closing line, up to 3.2 unit drift on Bungee). Cause: opentype.js rounds relative CFF moves, so fractional coordinates (cubic-converted quadratics) drift. Choice: round absolute coordinates in toPath in export.ts. Smallest fix; satisfies R4.3 and the 1-unit tolerance. design.md unchanged.
Not committed, tasks.md not ticked, per instructions.
