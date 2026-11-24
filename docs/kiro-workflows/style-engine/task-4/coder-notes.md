# Task 4 (Stroke stage): coder notes

## Files

- `src/engine/style/stroke.ts` (new). It is ported from `src/playground/thicken.ts`:
  - weights and tapers
  - per-point amounts, clamped once to -150..200, times `scale`
  - smooth-point averaging, corner miters with the R3.8 limits
  - Tiller-Hanson curve offset with the sanity fallback

  Exports: `applyStroke(model, {thickness, thinLimit}, ctx)`, `groupWeight`, `groupEdgeCounts(model, cap)`, `highlightEdges(g, group, cap)`, `GroupValues`. Ranges come from `STYLE_RANGES`. `thinLimit` is a percent, and `null` means no limit (share 1). The pristine port before the R3.9 change is in `docs/kiro-workflows/style-engine/task-4/stroke.port.ts`, for diffing.

- `src/engine/style/stroke.test.ts` (new, 7 tests).
- `.kiro/specs/style-engine/design.md`: notes in the Stroke section on the final thinning method and on how P4 is measured.
- `tasks.md`: task 4 checked.
- `DEVLOG.md`: new entry.
- The playground, the prototype files, the goldens and `requirements.md` are untouched. The playground still imports the prototype, so it keeps working.

## R3.9 change (decided by Ramsi via the parent: option 1)

The faithful port failed P4. With all groups at -150, Poppins B kept 2 of 69 units and Creepster kept about 0.1%. Contours never flipped. What changed:

1. **Thickness** is computed per glyph and cached per contour (`WeakMap`, filled for the whole glyph on first use):
   - the shortest of 3 rays (bisector and both inward normals)
   - smoothed along the contour: `t[k] <= t[neighbour] + distance`
   - shared with the far side: the edge a ray hits gets `min(its t, ray length)` at both of its end points
   - smoothed again
2. **Caps:**
   - The prototype's amount clamp is kept.
   - New: the final inward displacement of every on-curve point (after miters and averaging) is capped at `share × t`.
   - New: each curve handle's inward displacement is capped at `share × min(t of its end points)`.
   - Share stays 0.2.

## P4 test, as implemented

- Original width = min(Lipschitz ray width, shrinking-ball diameter).
  - Lipschitz ray width: the shortest 3-ray hit at any node of the contour, plus the distance to that node.
  - Shrinking-ball diameter: over the original outline points, excluding the two edges that meet at the node.
- Remaining width = the shortest of the 3 rays from the moved node. Edges of the same contour within half the Lipschitz width along the outline are skipped as the near side; this is where small loops form at rounded corners.
- Probe over the six fonts (all groups -150, plus random negative styles): 10,249 inward-moving points.
  - 0 points below 40% of their width.
  - 37 points between 43% and 60%, all in Bungee and Creepster W/M/X crotches. There an oblique ray reads the far side's perpendicular move as longer.
- Bound used: `0.4 × width - 1`. The parent allowed this fallback; the design asked for 0.6. Recorded in the DevLog and design.md.
- fast-check: 20 runs of random negative values, plus a fixed all -150 run on every font.

## What I ran

- `timeout 600 npx vitest run src/engine/style/stroke.test.ts`: 7/7 pass, about 2 s.
- `timeout 600 npm test`: 13 files, 206 tests pass.
- `timeout 600 npm run build`: passes (tsc + vite). The first attempt failed on an unused import in the test; fixed.
- Temporary probe and debug test files were deleted.

## Spec questions and choices

- P4's exact 60% bound cannot be met as measured with rays at oblique crotches. I used the 40% fallback the parent approved.
- The design's P4 text describes the original thickness as a single bisector ray. A single ray overstates the width at rounded corners: Bungee F reads 720 units, the full stem. So the test uses the more robust width described above.
- Local loops at rounded corners pushed in further than their radius are tolerated. They are a few units in size and inherent to point offsetting; the test skips the near side. The test for no contour inside out still passes.
- The goldens with negative thickness (Future Racer Arcade, Cathedral, The Hollow) will likely differ. Task 7 stops for Ramsi's approval.
