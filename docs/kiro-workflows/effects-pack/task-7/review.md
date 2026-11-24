# Corner rounding in the Stroke stage (effects-pack task 7)

Task 7 adds `corners.ts`. It replaces every join that turns by more than 30 degrees with a cubic arc of the requested radius. The cut is capped at 45% of the shorter neighbouring edge. Contours without a sharp corner come back as the same object. `applyStrokeEffects` now calls it, so rounding runs before Outline and Inline, and the playground has a Corner radius slider (0..100, neutral 0). The requirement R8.1 to R8.4 behaviours are implemented and covered by tests. Golden examples are untouched, and no existing test was edited or removed.

Watch for: (1) the P8 property runs only 2 fast-check runs per font, although it also loops over fixed radii, so it is thinner than it looks (confirmed, non-blocking). (2) The working tree holds unrelated changes (steering/design.md, reap-shells.mjs, studio-ui spec, DEVLOG) that should not land in a task 7 commit (confirmed, non-blocking).

**Verdict**: APPROVED

## High-level view

Rounding is a per-contour pass. Each vertex gets a trim distance of `min(r·tan(θ/2), 0.45 × shorter neighbour length)`, the neighbours are cut back by arc length, and a cubic arc tagged `curves` fills the gap. Trimmed edges keep their original tag, so thickness groups still follow the original letter. Concave and convex corners are both rounded, a design choice recorded in design.md.

The tests cover P1 (radius 0 returns the input object), P8 (no new self-crossings, finite points, repeatable, across all six fonts), unchanged smooth contours, the 30 degree threshold, an exact quarter circle, the 45% limit and tag preservation. P8 is the weakest of these.

<details>
<summary>Issues (4)</summary>

1. **P8 run count** — `numRuns: 2` per font (plus radii 100, 1, 37) gives few samples of a property test. Raise it, or replace the property wrapper with an explicit radius sweep. Possible-severity, non-blocking.
2. **Arc handles on curved neighbours** — the turn angle θ is measured at the corner, but the handle length uses the tangents at the cut points. For cubic neighbours the arc is then only approximately circular, and no test checks it (likely). Acceptable; add a test with a curved neighbour if exactness matters.
3. **Unrelated changes in the working tree** — steering/design.md, tools/reap-shells.mjs, `.kiro/specs/studio-ui/` and the DEVLOG change belong to other work. Commit them separately.
4. **P1 only at function level** — no test checks that the full pipeline at the default style leaves `applyStrokeEffects` output identical for corners. Existing golden and default-style tests cover this indirectly (results.md reports them passing), so this is informational.

</details>

<details>
<summary>Details</summary>

## Trim and arc construction

The 45% cap applies to each vertex independently against the shorter of its two neighbours. Two adjacent corners can each take up to 45% of the shared edge, so the sum stays at 90% and arcs never overlap, which is what P8 relies on. The `MAX_TURN` clamp at 179.9 degrees keeps the trim finite on cusps, and the cap then decides the size.

For a cubic neighbour, the trim is converted to a parameter through a 32-sample arc-length table. The arc is a standard circular-arc cubic with handle `(4/3)·tan(θ/4)·r`, but its handles follow the cut-point tangents, not the corner tangents (design.md choice c). For lines the two are equal. For curves the arc is a smooth blend, not a true circle. Confidence: likely. No test exercises a curved neighbour on a sharp corner other than through the six starter fonts under P8, and P8 checks only crossings.

## Test strength

The geometry tests are meaningful: the right-angle test checks that points lie 50 from the arc centre. The 45% test uses a 20-wide rectangle and checks that nothing leaves the original box. The mixed-contour test shows that a 20 degree bend is kept while a 90 degree corner is replaced. P8 compares crossings against the unrounded contour, so existing self-crossings in a font do not cause false failures. The weakness is sample count: `fc.assert` with `numRuns: 2` draws two radii per font, plus the fixed list.

Not tested: a contour with a cusp (turn near 180 degrees), a zero-length edge, and the interaction with Outline and Inline (those tasks are not done yet).

## Scope

`splitCubic` and `Cubic` are now exported from contour-ops.ts, with no behaviour change. The playground slider uses `STYLE_RANGES` and is wired through `setEffects`. The golden directory shows no changes in `git status`. The unrelated changes in the tree are listed in the issues.

</details>

<details>
<summary>File map</summary>

- `src/engine/style/corners.ts` (new): corner detection, trimming and arc insertion.
- `src/engine/style/corners.test.ts` (new): P1, P8 and geometry tests.
- `src/engine/style/stroke.ts`: `applyStrokeEffects` calls `applyCorners`.
- `src/engine/style/contour-ops.ts`: exports `splitCubic` and `Cubic`.
- `src/playground/Playground.tsx`: Corner radius slider.
- `.kiro/specs/effects-pack/design.md`, `tasks.md`: choices recorded, task ticked.
- `DEVLOG.md`: entry.
- Unrelated: `.kiro/steering/design.md`, `tools/reap-shells.mjs`, `.kiro/specs/studio-ui/`.

Full diff: `git diff HEAD`.

</details>
