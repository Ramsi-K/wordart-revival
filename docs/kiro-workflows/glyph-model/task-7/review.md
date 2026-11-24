# Export to .otf: `exportFont` with CFF winding and credit fields

Adds `exportFont(model, names, starter)` in `src/engine/export.ts`. It builds an `opentype.Font` with an empty `.notdef`, then A-Z, then space. Each contour is reversed into CFF winding, and the name, copyright, license and designer fields are filled in as design.md specifies. `opentype.d.ts` gains the typings the exporter needs, and six new tests cover it. The code matches design.md steps 1-4 and the task 7 test list.

Watch for: the name-table test runs only against the first starter font, and the P7 test relies on generated glyphs keeping the outer contour first (confirmed in the test; low risk).

**Verdict**: APPROVED

## High-level view

The exporter follows design.md closely. Glyph order, `.notdef` width of `round(unitsPerEm/2)`, `reverseContour` per contour, `styleName: "Regular"`, the license strings and the pass-through of `unitsPerEm` are all as written. The copyright text is `<starter.copyright>. Modified with WordArt Revival.`, a reasonable reading of "plus" that the coder recorded in the notes.

The tests cover every item task 7 lists: `OTTO` header and `outlinesFormat === 'cff'`, name-table fields, `unitsPerEm` kept (1000 and 2048), P7 and P4. The type declaration changes are additive. No existing test was changed or removed, and no spec file was edited. `tasks.md` is not ticked, which the notes record.

<details>
<summary>Issues (2)</summary>

1. **Name-table coverage on one font** (confirmed, minor) — the name-table test uses only `STARTER_FONTS[0]`. Task 8's all-fonts round trip does not check names, so consider looping the name test over the catalog later. Not blocking.
2. **P7 index assumption** (confirmed, minor) — P7 assumes contour 0 is the outer contour and the rest are counters, which holds for `arbGlyph`. Add a comment if the generator changes. Not blocking.

</details>

<details>
<summary>Details</summary>

## Winding and P7

`toPath` reverses every contour from the model's clockwise-outer convention before writing. P7 normalizes generated glyphs, exports, re-parses, converts the commands back with `commandsToContours`, and checks that contour 0 has positive area and the others negative. It also checks that the contour count is unchanged. This tests the requirement directly (R3.2) rather than only checking that output exists.

## Name and credit fields

The test reads the name table and checks family name, PostScript name, copyright (starter text plus the modification note), license, license URL, designer and description. It covers R3.5 for one font only (see Issues).

## Not tested

The empty `.notdef` path is checked only by name and width. Behavior for fonts other than the first is left to task 8.

</details>

<details>
<summary>File map</summary>

- `src/engine/export.ts` (new): `exportFont`.
- `src/engine/export.test.ts` (new): six tests including P4 and P7.
- `src/engine/opentype.d.ts`: typings for `curveTo`, name options, `names`, `outlinesFormat`, `Glyph.name`.

Full diff: `git diff HEAD` plus the two untracked files.

</details>
