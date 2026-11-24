# Task 8 coder notes

## Changes

- `src/playground/Playground.tsx` now imports only from `src/engine/style/` (`applyStyle`, `applyBase`, `tagModel`, `capHeight`, `highlightEdges`, `readStyle`, `STYLE_RANGES`, `DEFAULT_STYLE`, `GROUP_IDS`). Its state is one `Style` object. The UI-only label tables (groups, envelopes, holes, shape controls) and `glyphPath` moved into the file. Slider ranges come from `STYLE_RANGES`.
- Deleted `src/playground/tags.ts`, `base.ts`, `thicken.ts`, `shape.ts` and `thicken.test.ts` (git rm). No module in `src/` or `tools/` imports them any more (checked with grep).
- The thinning-limit slider and the "No limit" checkbox are kept. "Copy settings" is kept with the same JSON key order (`version, starter, base, thickness, shape, thinLimit`). "Reset all" keeps the current thinning limit, as before.
- Tests: every `thicken.test.ts` assertion already had an engine equivalent:
  - defaults unchanged: base, stroke and warp tests, and pipeline P1
  - export with A-Z, finite coordinates and whole widths: P3
  - hole shapes: P5
  - no inside-out contours at maximum thinning: stroke.test
  - speed: pipeline.perf.test
  - not cumulative: P2

  The one test with no equivalent was "Horizontal and Vertical still move under any envelope" (the cut-edge tag regression). It moved to `pipeline.test.ts` and now uses `applyStyle`. Like the original, it skips a group when the font has no edges of that group. `tags.test.ts` imported `PROFILES` from the deleted prototype and now imports it from `./base`.

- `tools/make-golden.ts` already used `applyStyle` (task 7 is approved), so it is unchanged.

## Spec question and choice

- The task says to paste the golden styles into the playground, but the playground had no way to paste settings. Smallest choice: a "Paste settings" textarea and an "Apply pasted settings" button. The button reads the JSON with `readStyle` and shows any warnings. It switches the starter font if `starter` is a known id, then sets the style. This is not in the R8/R9.1 text; remove it if it is not wanted.

## Browser check

- Skipped on the parent's instruction (Ramsi and the parent will do it in task 9). `golden.test.ts` passes for all four goldens on the engine path the playground now uses.

## Ran

- `npm run build`: passes (tsc + vite). Log: `docs/kiro-workflows/style-engine/build.log`.
- `npm test` (full run, once, before the P4 work): 246 passed, 1 failed. Log: `docs/kiro-workflows/style-engine/test.log`. The failure is P4 in `stroke.test.ts`, fast-check seed 1161582470, shrunk to Creepster, `top: -65`: F contour 0 edge 26 keeps 45.12 units where 46.86 is required.

## P4 failure investigation (after the parent said "fix it")

Step 1 is done. `stroke.test.ts` has a new example test, "example: Creepster F with Top at -65 keeps 40% of its width". The `check` helper moved up into the `describe` block so both tests can use it; no assertion changed. The example fails every time (45.12 < 46.86), so `npm test` currently fails.

Cause, with numbers from a debug dump of Creepster F contour 0:

- The failing point is the start of edge 26, at (355, 713.5), on the top of the F's upper-right ear. The ear has a rounded convex corner with a radius of about 60.
- The test's original width there is 119.6. It comes from the "ball" (the largest circle that touches the point), which is limited by the ear's right side. The stroke below the point is about 235 units tall, from y 713 down to the underside of the arm at about y 480.
- The engine moves the point 43.2 units inward, to (360.4, 670.6). Its limit there is 0.2 x 235 = 47, so it stays within the limit.
- The ear's right side moves 39 to 50 units left, also within its own limit. Examples: (423, 658) moves to (373.9, 661.9), and (406.5, 589) moves to (361.6, 591).
- The test's three rays from the moved point are almost the same direction, about (0.124, -0.992). They leave the ink after 45 units through the ear's right side (edge 31), meeting it at only 17 to 24 degrees. Nothing is hit after that. The arm below the moved point still has about 170 of its 235 units.
- So every point stays within its limit. The corner gets rounder because both sides of a convex corner move inward. An exact inward offset does the same: a corner radius of 60 shrinks to about 15. At this point P4's "original width" measures the corner size (120), not the stroke width (235).

Measurement fixes I tried. All are reverted; none is in the tree.

1. Skip sides the ray meets at less than 20 degrees. The seed 1161582470 case passes. Seed 11 still fails (a 23.8 degree hit, 46.2 < 46.86). The rule changes 2.7% of measurements and leaves 108 of 16,639 points unchecked.
2. Skip sides met at less than 30 degrees. All tested seeds pass. But the rule changes 8% of measurements, leaves about 3% unchecked, and skips real far sides too (in the Bungee K crotch a 26.9 reading becomes 648).
3. Skip sides of the point's own contour that run within 135 degrees of the point's direction. This changes about 20% of measurements and wrongly skips real far sides at corners (Abril T bar, M and W crotches).
4. Skip sides reached by a convex turn of 45 to 135 degrees, and only when the ray meets them at less than 25 degrees. F edge 26 still fails for one seed (44.4), and real crotch checks are still skipped (Bungee K, Creepster W and X).

Every exemption I tried either still misses the F case or switches off real checks elsewhere. In every variant, the control run without a thinning limit still fails, as it should.

## Parent decision B: narrowed P4 (in progress, NOT yet verified)

The engine and the goldens are unchanged. `stroke.test.ts` now classifies each measured point as a "rounded convex corner" from the original outline only. A point is a corner when both of these hold:

- the ball width (corner size) is under 75% of the ray width (`lip`);
- within 0.75 x the measured width along the outline on either side, the outline turns toward the ink by more than 45 degrees in total, counting only steps under 30 degrees (sharp corners are not counted).

Corner points must keep 10% of the corner size (`CORNER_KEEP`). All other points keep the 40% bound (`KEEP`). So corner points are checked with a weaker bound, not skipped.

The example test for Creepster F with Top -65 asserts three things: the ear point is classified as a corner and passes the 10% bound; contour 0 keeps its direction; and contour 0 keeps more than half its area.

Shares of points classified as corners, from an instrumented copy with the same rule (reach 0.75, ball < 0.75 x lip), seed 11, 20 runs:

| Font          | Corner points   | Share |
| ------------- | --------------- | ----- |
| Poppins       | 0 of 1,935      | 0%    |
| Bungee        | 2,261 of 4,522  | 50%   |
| Abril Fatface | 36 of 2,548     | 1.4%  |
| Creepster     | 3,264 of 12,054 | 27%   |
| Source Sans 3 | 0 of 969        | 0%    |
| Zilla Slab    | 0 of 574        | 0%    |

Bungee's share is high because every Bungee corner is slightly rounded (ball 72 against a ray width of about 219-270).

In that instrumented copy, corner points were skipped rather than given the 10% bound. P4 passed for seeds 1161582470 and 11. The final 10% version has not been run: the shell stopped working (every command returns exit 256 with no output, even `echo`). Still to do:

- run P4 with 6 seeds and numRuns 60;
- run the full `npm test` and `npm run build`;
- run `golden.test.ts`;
- update design.md and the DevLog.

The temporary instrumented test was moved out of `src/` to `docs/kiro-workflows/style-engine/task-8/zz-p4.test.ts.txt`. `src/engine/style/zz-debug.test.ts` was deleted earlier.

Engine option (not tried, because it changes the look): also cap a point's inward move at share x the local corner size (the ball). Rounded convex corners would then thin less than straight parts, so thinned letters would get fuller corners. This would probably change the goldens with negative groups (The Hollow, Cathedral, Future Racer Arcade).
