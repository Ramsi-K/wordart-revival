# Risk check for spec 2 (edge groups)

Run on Day 2 with a throwaway prototype (`scratch/spec2/riskcheck.ts`,
gitignored) on all six starter fonts, plus FontForge 20251009 through the
FontForge MCP. Decisions from Ramsi before the check: keep the seven groups
provisionally, add signed values on overlapping edges and clamp the sum once,
trial range -40 to +80 per 1000 em.

## What the prototype did

- Classified every edge of A-Z (including implied closing lines) as in R2:
  direction with an 8° tolerance, ink side, zone by edge midpoint against cap
  height (measured from H), outer or counter.
- Applied thickness with this join rule: both edges moved = mitered (miter
  limit 3x the offset); one edge moved = the anchor slides along the fixed
  neighbour's tangent; smooth joins (under 3°) = move along the normal.
  Curves used Tiller-Hanson (offset the three control-polygon legs and
  intersect). Handles next to a moved anchor on a fixed curve move rigidly.
- 21 settings per font, 126 exports: each group alone at -40 and +80, plus
  `ALL+80`, `ALL-40`, `horizontal+80 + bottom+80` (sum clamped to 80),
  `horizontal+80 + bottom-40` (signed sum +40), `vertical-40 + curves+80`,
  `inner-40 + top+80`, `bottom+80 + top-40`.

## Results

### 1. Group sizes

| Font | Edges in A-Z | Horizontal | Vertical | Diagonal | Curve |
|---|---|---|---|---|---|
| Poppins | 387 | 96 | 62 | 46 | 183 |
| Source Sans 3 | 323 | 103 | 64 | 56 | 100 |
| Zilla Slab | 574 | 202 | 161 | 65 | 146 |
| Abril Fatface | 637 | 202 | 171 | 46 | 218 |
| Bungee | 646 | 118 | 129 | 36 | 363 |
| Creepster | 2009 | **2** | 20 | 8 | 1979 |

Creepster is almost all curves, so "Horizontal strokes", "Vertical stems" and
"Diagonals" do nearly nothing on it (2, 20 and 8 edges). R3.2 (report empty or
near-empty groups) matters more than expected.

### 2. Stroke thickness (per 1000 em, measured at every edge midpoint)

| Font | Thinnest | 5th percentile | Median |
|---|---|---|---|
| Abril Fatface | **16** | 19 | 137 |
| Zilla Slab | 53 | 63 | 71 |
| Source Sans 3 | 57 | 67 | 80 |
| Poppins | 59 | 74 | 88 |
| Creepster | 51 | 109 | 180 |
| Bungee | 154 | 191 | 248 |

A group at -40 moves *both* sides of a stroke when both sides are in the group
(for example both edges of a vertical stem), removing 80 units. That is more
than the median stroke of four fonts, and five times Abril's hairlines.

### 3. FontForge validation of all 126 exports

Letters with new problems compared with the starter font (out of 3276
letter-settings): **1641**. Almost all are self-intersections.

Then FontForge `removeOverlap` + `correctDirection` on every letter, to test
whether merging overlaps after the edit is a viable fix: **992 remain**.

- **Thickening mostly works once overlaps are merged.** `ALL+80`: Abril 22 to 0,
  Source Sans 13 to 0, Bungee 22 to 3, Zilla 18 to 1, Poppins 4 to 1.
  `top+80`: Bungee 17 to 0. The overlaps are real ink meeting ink (the R's leg
  running into its stem, the gap between A's feet closing), which is the
  correct result of thickening and should be merged.
- **Thinning at -40 fails and merging does not help.** `horizontal-40`: Abril
  22 to 22, Zilla 22 to 22. `ALL-40`: Poppins 24 to 22. Strokes collapse and
  turn inside out, which no cleanup can repair.
- **Leftover thickening failures** are a few letters per font (G, M, Z, S, Q,
  and in Creepster 9 to 15 letters): spikes and small loops where the join
  rule meets very short edges and sharp corners.

### 4. "Bottom edges" on A, O, R

![Bottom edges selection](../../../docs/images/spec2-bottom-selection.png)
![Bottom +80 with the prototype](../../../docs/images/spec2-bottom-plus80-prototype.png)

The midpoint rule selects **whole edges**, so the result depends on how each
font happens to split its outlines:

- Poppins A: the feet are selected but the diagonals are not (their midpoints
  are in the middle zone). Bungee A: the long verticals are selected up to
  their tops, because their midpoints are in the bottom zone.
- Abril R: the long leg curve is selected almost to cap height.
- Source Sans O vs Poppins O: one selects the bottom half, the other the bottom
  quarter, for the same visual shape.

So "Bottom edges" does not mean "the bottom third of the letter" in a
consistent way. The edited images also show a hard step where a moved edge
meets an unmoved one (Bungee A's sides, Poppins O's counter).

### 5. Curve offset accuracy (O, "curves" group)

Worst distance error of the prototype curve offset against a true offset:

| Font | +80 | -40 |
|---|---|---|
| Poppins | 1.0% | 1.0% |
| Zilla Slab | 2.4% | 2.4% |
| Abril Fatface | 4.8% | 4.6% |
| Source Sans 3 | 7.9% | 7.5% |
| Bungee | 41% | 2.3% |
| Creepster | 100% | 27% |

Tiller-Hanson is fine for smooth, large curves (under 8%). It breaks where the
offset is larger than the curve's radius: Bungee's small O counter and
Creepster's drips. Those cases are also where counters vanish.

## Conclusions for the design

1. **Merge overlaps after every edit.** Thickening legitimately makes strokes
   touch. Needs a boolean union that runs in the browser and keeps curves.
   Candidate: paper.js (`unite`, `resolveCrossings`). To be verified in the
   design phase. FontForge cannot be used at runtime.
2. **Limit thinning per edge, not per font.** -40 is unusable: an edge should
   move inward by at most a fraction of the local stroke thickness at that
   edge (measured as above). Proposal: 35%, so a stroke with both sides in the
   group keeps at least 30% of its width. Abril's hairlines then barely thin,
   which is correct.
3. **Split edges at zone boundaries** (y = cap/3 and 2·cap/3) before
   classifying, so "Bottom edges" means the bottom third of every letter in
   every font. This changes edge addresses, which is fine because loading is
   deterministic.
4. **Fix the join rule at short edges.** Cap how far an anchor may slide to the
   length of the neighbouring edge, and lower the miter limit to 2x.
5. **Counters that would vanish are a safety-limit case (R6.2).** Shrinking
   counters to nothing (Bungee, Creepster) should reduce the effective value
   for that letter rather than produce a broken font.
6. Creepster will only partly support the line-based groups. Show that in the
   UI (R3.2) instead of pretending.

## Open decision for Ramsi

**Step or taper at zone boundaries.** With edges split at the zone boundary,
"Bottom edges +80" moves the part below the boundary by the full amount and
leaves the part above it alone, giving a visible step (Bungee A above). The
alternative is a taper: full offset at the baseline, fading to zero at the
boundary. The step is bolder and more WordArt-like; the taper looks smoother
and is less likely to make spikes.
