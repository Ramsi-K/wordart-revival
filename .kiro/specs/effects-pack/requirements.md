# Spec 4: Effects pack

Status: requirements complete. Design: `design.md`. Tasks: `tasks.md`.

## Purpose

Add eight new effects to the style engine from spec 3
(`.kiro/specs/style-engine/`), each one small, independent and shippable on
its own: five quick ones (Melt, Twist, Rough, Pixel, Flip) and three classic
WordArt letter styles (Outline, Inline, Corner rounding). Ramsi picked all
eight after using the playground. Then **Surprise me** (R9), a random font
generator built from every control.

Every effect gets a control in the playground as it lands, so Ramsi can see
it the same day. Work stops cleanly after any effect if time runs short.

## Scope

In scope: the eight effects, their style fields, their playground controls,
and their tests.

Out of scope: the real UI and preset gallery (spec 5), lowercase and digits
(spec 6), colour.

## Rules inherited from spec 3

These are not repeated per effect. Every effect SHALL:

1. Be off by default, and WHEN off, return its stage input unchanged (same object) (spec 3 R1.3).
2. Store its values in the style, with ranges in `STYLE_RANGES`, read and clamped by `readStyle` (spec 3 R7). Existing style files without the new fields SHALL load with the effect off, so the four golden examples stay unchanged.
3. Keep every spec 3 acceptance check (spec 3 R6): no crash, finite coordinates, valid export with A-Z, no open or wrong-direction contours, no clipped letters (vertical metrics grow, spec 3 R5).
4. Be deterministic: the same style and font give identical output. Effects that look random use a seed stored in the style.
5. Keep construction tags (spec 3 R3.2) on every segment it copies or cuts.
6. Get a control in the playground (slider, toggle or choice) as part of its task.
7. Effects with a seed (Melt, Rough) SHALL have a **Reroll** button in the playground that picks a new random seed, so the user never types a seed number.

## Pipeline placement

Spec 3's stages stay in their order. This spec adds one new stage, **Finish**,
between Warp and Placement:

1. Base (spec 3)
2. **Stroke:** thickness (spec 3), then **corner rounding**, then **outline or inline**
3. **Warp:** stretch, slant, wave, curve (spec 3), then **twist**, then **flip**
4. **Finish (new):** **melt**, then **rough**, then **pixel**
5. Placement (spec 3)

Why this order: corners are rounded before outlining so the outline follows
the rounded shape. Melt runs after Warp so drips always fall straight down,
even on slanted letters. Pixel runs last of all shape changes so its grid is
never bent afterwards.

## Requirements

### R1. Melt

**User story:** As a user, I want letters that look like they are melting, for Halloween.

1. Controls: amount 0 to 300 per 1000 em (default 0), seed (whole number), drip width 50 to 200% (default 100, added Day 3).
2. Drips SHALL hang from the **lowest parts of each letter** (the bottoms of stems, legs and bowls), like real paint (Open question 1).
3. Each letter SHALL get 1 to 3 drips. Their positions among the lowest parts and their lengths (between 70% and 100% of the amount; 40% before Day 3) SHALL come from the seed and the letter, so letters melt differently but repeatably.
4. A drip SHALL be smooth and rounded at its end, swelling slightly into a drop, and connected to the letter (no floating blobs). It SHALL be narrower than the stem it hangs from (about half), so it reads as a drip and not a longer stem. The outline SHALL never fold over itself.
6. **Juicier Melt (Day 3, approved by Ramsi):** the first version used a bell-shaped profile that pulled every stem into a thin V-spike. Replaced by a flat-topped profile with rounded shoulders (a U-shaped tip), a sideways swell at the tip, narrower drips, and longer lengths. See design.md.
5. Points above 50% of cap height SHALL NOT move.

### R2. Twist

**User story:** As a user, I want letters that spiral.

1. Control: angle -90 to +90 degrees (default 0).
2. Each point SHALL rotate around the letter's center by an angle that grows smoothly with height: 0 at the baseline, the full angle at cap height.
3. Straight edges SHALL bend (cut into short pieces before rotating).

### R3. Rough

**User story:** As a user, I want a hand-drawn, sketchy edge.

1. Controls: amount 0 to 40 per 1000 em (default 0), seed.
2. Edges SHALL be cut into short pieces, then every point SHALL move by seeded noise of up to the amount, smooth along the outline (not jagged point by point).
3. The noise SHALL be continuous across a contour's start and end, so there is no visible seam.

### R4. Pixel

**User story:** As a user, I want a blocky 8-bit look.

1. Control: grid size 0 (off) or 10 up to the starter font's own maximum, at most 120 per 1000 em. Each font's maximum is the largest multiple of 10 at which no letter A-Z goes blank (decided with Ramsi, Day 3): Source Sans 3 80, Poppins 110, the other four 120. A style asking for more is clamped to the font's maximum.
2. Curves SHALL become straight pieces, then every point SHALL snap to the grid.
3. Zero-length pieces, repeated points, and contours left with no area SHALL be removed.
4. Every remaining contour SHALL keep the winding convention. Holes that collapse at a coarse grid are allowed to disappear.

### R5. Flip

**User story:** As a user, I want mirrored or upside-down letters.

1. Control: None, Mirror (left-right), Upside down.
2. Mirror SHALL flip each letter within its own advance width. Upside down SHALL flip it vertically around half the cap height, so letters still sit on the baseline.
3. Flipped contours SHALL be re-normalized to the winding convention.

### R6. Outline

**User story:** As a user, I want hollow letters, the classic WordArt outline style.

1. Controls: on or off, wall thickness 10 to 120 per 1000 em (default 40).
2. WHEN on, every letter SHALL become hollow: its ink becomes a band of the wall thickness that follows the letter's edge, including around holes.
3. Where a stroke is thinner than two walls, the stroke SHALL stay solid there rather than break into slivers.
4. Outline SHALL use the same offset rules as thickness (spec 3 R3.8 corners, R3.9 limit), so it behaves the same on every font.
5. Outline combines with thickness: thickness runs first, and the outline follows the thickened shape (Open question 2).

### R7. Inline

**User story:** As a user, I want a thin line running inside every stroke, like circus posters.

1. Controls: on or off, line width 5 to 40, inset 10 to 80 per 1000 em.
2. WHEN on, a gap of the line width SHALL run inside every stroke, at the inset from its edge.
3. Parts of a stroke thinner than `2 × inset + line width` SHALL keep no gap rather than break.
4. Outline and Inline SHALL be mutually exclusive. Turning one on turns the other off.

### R8. Corner rounding

**User story:** As a user, I want soft, rounded letters, or crisp ones.

1. Control: radius 0 to 100 per 1000 em (default 0).
2. Every sharp corner (where the outline turns by more than 30 degrees) SHALL be replaced by a round arc of that radius.
3. The radius SHALL be limited to 45% of the shorter neighbouring edge, so arcs never overlap.
4. Corners that are already smooth SHALL stay unchanged.

### R9. Surprise me

**User story:** As a user, I want one button that invents a whole new font for me, then I tweak it or click again.

1. The engine SHALL provide `surprise(seed)`, returning a starter font id and a complete style.
2. A surprise SHALL pick one of the starter fonts and 2 to 4 effects or groups of controls (from base shapes, thickness, warp and this spec's effects), each at a value inside a "sensible" sub-range defined per control in the design, so results stay readable rather than unreadable mush.
3. WHEN the same seed is used, `surprise` SHALL return the same starter and style, so a surprise can be saved, shared or put in the gallery.
4. Every surprise SHALL pass spec 3's acceptance checks (valid export with A-Z, no clipping), tested over many seeds.
5. **Readability check:** across 200 seeds, every letter of every surprise SHALL keep a visible outline (positive area) and the letters A-Z SHALL stay distinct from each other (no two letters with near-identical outlines). The design defines "near-identical".
6. The playground SHALL get a **Surprise me** button that applies a new random seed. The real UI button belongs to spec 5.

## Properties for property-based testing

- P1 `each effect at its default returns its stage input unchanged`, one per effect
- P2 `any style with every effect in range exports a valid font with A-Z`, all six fonts (extends spec 3 P3)
- P3 `the four golden examples are unchanged` (spec 3 golden test keeps passing)
- P4 `melt leaves every point above 50% of cap height unchanged` (R1.5)
- P5 `melt, rough and twist are repeatable`: same style twice, identical output
- P6 `flip twice is the identity` (R5)
- P7 `pixel output lies on the grid` (R4.2)
- P8 `corner arcs never overlap`: after rounding, no contour crosses itself where it did not before (R8.3)
- P9 `outline walls are the requested thickness` within 1 unit, where the stroke is thick enough (R6.2)

## Golden examples

After the effects are done, Ramsi makes new favourites that use them, and
they join `.kiro/specs/style-engine/golden/` under the same rules (spec 3 R9).

- P10 `surprise is repeatable and always valid`: the same seed gives the same result; any seed passes the acceptance checks (R9)

## Decisions (made with Ramsi)

1. **Melt drips** hang from the lowest parts of each letter, like real paint (R1.2).
2. **Outline with thickness:** combined. Thickness runs first, then the outline follows the thickened shape (R6.5).
3. **Order of work:** Melt, Twist, Flip, Rough, Pixel, Corner rounding,
   Outline, Inline, then Surprise me. Melt first because it is the Halloween
   one for the demo; Outline and Inline late because they are the hardest;
   Surprise me last because it uses every other effect.
4. **Starter fonts:** six is enough for now. A typewriter/monospace and a
   handwritten font are candidates after spec 5, if time allows.

## Open questions

None.
