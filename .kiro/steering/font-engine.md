# Font engine rules

## Coordinates and winding

- Coordinates are font units, Y axis up, baseline at y=0.
- **Internal convention:** after loading, normalize every glyph so outer contours
  run clockwise and counters (holes) run counter-clockwise. All engine code may
  rely on this. TrueType fonts already use it. CFF/PostScript fonts use the
  opposite direction, so normalize on load.
- **Export convention:** the exporter writes CFF, which uses the opposite
  direction (outer counter-clockwise). `opentype.js` does NOT convert winding, so
  the exporter must reverse every contour itself. Verified: see
  `.kiro/specs/glyph-model/research.md`. Check exports with FontForge `ff_validate`.
- **Load cleanup:** the `opentype.js` TrueType parser emits zero-length line
  segments. Drop them on load, or FontForge reports self-intersections.
- CFF stores integer coordinates, so TrueType half-unit points get rounded.
  Compare outlines with a 1 font unit tolerance; compare advance widths exactly.
- Keep each starter font's `unitsPerEm`; never rescale silently.

## What an edge group edits

A group is a set of **segments** (a segment runs between two on-curve points),
not whole contours. Selecting "bottom edges of A" selects segments, which are
part of a contour.

- Only points that belong to a group segment may move, plus the **join anchors**
  where a group segment meets a non-group neighbour.
- A join anchor moves with the group so the contour stays closed and connected.
  The neighbour's own handle at that anchor moves rigidly with the anchor.
  The neighbour's other points do not move.
- The exact join behavior (for example how a corner is rebuilt when thickening)
  is decided in the edge-group spec design, and must be written there as testable
  rules. Do not guess it in code.
- A change must not move any point outside: group points, join anchors, and
  the handles adjacent to join anchors.
- Counters of letters like A, B, D, O, P, Q, R stay inside their outer contour
  after any edit.

## Export checks

- Every export must re-parse with `opentype.js` and contain A-Z.
- Compare glyph count and advance widths against the **edited font that was meant
  to be exported**, not against the starter font. A proportion control may change
  widths on purpose.
- Exported family names must differ from the starter font's name (OFL reserved-name rule).
- Keep the license text and credit of each starter font next to its file in `public/fonts/`.

## Invariants worth property testing

- Italic angle 0 leaves outlines unchanged.
- Thickness 0 leaves outlines unchanged.
- A group edit leaves every point outside (group points + join anchors + their
  adjacent handles) identical.
- A group edit keeps every contour closed.
- Export then re-import gives the same glyph count and the same advance widths
  as the edited font that was exported.
