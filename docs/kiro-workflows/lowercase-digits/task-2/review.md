# Character set in the engine and the export (spec 6, task 2)

Adds `src/engine/charset.ts` (CAPITALS, LOWERCASE, DIGITS, SYMBOLS, CHARSET with 76 characters, `groupOf`) and makes `loadFont` take a `chars` argument that defaults to CHARSET. The export follows model glyph order, so it now writes the full set. Every app, golden and effects call site passes `CAPITALS`, which keeps the Studio and the 10 golden references on A-Z until task 8.

Watch for: the default `loadFont` now loads 76 characters, so any future caller that omits `chars` silently gets lowercase and symbols (confirmed, low risk; only `tools/export-starters.ts` does this, on purpose).

**Verdict**: APPROVED

## High-level view

The set is defined once in `charset.ts` and `loadFont` is parameterised on it. The error for missing glyphs now lists characters, not letters. The export needed only a comment change because it writes whatever the model holds.

The app stays unchanged because the three UI-facing loaders (`useStarter.ts`, `Playground.tsx`) and the two tools (`make-golden.ts`, `export-effects.ts`) pass `CAPITALS`. The golden test now matches glyphs by character and loads base, export and reference with `CAPITALS`, as design §7 specifies. No reference file or spec file is modified.

Two stroke and pixel tests were narrowed to capitals because lowercase and symbols fail until tasks 3 (zones) and 6 (Pixel). No engine behaviour was changed to hide this.

<details>
<summary>Issues (2)</summary>

1. **Test coverage narrowed (possible, informational)** — `stroke.test.ts` and `pixel.test.ts` load capitals only. Tasks 3 and 6 must restore the full set there; both carry a comment naming the task.
2. **Full suite not rerun after the last edits (likely low risk)** — the final change touched only call sites and two test files, and the targeted runs passed. Run the full suite once before the spec closes.

</details>

<details>
<summary>Details</summary>

## Capitals pinned at every user-facing call site

`loadFont`'s default flipped from A-Z to CHARSET, so correctness of "app unchanged" depends on each caller passing `CAPITALS`. The diff covers `useStarter.ts`, `Playground.tsx`, `make-golden.ts` and `export-effects.ts`. `export-starters.ts` keeps the default deliberately, since it writes plain starter fonts for FontForge checks. `git status` shows no changes under `.kiro/specs` or `public`, so the golden `reference.otf` files are untouched. The coder's targeted UI and golden run (343 tests) and the build passed, which matches the diff.

## Golden comparison by character

`compare` now finds each reference glyph by character, which also tolerates a larger actual font. A missing glyph is reported, but an unexpected extra one is not. Since all three loads use `CAPITALS`, this does not matter yet. It matches design §7.

## Property P3 on the full set

P3 now checks every CHARSET character in the exported font and loads the starter with the default 76 characters. It passed in the coder's full run, so the pipeline already survives lowercase, digits and symbols at the structural level.

</details>

<details>
<summary>File map</summary>

- `src/engine/charset.ts` (new): character groups, CHARSET, `groupOf`
- `src/engine/charset.test.ts` (new): all six starters have the set
- `src/engine/load.ts`: `chars` parameter, missing-characters message
- `src/engine/export.ts`, `types.ts`: doc comments
- `src/engine/{load,export}.test.ts`: 77 glyphs in order, round-trip widths
- `src/engine/style/golden.test.ts`: compare by character, `CAPITALS`
- `src/engine/style/pipeline.props.ts`: P3 on the whole set
- `src/engine/style/{stroke,pixel}.test.ts`: capitals only for now
- `src/ui/font/useStarter.ts`, `src/playground/Playground.tsx`, `tools/make-golden.ts`, `tools/export-effects.ts`: pass `CAPITALS`
- `.kiro/steering/font-engine.md`: "A-Z" becomes "the character set"

Full diff: `git diff` in the repo root.

</details>
