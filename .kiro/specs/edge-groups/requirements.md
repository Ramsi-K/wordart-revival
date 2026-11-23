# Spec 2: Edge groups and group thickness

Status: **superseded by spec 3** (`.kiro/specs/style-engine/`), whose R3
replaces these requirements. Kept as a record of how the plan changed. The
risk check in `research.md` is still valid and is used by spec 3.

Previous status: requirements draft, **not locked**. Risk check done (`research.md`).

**Out of date in places.** After the risk check, an off-spec prototype in
`src/playground/` was built so Ramsi could see the behavior (see DEVLOG, "Off-spec
detour"). Ramsi approved from it: a per-point taper for the Bottom and Top
groups instead of a hard zone step, a range of -150 to +200, and overlaps as
a user choice. These are not yet written into the requirements below. Update
this file before the design.

## Purpose

This is the heart of the editor. The user picks a named group of edges, such
as "Horizontal strokes" or "Bottom edges", moves one thickness slider, and the
change applies to the matching edges of every letter at once. The tool finds
the edges itself. The user never selects points.

Builds on spec 1 (`.kiro/specs/glyph-model/`): the `FontModel`, normalized
winding, and export. Follows the edge-group rules in
`.kiro/steering/font-engine.md` ("What an edge group edits").

## Scope

In scope: automatic classification of every segment of A-Z into groups, a
thickness value per group, applying the values to produce an edited
`FontModel`, and safety limits so edits never produce a broken font.

Out of scope: the UI (sliders, highlighting), italic angle, proportion and
other global sliders, shape choices, lowercase, digits, kerning, and editing
individual points by hand.

## Glossary

- **Edge:** one segment of a contour, including the implied closing line.
- **Ink side:** the side of an edge where the letter is filled. Because spec 1
  normalizes winding (outer clockwise, counters counter-clockwise, Y up), the
  ink is always on the right when walking along a contour.
- **Away-from-ink normal:** the unit normal of an edge pointing out of the ink.
- **Group:** a named set of edges chosen by a rule, applied across all letters.
- **Thickness value:** a number in font units per 1000 em. Positive moves the
  group's edges away from the ink (bolder), negative moves them into the ink
  (thinner).
- **Join anchor:** an on-curve point where a group edge meets an edge that is
  not in the group.
- **Cap height:** the height of capital letters in the starter font, used to
  split letters into bottom, middle and top zones.

## Requirements

### R1. Every edge is addressable

**User story:** As a developer, I want every edge of a letter to have a stable
address, so that groups can refer to edges and tests can check them.

1. The system SHALL give every edge an address `(contourIndex, edgeIndex)`, where the implied closing line of a contour, when present, is the last edge.
2. WHEN the same font is loaded twice, the system SHALL produce the same addresses for the same edges.

### R2. Classify edges

**User story:** As a user, I want the tool to find matching parts of every
letter for me, so that I never select points.

1. The system SHALL classify every edge of A-Z by **direction**: horizontal (a line within 8° of horizontal), vertical (a line within 8° of vertical), diagonal (any other line) or curve (a cubic).
2. The system SHALL classify every edge by **ink side**: for horizontal edges, ink below (a top edge) or ink above (a bottom edge); for vertical edges, ink right (a left edge) or ink left (a right edge).
3. The system SHALL classify every edge by **zone**: bottom, middle or top, by where its midpoint sits relative to the starter font's cap height (bottom third, middle third, top third). Edges below the baseline or above the cap height belong to the nearest zone.
4. The system SHALL classify every edge as belonging to an **outer** contour or a **counter**.
5. Classification SHALL depend only on the edge's geometry and the font's cap height, so the same shape is classified the same way in every letter and every font.

### R3. Named groups

**User story:** As a user, I want a short list of groups with plain names.

1. The system SHALL offer these groups, each defined by the classification in R2:

   | Group                   | Rule                   |
   | ----------------------- | ---------------------- |
   | Horizontal strokes      | direction = horizontal |
   | Vertical stems          | direction = vertical   |
   | Diagonals               | direction = diagonal   |
   | Curves                  | direction = curve      |
   | Bottom edges            | zone = bottom          |
   | Top edges               | zone = top             |
   | Inner shapes (counters) | contour = counter      |

2. For each starter font, the system SHALL report how many edges and which letters each group contains, so the UI can disable or explain an empty group.
3. Group names SHALL use plain words. Type-design terms appear only in brackets as a hint.

### R4. Apply group thickness

**User story:** As a user, I want to move one slider and see the matching parts
of all letters get thicker or thinner.

1. WHEN a group has thickness value `t`, the system SHALL move each of that group's edges by `t × unitsPerEm / 1000` font units along its away-from-ink normal.
2. WHEN `t` is 0 for every group, the edited font SHALL equal the original exactly.
3. The system SHALL move only: points of group edges, join anchors, and the control points next to join anchors. Every other point SHALL stay exactly where it was (`font-engine.md`).
4. At a join anchor, the system SHALL keep the non-group neighbour connected. How the anchor moves is defined in the design as a testable rule. A straight non-group neighbour SHALL stay straight.
5. Where two adjacent edges are both in the moved set, the system SHALL place their shared point so both edges keep their offset direction (a mitered join), with a limit so very sharp corners do not create long spikes.
6. Edits SHALL be applied to the original model each time, never on top of a previous edit, so the result depends only on the current thickness values.
7. Advance widths SHALL NOT change in this spec.

### R5. Overlapping groups

**User story:** As a user, I want two groups to work together when an edge is in both.

1. WHEN an edge belongs to several groups with non-zero values, the system SHALL add the signed values, then clamp the sum once to the allowed range (decided with Ramsi). Example: Horizontal +80 and Bottom -40 give +40 on a bottom horizontal edge; Horizontal +80 and Bottom +80 give +80, not +160.

### R6. Safety limits

**User story:** As a user, I want any slider position to produce a font that still works.

1. The system SHALL limit each thickness value to a range defined in the design (Open question 2).
2. WHEN an edit would make a contour self-intersect, make a counter cross or leave its outer contour, or reverse a contour's direction, the system SHALL reduce the effective value for that letter to the largest value that does not, and SHALL report which letters were limited.
3. Every edited font SHALL still pass the spec 1 export checks (R3 and R4 of spec 1) and SHALL show no new FontForge validation problems compared with the starter font, at the minimum and maximum of every group's range, for all six starter fonts (a dev-time check, like spec 1 task 9).

## Properties for property-based testing

- P1 `thickness 0 leaves every glyph unchanged`
- P2 `a group edit leaves every point outside the group, its join anchors and their adjacent handles identical`
- P3 `a group edit keeps every contour closed and keeps its direction`
- P4 `group edits are not cumulative`: applying values A then B gives the same result as applying B to the original.
- P5 `classification is stable`: classifying a glyph, then translating it horizontally, gives the same classes.
- P6 `small positive thickness grows the ink area of a letter`, and small negative shrinks it, whenever the group is non-empty in that letter.
- P7 `straight non-group neighbours stay straight` after any edit.

## Open questions

1. **Overlapping groups:** an edge can be in two groups, for example a horizontal
   bottom edge is in "Horizontal strokes" and "Bottom edges". Options: add the
   values, or use the larger value. Proposal: add them, clamped to the range,
   because it is predictable ("both sliders make it bolder").
2. **Thickness range:** proposal: -40 to +80 font units per 1000 em. The risk
   check will measure the thinnest stroke in each starter font to see whether
   -40 is safe or whether it must be per-font.
3. **The group list:** are the seven groups in R3.1 the right first set? A
   "Middle" zone group is left out on purpose: middles of capitals are mostly
   crossbars, which "Horizontal strokes" already covers.
4. **Curves:** moving a curve along one normal works for its end points, but
   its control points need their own rule (offsetting a curve exactly is not
   possible with one cubic). The risk check will compare a simple rule
   against FontForge's own stroke and expand results on O, C, S and G.
