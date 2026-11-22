# Font engine rules

- Coordinates are font units, Y axis up, baseline at y=0.
- Outer contours run clockwise, counters (holes) counter-clockwise.
- Keep each starter font's `unitsPerEm`; never rescale silently.
- A control change must not move contours outside its group or selection.
- Counters of letters like A, B, D, O, P, Q, R stay inside their outer contour after any edit.
- Every export must re-parse with `opentype.js` and contain A-Z.
- Exported family names must differ from the starter font's name (OFL reserved-name rule).
- Keep the license text and credit of each starter font next to its file in `public/fonts/`.

## Invariants worth property testing
- Italic angle 0 leaves outlines unchanged.
- Thickness 0 leaves outlines unchanged.
- A group edit leaves non-group contours identical.
- Export then re-import gives the same glyph count and advance widths.
