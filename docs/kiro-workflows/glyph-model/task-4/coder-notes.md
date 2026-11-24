# Task 4 notes: starter font catalog

Ran: `npm test -- --run` -> 5 files, 47 tests passed (14 new in catalog.test.ts). `npm run build` -> passed.

Files changed:
- src/fonts/catalog.ts (new): `StarterFont` type, `STARTER_FONTS` (six fonts, values from CREDITS.md)
- src/fonts/catalog.test.ts (new): six entries, unique ids, font + license file exist, designer/copyright/source URL appear in CREDITS.md, reservedNames equal the bold names on the "Reserved Font Name" line, catalog covers the six folders
- package.json, package-lock.json: added devDependency @types/node (tests use node:fs)
- tsconfig.json: `types` now includes "node"

Spec question: the test needs node:fs, but the project had no Node types, so `npm run build` failed typechecking. Choice: add @types/node and "node" to tsconfig types. Task 5+ real-font tests need this too.
Note: catalog `sourceUrl` omits CREDITS.md's parenthetical "file from google/fonts" text; only the primary URL is stored. DEVLOG not updated (a later step/hook handles it); task not ticked, not committed.
