# Starter font catalog (task 4)

Adds `src/fonts/catalog.ts` with the six starter fonts and `src/fonts/catalog.test.ts`. To let the test read files with `node:fs`, it also adds `@types/node` and `"node"` to the tsconfig `types`. Every catalog value matches its `CREDITS.md`, and the design's test for R5.2 exists. No existing test or spec file was touched.

Watch for: the `@types/node` and tsconfig change goes beyond the task's file list (confirmed, minor). It was disclosed in the coder's notes and is required by the design's "tests read real files in Node" strategy. `displayName` and `license` are never asserted (confirmed, minor).

**Verdict**: APPROVED

## High-level view

The catalog is a constant array of six entries whose fields match the design's `StarterFont` type. I compared each entry by hand with the matching `CREDITS.md`: designer, copyright, source URL and reserved names all agree. The notes say the suites passed (47 tests, build OK) and I did not re-run them.

R5.2 is enforced by a test instead of at runtime, as design.md says. The test checks that each font file and `OFL.txt` exist. It also cross-checks designer, copyright, source URL and reserved names against `CREDITS.md`, and checks that the catalog covers exactly the six folders. This covers the task's three required checks: files exist, ids are unique, reserved names match.

The tsconfig change makes Node globals visible to all of `src/`, including `src/engine/`, which is meant to be pure. Nothing in the engine uses them today.

<details>
<summary>Issues (3)</summary>

1. **Node types visible to engine code** (likely) — `"node"` in tsconfig `types` is global for `src/`. Optional follow-up: a separate tsconfig for tests, or a lint rule against Node imports in `src/engine/`.
2. **displayName and license not asserted** (confirmed) — the test never checks `displayName` or `license: 'OFL-1.1'`, though R5.1 lists both. Optionally assert the display name against the CREDITS.md title and the license against the "License:" line.
3. **Unrecorded dependency change in the spec** (confirmed) — `@types/node` is not mentioned in tasks.md or design.md. The notes record it. Add a line to the spec or DEVLOG so it is not silent.

</details>

<details>
<summary>Details</summary>

## Reserved-name check and its limits

The test parses the bold names on the `Reserved Font Name(s)` line of each `CREDITS.md` and compares them with `reservedNames`. This is a real check, not a copy of the constants: Abril gives two names, Creepster and Source one each, and the other three give none. It would fail if either side drifted. It is coupled to the CREDITS.md format (bold markers, and a `none` prefix filter), so a reworded credits line would fail the test loudly. That is the safe direction.

## Dependency and tsconfig change

`@types/node` ^26.6.6 is installed (node_modules reports 26.6.6) and `"node"` was added to `types`. Without it `npm run build` fails typechecking on `node:fs`, according to the notes. This is the minimal fix. The design says real-font tests read `public/fonts/` directly, and tasks 5 to 8 need the same access.

</details>

<details>
<summary>File map</summary>

- `src/fonts/catalog.ts`: new, six-entry `STARTER_FONTS` and the `StarterFont` type
- `src/fonts/catalog.test.ts`: new, 14 tests
- `package.json`, `package-lock.json`: `@types/node` dev dependency
- `tsconfig.json`: `"node"` added to `types`

Full diff: `git diff HEAD` plus untracked `src/fonts/`.

</details>
