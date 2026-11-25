# Pixel maximums with per-character fallback (spec 6, task 5)

Task 5 replaces the two-entry Pixel maximum table with one maximum for each of the six starter fonts. The values are Ramsi's Day 5 choices: Source Sans 3 60, Poppins 80, Bungee 100, Abril Fatface 60, Creepster 80, Zilla Slab 60. The task also adds a `pixel-ladder` dev tool and a per-character fallback in `applyPixel` that Ramsi approved. A character that would lose a whole piece (hyphen, the dot of i or j, the dots of `! ? : ;`) is retried on the largest whole grid below the requested one that keeps every piece. A guard test checks presets and golden examples against the maximums. The coder's notes record a full-suite run (840 of 841 passed, and the one failure was then fixed) and a build pass. I did not re-run either.

Watch for: the on-grid test is now weaker than before, because a character passes if it sits on any finer whole grid (possible). Fallback cost is unmeasured (possible).

**Verdict**: APPROVED

## High-level view

The table matches the recorded choices exactly, and the code comment names Ramsi and Day 5. The fallback is local to `applyPixel`. It acts only when a contour vanishes, so characters that merely break apart are unaffected. The guard test reads the golden `style.json` files and `PRESETS`, so it fails if a future preset exceeds its font's maximum. No golden file or capital-letter code changed. `git status` shows nothing under `.kiro/specs/style-engine/` and no engine file besides `pixel.ts`. The Source Sans 3 slider maximum drop (80 to 60) is reflected in the `EffectsToolbar` test.

<details>
<summary>Issues (3)</summary>

1. **Weaker on-grid assertion** (possible) — `onSomeGrid` accepts any whole grid from the requested one down to 1, so a glyph wrongly snapped to a very fine grid would still pass the "lies on a grid" check. Consider asserting that only characters known to need the fallback (hyphen, i, j, `! ? : ;`) may differ from the requested grid.
2. **Fallback cost not measured** (possible) — a failing character is re-snapped once per whole grid below the request, up to about 60 times per glyph. This only happens for the few fragile characters, but `npm run test:perf` was not mentioned in the notes. Confirm the Pixel timing is unchanged.
3. **Only whole grids are tested** (possible) — the "no piece goes blank" proof covers whole grids 10..max. The slider may allow fractional values, which the fallback handles by starting at `ceil(requested) - 1` and which no test exercises directly.

</details>

<details>
<summary>Details</summary>

## Fallback keeps the design's promise, with a loose test

`pixelGlyphWithFallback` snaps at the requested grid first and returns immediately when every contour survives. Capitals therefore take the same path as before whenever they survived at their old grid. The golden test, which the notes report green, backs that for the 10 golden references. The fallback treats zero area, fewer than 3 points and inside-out contours as vanishing, which matches the engine rule that strokes must not turn inside out. If no grid keeps every piece, it returns the requested result, so it cannot loop or crash.

The rewritten tests changed their meaning in one place. The old test required every point to lie on the exact grid in use. The new `onSomeGrid` helper accepts any finer whole grid, which is needed for fallback characters but also lets a regression slip through for characters that should not fall back. The new "a and e keep the requested grid at the maximum" test narrows this for two letters only.

## Guard test and maximums

The guard loads every golden `style.json` and every preset, requires at least 12 entries so an empty directory cannot pass vacuously, and compares each grid with `pixelMaxFor`. The coder reports ARCADE AFTERLIFE at 65 on Bungee (maximum 100), so the "stop and ask" branch in the task did not trigger. A separate test checks the table has exactly the six starter ids. Lowering Source Sans 3 and Poppins below the old maximums clamps any saved style above them. The guard covers shipped styles only, which is acceptable.

</details>

<details>
<summary>File map</summary>

Full diff: `git diff` in the repo root, plus untracked `tools/pixel-ladder.ts` and `tools/render-pixel-ladder.py`.

- `src/engine/style/pixel.ts`: six-font maximum table, per-character fallback.
- `src/engine/style/pixel.test.ts`: 76-character proof, fallback tests, guard test.
- `src/ui/chrome/EffectsToolbar.test.tsx`: Source Sans 3 slider maximum 60.
- `tools/pixel-ladder.ts`, `tools/render-pixel-ladder.py`, `tools/vitest.export.config.ts`, `package.json`: ladder sheet tool and npm script.
- `.kiro/specs/lowercase-digits/{requirements,design,tasks}.md`: R5.4 and R5.5, design §4, task 5 ticked.

</details>
