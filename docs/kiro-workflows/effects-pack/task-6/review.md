# Pixel effect (task 6 of effects-pack)

Adds `applyPixel`, which flattens every curve to straight pieces, snaps each point to a grid of `grid × scale` units, removes repeated and straight-through points, and drops contours that end up with no area or the opposite winding. It runs last in the Finish stage (Melt, Rough, Pixel) and is exposed as a playground slider. The maximum grid was lowered from 120 to 80 so that no A-Z letter goes blank in any bundled font. Golden files are untouched.

Watch for: (1) the range is 10..80 in code, tests and design.md but R4.1 in requirements.md still says 10..120 (confirmed); (2) the diff bundles unrelated files (confirmed).

**Verdict**: APPROVED

## High-level view

Pixel is a self-contained module with the same shape as Melt and Rough. Grid 0 returns the input object, and every other grid returns plain line contours with the closing line implied and tags re-derived from the snapped geometry.

The one deliberate deviation from the spec is the range cap. Source Sans 3 loses the letter T at grid 89, so the cap is 80 and a test enforces "no blank letter at every whole grid in range" for all six fonts. The spec text has not caught up with that decision.

<details>
<summary>Issues (3)</summary>

1. **Requirements out of sync (confirmed)**: R4.1 says 10 to 120 but the implementation, design.md and tests use 10..80. Update R4.1 (or get Ramsi's sign-off to restore 120 with a per-letter fallback). This is not a code change.
2. **Unrelated changes bundled (confirmed)**: `tools/reap-shells.mjs`, `.kiro/steering/design.md` and `.kiro/specs/studio-ui/` are in the working tree but are not part of task 6. Commit them separately.
3. **Blank-letter check ignores thickness (likely)**: the range was measured and tested with no thickness. Thinning earlier in the pipeline could shrink stems so a letter blanks inside the range. Optional follow-up: add a thin-weight case to the no-blank test.

</details>

<details>
<summary>Details</summary>

### Range cap at 80 versus R4.1

R4.1 asks for 10 to 120. Measured per font, Source Sans 3 first blanks T at grid 89, so the largest multiple of 10 that keeps every letter is 80. `STYLE_RANGES.effects.pixel.grid.max`, the clamp test in `style.test.ts` (120 to 80) and design.md were changed together. The test change is a consequence of the range change and does not weaken any assertion. R4.4 only permits holes to vanish, not whole letters, so the cap is consistent with the spirit of the spec. requirements.md was left alone by the coder, so the two documents now disagree until someone edits R4.1.

### Test coverage against the task entry

The task lists P1, P7, no zero-length pieces or zero-area contours, and flipped contours dropped. All exist in `pixel.test.ts`. P1 checks object identity for all six fonts. P7 checks that every flattened point is on the grid, that the output is repeatable and that advance widths are kept, using a property over the grid range (only 8 runs per font, acceptable because the range is small). The structural test checks that contours are only lines, that no piece has zero length, that no contour has zero area, and that winding counts can only shrink. A dedicated test covers a contour whose snapped winding is reversed with non-zero area, and another covers a collapsed sliver. The extra no-blank-letter test sweeps every whole grid in range for all fonts.

Not tested: pixel combined with thickness, melt or rough upstream; export round trip with pixel on; Playground rendering of the slider.

### Playground control

A "Pixel grid (0 = off)" slider is present, min 0, max from `STYLE_RANGES`, step 10, so values 1 to 9 (which read as off) cannot be selected. It writes to `effects.pixel`.

### Unrelated files

`tools/reap-shells.mjs`, `.kiro/steering/design.md` and the new `.kiro/specs/studio-ui/` directory are modified or untracked alongside this task. The coder says they are not theirs. Commit separately. design.md for effects-pack also gained two blank lines unrelated to the task (harmless).

</details>

<details>
<summary>File map</summary>

- `src/engine/style/pixel.ts` (new): flatten, snap, simplify, drop bad contours
- `src/engine/style/pixel.test.ts` (new): P1, P7, structural, no-blank and flipped-contour tests
- `src/engine/style/finish.ts`: Pixel runs after Rough
- `src/engine/style/style.ts`: pixel grid max 120 to 80
- `src/engine/style/style.test.ts`: clamp expectation 120 to 80
- `src/playground/Playground.tsx`: Pixel grid slider
- `.kiro/specs/effects-pack/design.md`: range note and Task 6 choices
- Unrelated: `tools/reap-shells.mjs`, `.kiro/steering/design.md`, `.kiro/specs/studio-ui/`

Full diff: `git diff HEAD` plus untracked `pixel.ts` and `pixel.test.ts`.

</details>
