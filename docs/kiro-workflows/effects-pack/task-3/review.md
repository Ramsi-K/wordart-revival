# Twist effect (spec 4, task 3)

Adds `applyTwist` in `twist.ts`. It cuts every edge to pieces of at most cap/16 and rotates each point around (ink centre x, cap/2). The angle is the slider value times `smoothstep(y/cap)`, so it is 0 at the baseline and the full angle at cap height. It runs in `applyWarpEffects` after the spec 3 warp, which matches the design's stage order. The playground has a Twist slider (-90..90°). Task 3 is ticked in tasks.md, and DEVLOG.md and design.md carry the choices.

Watch for: nothing blocking. One minor test gap (possible): no test checks that the rotation grows with height or reaches the full angle at cap height.

**Verdict**: APPROVED

## High-level view

Twist matches R2. Angle 0 returns the input object, so the default style stays unchanged. The rotation is a smooth function of height, and points at or below y=0 never move. Cutting edges before rotating makes straight stems bend. The pipeline property test now includes twist, so exports in the P2 subset exercise it.

Choices recorded in design.md: the pivot is the glyph's ink centre after Warp, not the advance centre. Glyphs with no contours pass through unchanged. Point counts grow even for straight-edged letters. All three are consistent with R2.

<details>
<summary>Issues (1)</summary>

1. **No rotation-profile test (possible)** — add a test that a point at cap height rotates by exactly the angle and that the rotation is non-decreasing with y. R2.2 is otherwise covered only indirectly by "straight edges bend". Optional.

</details>

<details><summary>Details</summary>

## Test coverage against the task entry

The task lists P1, P5, baseline points unchanged, and straight edges bend. All four exist in `twist.test.ts` and run over every starter font. P1 uses `toBe`, so it checks object identity. P5 compares two runs with `toEqual`. The baseline test compares each output point with the matching cut input point where y<=0, using exact equality, and also checks that coordinates are finite. The "straight edges" test takes the longest line in each font, asserts that it gets cut into at least 4 pieces, and asserts that the cut points leave the chord by more than 1 unit. The coder's note about the earlier exact-vertical-stem version is accurate. The current version is a real check, not a weaker one.

Not tested: the rotation profile described above, and the behavior for glyphs with no contours.

## Changes to existing files

The only change to existing tests is in `pipeline.test.ts`. It adds a twist generator alongside melt and removes nothing. `warp.ts` replaces the empty hook with a call to `applyTwist`. The golden directory is untouched according to git status, and the coder recorded that `golden.test.ts` passed unchanged. The suite results were taken from results.md and not re-run: 310 tests passed and the build passed.

</details>

<details><summary>File map</summary>

- `src/engine/style/twist.ts` (new): twist effect
- `src/engine/style/twist.test.ts` (new): 24 tests
- `src/engine/style/warp.ts`: hook calls twist
- `src/engine/style/pipeline.test.ts`: generator includes twist
- `src/playground/Playground.tsx`: Twist slider
- `.kiro/specs/effects-pack/design.md`, `tasks.md`, `DEVLOG.md`: notes and tick

Full diff: `git diff HEAD` plus the untracked twist files.

</details>
