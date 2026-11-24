# Task 6 notes
Ran: `npm test -- --run` (6 files, 70 tests passed; logs in scratch/spec1/t6-test.log) and `npm run build` (tsc + vite OK).
Files added: src/engine/naming.ts, src/engine/naming.test.ts. Nothing committed, tasks.md not ticked.

Spec questions and choices:
1. design.md says `Result<Names, NameError>`; tasks.md says "with NameError". Chose a discriminated result `{ok:true,names}|{ok:false,error:NameError}` (no throw). NameError has `reservedName: string|null`.
2. PostScript "cut to 63": the base is cut to 55 chars so `-Regular` always survives; total <= 63.
3. First reserved name in catalog order is reported when several match (e.g. "Abril Fatface" reports "Abril").
4. "Equals starter family name" uses the catalog displayName, case-insensitive.
5. Control chars = U+0000-001F, U+007F-009F. Length limit 31 checked on the trimmed name (UTF-16 units).
