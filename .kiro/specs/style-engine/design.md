# Design: style engine

Implements `requirements.md`. The behavior reference is the prototype in
`src/playground/` (`tags.ts`, `base.ts`, `thicken.ts`, `shape.ts`) and the four
golden examples in `golden/`. Shared rules: `.kiro/steering/font-engine.md`.

## Overview

```
starter FontModel (spec 1 loadFont)
  │
  ▼  tagModel            every segment gets its construction tag (R3.2)
  │
  ▼  Base stage          holes (R2.4-R2.8), then envelope (R2.1-R2.3)
  ▼  Stroke stage        thickness by group, thinning limit (R3)
  ▼  Warp stage          stretch, slant, wave, curve (R4)
  ▼  Placement stage     bounce, gap (R4)
  │
  ▼  fitMetrics          grow ascender/descender to contain all ink (R5)
  ▼
edited FontModel → spec 1 exportFont → .otf
```

One entry point: `applyStyle(starter: FontModel, style: Style): FontModel`.
Every stage is a pure function `(model, values, ctx) => model` that returns its
input unchanged (same object) when its values are at their defaults (R1.3).

## Files

New folder `src/engine/style/`. No React, no DOM, no `opentype.js`.

| File             | Contents                                                                          | From prototype           |
| ---------------- | --------------------------------------------------------------------------------- | ------------------------ |
| `style.ts`       | `Style` type, defaults, ranges, `readStyle`, `writeStyle`                         | new (R7)                 |
| `tags.ts`        | `Dir`, `TaggedSegment`, `geometricDir`, `dirOfSegment`, `tagModel`                | `playground/tags.ts`     |
| `contour-ops.ts` | `subdivide`, `warpContour`, edge helpers, vector math                             | `shape.ts`, `thicken.ts` |
| `base.ts`        | `applyBase`, envelope profiles, hole shapes                                       | `playground/base.ts`     |
| `stroke.ts`      | `applyStroke`, group weights, thinning limit, `groupEdgeCounts`, `highlightEdges` | `playground/thicken.ts`  |
| `warp.ts`        | `applyWarp` (width, height, slant, wave, curve)                                   | `playground/shape.ts`    |
| `placement.ts`   | `applyPlacement` (bounce, gap)                                                    | `playground/shape.ts`    |
| `metrics.ts`     | `capHeight`, `fitMetrics`                                                         | `thicken.ts` + new       |
| `pipeline.ts`    | `applyStyle`                                                                      | new                      |
| `index.ts`       | public exports                                                                    | new                      |

After the port, the playground UI (`Playground.tsx`) imports from
`src/engine/style/` and the prototype modules are deleted (task 8).

## Data model

### Style (R1.1, R7)

The format is exactly what the playground's "Copy settings" produces, minus
`starter`, so golden `style.json` files load without conversion.

```ts
type Style = {
  version: 1;
  base: {
    envelope: EnvelopeId;
    strength: number;
    hole: HoleId;
    holeSize: number;
  };
  thickness: Record<GroupId, number>; // 7 groups
  shape: {
    width: number;
    height: number;
    slant: number;
    wave: number;
    waveLength: number;
    curve: number;
    bounce: number;
    gap: number;
  };
  thinLimit: number | null; // percent; null = no limit (tuning only)
};
```

- `shape` keeps the prototype's name for compatibility. It holds both Warp
  (width, height, slant, wave, waveLength, curve) and Placement (bounce, gap)
  values. The pipeline reads the right fields for each stage.
- `thinLimit` default is 20 (measured, see requirements Open question 1). It
  stays in the style so the playground slider (R8) and golden examples keep
  working. Spec 5 may hide it from users.
- One table `STYLE_RANGES` lists min, max and default for every numeric field.
  The UI, the parser and the property-test generators all read it, so ranges
  are defined once.

### `readStyle(json: unknown): StyleResult` (R7.2)

`StyleResult = { ok: true; style; warnings: string[] } | { ok: false; error: string }`.

- Not an object (including arrays and null): `{ ok: false }`.
- Missing sections or fields: defaults, with a warning.
- Numbers outside the range: clamped, with a warning. Non-numbers: default.
- Unknown envelope or hole ids: `none`, with a warning.
- Unknown fields (including `starter`): ignored.
- `version` other than 1: read as version 1, with a warning.

`writeStyle(style): string` is `JSON.stringify` of the normalized style.
Round trip: `readStyle(JSON.parse(writeStyle(s))).style` deep-equals `s` (P8).

### Construction tags (R3.2)

```ts
type Dir = 'horizontal' | 'vertical' | 'diagonal' | 'curves';
type TaggedSegment = Segment & { tag?: Dir };
```

- `tagModel(model)` runs once at the start of `applyStyle`. It sets `tag` on
  every segment from its geometry in the starter font: lines within 8° of
  horizontal or vertical, other lines diagonal, cubics curves. The implied
  closing line has no segment, so its tag is computed from geometry wherever
  it is turned into an edge.
- `subdivide` and `warpContour` copy the tag of the source segment to every
  piece. Edges built inside `stroke.ts` carry the tag through `fromEdges`.
- Segments without a tag (new hole shapes) fall back to `geometricDir`.
- Tags are an extra optional property. The exporter ignores them. Spec 1's
  types stay unchanged.

## Stage design

Shared context: `ctx = { cap, scale }`, where `cap = capHeight(starter)` (top
of H, measured once on the starter) and `scale = unitsPerEm / 1000`.

> **Exception (task 7, found by the golden test):** the Stroke stage gets
> `cap = capHeight(Base output)`, as the prototype's `applyGroups` did. An
> envelope can make H taller (Arch: Bungee 720 to about 1139), and the Bottom
> and Top tapers follow that height. With the starter's cap, Cathedral's
> bottoms differed by up to 72 units from the prototype. Base, Warp and
> Placement keep the starter's cap.

### Base (`base.ts`, R2)

Ported from the prototype with one fix.

**Holes:** for each counter (positive signed area), find its parent outer
contour, then try sizes `k = holeSize/100 × 0.88^i` for `i = 0..11`. A
candidate fits when every flattened point, pushed out 10% from the hole's
center, is inside the parent and **not inside any other hole of the letter,
original or already replaced** (R2.6 fix: the prototype only checked original
holes). Holes are processed in contour order and each placed hole is added to
the check list. If nothing fits, keep the original hole (R2.7). A final check
also confirms the new hole contains none of the other holes' points, which
catches one hole swallowing another.

**Envelope:** unchanged from the prototype: per-letter ink bounds, profile
functions `width(v)` and `top(u)`, edges cut to `cap/16` before warping.

### Stroke (`stroke.ts`, R3)

Ported from `thicken.ts`:

- Per-point amounts: sum of `value × weight` over groups, clamped once to
  -150..200, times `scale`.
- Group weights: direction groups and Inner are 0 or 1 from the tag and the
  contour's winding. Bottom is `smoothstep((0.6 cap - y) / 0.6 cap)`, Top is
  `smoothstep((y - 0.4 cap) / 0.6 cap)`.
- Smooth points move along the averaged normal by the averaged amount;
  corners use the mitered intersection with the limits in R3.8; cubics use the
  variable-width control-polygon offset with the sanity fallback.

**Thinning limit (R3.9):** before computing point moves, clamp every negative
amount to `-share × thickness`, where thickness is a ray cast from the point
along the inward bisector normal to the nearest outline of the same letter.
The default share is 0.2.

> **Final method (task 4, decided with Ramsi).** The port showed that the
> amount clamp above is not enough: miters, smooth-point averaging and curve
> handles moved points further than the clamped amount, and the two sides of a
> stroke measured different thicknesses. With all groups at -150, Poppins B kept
> 2 of 69 units. Contours never flipped, but strokes nearly vanished. What
> `stroke.ts` does now:
>
> 1. **Thickness per point, per glyph:** the shortest of three rays into the
>    ink (the bisector and both edges' inward normals). Then it is smoothed
>    along the contour: a point's thickness may exceed a neighbour's by at most
>    the distance between them. This stops a ray that escapes down a stem at a
>    rounded corner. Then it is shared with the far side: the edge a point's
>    ray lands on gets at most that ray's length at both of its end points, and
>    the smoothing runs again. Both sides of a stroke then thin by a share of
>    the same width.
> 2. **Caps:** the amount clamp stays. In addition, the **final** inward move of
>    every on-curve point (after miters and averaging, corners included) is
>    capped at `share × thickness`. Each curve handle's inward move is capped
>    at `share × min(thickness of its two end points)`.
>
> The cache is still per contour object, filled for the whole glyph at once.

Thickness values are cached per contour object in a `WeakMap`. The cache is
valid because stages never mutate inputs.

**What P4 actually checks:** the prototype measurement only counted
whole-contour direction flips. P4 checks the stroke: for every point that
moved inward, the ray from its new position along the same inward direction
must still hit the outline at a distance of at least `(1 - 2 × share) ×
original thickness - 1 unit`. That means the stroke kept its minimum width
and did not cross itself.

> **As implemented (task 4).** The test measures in its own way, separate from
> the engine:
>
> - **Original width:** the smaller of two values. One is the shortest ray at
>   any point of the contour plus the distance to that point. The other is
>   the diameter of the largest circle touching the point inside the ink.
> - **Remaining width:** the shortest of the three rays from the moved point
>   to the far side. Edges of the same contour within half the ray width
>   along the outline are skipped, because offsetting a rounded corner by more
>   than its radius leaves a tiny local loop there.
>
> Across all six fonts, 10,249 inward-moving points were measured. 37 points,
> all in Bungee and Creepster W/M/X crotches, keep 43-60% of the width. There,
> an oblique ray turns the far side's perpendicular move into a longer
> distance. The acceptance bound is therefore 40%, as agreed with Ramsi.
>
> **Narrowed in task 8 (rounded convex corners).** A random P4 run (seed 1161582470) failed on Creepster F with Top -65: a point at the top of the F's
> right ear kept 45.1 of a measured 119.6 units (needed 46.9). The engine was
> within its limit there (moved 43.2 of an allowed 47). The cause is the
> measurement: at a rounded convex corner, both sides move inward, so an
> exact offset shrinks the corner radius from about 60 to 15, and the test's
> "original width" (119.6) is the corner size, not the 235-unit stroke.
> Four fixes to the ray measurement were tried and rejected: each either
> still failed the F on another seed or switched off real checks elsewhere
> (Bungee K crotch, Abril T, up to 20% of measurements).
>
> Decision (Kiro, agreed by Ramsi): R3.9's user-facing promise is "no stroke
> vanishes or turns inside out", which holds here, so the engine and the
> goldens stay unchanged and P4 is narrowed. Points in a **rounded convex
> corner**, classified from the _original_ outline (corner size under 75% of
> the ray width, and the outline turning toward the ink by more than 45° within
> 0.75 × that width, counting only steps under 30°), must keep **10% of the
> corner size**. All other points keep 40% of their width. Corner share of
> measured points: Poppins 0%, Source Sans 3 0%, Zilla Slab 0%, Abril 1.4%,
> Creepster 27%, Bungee 50% (every Bungee corner is slightly rounded). So P4 is
> weaker on Bungee and Creepster than on the other fonts. That is the honest
> cost of this choice. The F case is kept as a named example test (direction,
> area and the 10% bound). Checked with 6 seeds × 60 runs, all passing.

### Warp and Placement (`warp.ts`, `placement.ts`, R4)

Ported from `applyShape`, split in two:

- Warp: width and height scale from the origin, then curve, then wave (x and
  y), then slant. Edges are cut to `cap × height / 16` only when wave or curve
  is non-zero.
- Placement: bounce offset `bounce × scale × bounceOf(unicode)` and gap
  (`gap × scale / 2` shift, `gap × scale` added to the advance width). Advance
  widths are rounded and clamped at 0 (R4.3).

The prototype ran these as one pass in the order stretch, curve, wave, slant,
bounce, gap. Splitting them keeps that order, so golden examples match.

### `fitMetrics` (R5)

After Placement, find the highest and lowest ink point over all letters
(flattened at 16 steps). Set `ascender = max(starter ascender, ceil(top))` and
`descender = min(starter descender, floor(bottom))`. Spec 1's exporter already
writes `model.metrics`, so no exporter change is needed. Check during task 6
that `opentype.js` uses these values for `hhea` and `OS/2` (`sTypoAscender`,
`usWinAscent`); if it does not, set them through the font's `tables`, and
record which in the DevLog.

### `applyStyle` (`pipeline.ts`, R1)

```ts
function applyStyle(starter: FontModel, style: Style): FontModel {
  const ctx = {
    cap: capHeight(starter),
    scale: starter.metrics.unitsPerEm / 1000,
  };
  const tagged = tagModel(starter);
  const out = applyPlacement(
    applyWarp(
      applyStroke(applyBase(tagged, style.base, ctx), style, ctx),
      style.shape,
      ctx,
    ),
    style.shape,
    ctx,
  );
  return isDefaultStyle(style) ? starter : fitMetrics(out, starter.metrics);
}
```

`isDefaultStyle` returns the starter object itself, so P1 can use identity.

## Golden example test (R9.3)

`src/engine/style/golden.test.ts`:

1. For each folder in `.kiro/specs/style-engine/golden/`, read `style.json`
   (`readStyle` on its `style`, starter from `style.starter`), load the
   starter, run `applyStyle`, export, then `loadFont` the result.
2. `loadFont` the folder's `reference.otf` the same way, so both sides go
   through identical cleanup, rounding and winding normalization.
3. Compare per letter: same advance width; same contour count; and for each
   contour pair (in order), the symmetric Hausdorff distance between their
   flattened outlines (16 steps per curve) is at most **2 font units**.
4. Report every letter that differs, with the distance, so a failure explains
   itself.

Hausdorff distance tolerates different point counts. 2 units covers CFF
integer rounding on both sides.

Expected one-time differences: R2.6 (holes overlapping in B). If a golden
example fails only on B for that reason, task 7 regenerates that reference
with the new engine, renders both images side by side, and asks Ramsi to
approve before committing (R9.4).

## Error handling

- `readStyle` never throws (P8). It returns `{ ok: false }` with a message for non-objects.
- `applyStyle` assumes a valid `Style` (it only accepts the type `readStyle` produces).
- Geometry fallbacks are silent and local: a hole that does not fit keeps its
  original shape, a bad curve-offset intersection falls back to moving handles
  with their points. These are the prototype's behaviors.

## Testing strategy

Tests next to the code, in `src/engine/style/*.test.ts`. Real-font tests use
`public/fonts/`. Generators read `STYLE_RANGES`.

| Property                                                         | Requirement | Notes                       |
| ---------------------------------------------------------------- | ----------- | --------------------------- |
| P1 default style returns the starter object                      | R1.3        | identity                    |
| P2 applying twice gives deep-equal results                       | R1.4, R1.5  | any style                   |
| P3 any style exports, re-parses, has A-Z, finite, integer widths | R6.1        | all six fonts, 40 runs      |
| P4 thinning keeps the minimum stroke width                       | R3.9        | negative values only        |
| P5 new holes inside the letter, never overlapping                | R2.5, R2.6  | every shape, sizes 30-150   |
| P6 cut pieces keep their parent's tag                            | R3.2        | every envelope              |
| P7 all ink inside exported ascender and descender                | R5, R6.3    | any style, parse the export |
| P8 style JSON round-trips; `readStyle` never throws              | R7          | `fc.anything()`             |

Example tests: each stage at defaults returns its input object; the B hole
overlap cases from the review (Poppins and Source Sans 3 circle at 150%, Zilla
Slab diamond at 150%) as named regression tests; Creepster's group report shows
2 horizontal edges (R3.11).

Performance (R1.6): a Node test applies a non-trivial style to Poppins and
Creepster and fails above 500 ms (a loose bound for slow CI machines). The
real check is in the browser on Ramsi's laptop, recorded in the DevLog.

Dev-time checks (R6.2, R6.5), task 9: FontForge validation of the four golden
exports (no open or wrong-direction contours), and rendering in Chrome,
Firefox and as an installed Windows font.

## Decisions and alternatives

| Decision                               | Alternative                   | Why                                                    |
| -------------------------------------- | ----------------------------- | ------------------------------------------------------ |
| Keep the playground's JSON format      | New clean format              | Golden examples and copied settings load unchanged     |
| Tags as an optional segment property   | Parallel tag arrays           | Tags travel through every copy and split for free      |
| Compare goldens by Hausdorff distance  | Pixel diff of rendered images | No image tooling in `npm test`; robust to point counts |
| `fitMetrics` after Placement           | Fixed taller metrics          | Line spacing only grows when a style needs it          |
| Port first, refactor never (this spec) | Clean rewrite                 | The goldens encode quirks Ramsi likes                  |
