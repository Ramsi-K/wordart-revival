# Task 5: loadFont with FontLoadError and MissingGlyphsError

`loadFont(buffer, starterId)` now parses a starter font, finds A-Z through the character map, converts and winding-normalizes each glyph, appends a contour-less space glyph and keeps `unitsPerEm`, `ascender` and `descender`. Two error classes were added, plus a hand-written `opentype.d.ts` because opentype.js 2.0 ships no types. The implementation follows the `load.ts` section of design.md step by step, and the test block covers every test task 5 lists.

Watch for: nothing blocking. Two minor gaps are noted below (confirmed).

**Verdict**: APPROVED

## High-level view

The loader matches the design. Letters come from `charToGlyphIndex`, so Zilla Slab's `uniXXXX` glyph names work (R1.6). All missing letters are collected before one `MissingGlyphsError` is thrown (R1.4). A parse failure becomes `FontLoadError` and nothing partial is returned (R1.3). Winding goes through the existing `normalizeWinding`, which covers the CFF reversal for Source Sans 3 (R2.1).

The tests use the real font files and a generated font missing C, Q and Z. The diff to existing tests only adds imports and a new `describe` block, so no existing test was weakened or deleted. No spec files changed, and the notes record the one design ambiguity (the "file" name in errors is `starterId`).

<details>
<summary>Issues (2)</summary>

1. **Space fallback untested** (confirmed, minor) — the `round(unitsPerEm / 4)` branch when the font has no space glyph has no test, and task 5 does not list one. Consider a small test with the generated font.
2. **Weak Zilla Slab assertion** (confirmed, minor) — the test only checks that glyph 'A' has contours. Asserting that the glyph name is `uni0041`, or that the cmap lookup is used, would tie it to R1.6.

</details>

<details>
<summary>Details</summary>

## Error identity and the file name

The design says errors name "the file", but `loadFont` only receives `starterId`. The coder used `starterId` as the name and recorded this choice in the notes. This is a reasonable reading and was not made silently. The tests check both `.file` and the message text for `FontLoadError`.

## Test coverage

Covered: all six fonts load with A-Z plus space, the set of `unitsPerEm` values is {1000, 1024}, Zilla Slab, Source Sans 3 outer clockwise (R2.1), Y-up orientation, a corrupt buffer, and exactly `['C','Q','Z']` as the missing list.

Not tested: the space fallback width, and a partial-font guarantee beyond the thrown error. The corrupt-buffer test uses 64 bytes of 0x07, and the notes record that the suite passes.

## Typings shim

`src/engine/opentype.d.ts` declares only the used surface. `glyph.path.commands` is cast to `PathCommand[]` in `load.ts`, so a mismatch between the shim and the real library would show up only at runtime. The tests exercise the real library, which covers this.

</details>

<details>
<summary>File map</summary>

- `src/engine/load.ts`: adds `loadFont`, `FontLoadError`, `MissingGlyphsError`
- `src/engine/load.test.ts`: new real-font and error tests
- `src/engine/opentype.d.ts`: new minimal typings

Full diff: `git diff HEAD` plus the untracked `opentype.d.ts`.

</details>
