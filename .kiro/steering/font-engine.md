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
- Any effect that mirrors or reverses a contour must re-normalize winding.

## Styles and editing (spec 3, `.kiro/specs/style-engine/`)

- A style is plain data. Applying it always starts from the starter font,
  never from a previous result. The default style changes nothing.
- Pipeline order is fixed: Base, Stroke, Warp, Placement. New effects go into
  a stage; they do not reorder stages.
- **Expressive distortion is the point.** Overlapping ink, closed holes and
  merged strokes are allowed. Do not "fix" them. Fonts fill with the nonzero rule.
- What is not allowed: strokes that vanish or turn inside out, holes that
  escape their letter or overlap each other, open contours, wrong-direction
  contours in the export, clipped letters, crashes, non-finite coordinates.
- Thickness groups follow the **original letter**: each edge carries the
  construction tag it had in the starter font, and pieces of a cut edge keep
  their parent's tag.
- Every point moves by its own amount (tapers, not steps).
- Golden examples in `.kiro/specs/style-engine/golden/` are Ramsi's approved
  looks. Never update a reference without her approval.

## Winding after Outline and Inline (spec 4, `.kiro/specs/effects-pack/`)

- Outline and Inline add reversed offset contours on purpose, so after the Stroke
  stage the nesting-depth rule no longer holds. The rule that still holds: **the
  ink is on the right of every contour** (Y up).
- After the Stroke stage nothing may call `normalizeWinding` and nothing may
  classify holes by nesting depth. Use the contour's own signed area (positive =
  a hole or an inner band edge). Flip reverses every contour instead.

## Export checks

- Every export must re-parse with `opentype.js` and contain the character set (`CHARSET` in `src/engine/charset.ts`, 76 characters).
- Compare glyph count and advance widths against the **edited font that was meant
  to be exported**, not against the starter font.
- Exported family names must differ from the starter font's name (OFL reserved-name rule),
  including in the PostScript name.
- Keep the license text and credit of each starter font next to its file in `public/fonts/`.

## Invariants worth property testing

- The default style leaves outlines unchanged.
- The same style applied twice gives identical results.
- Any in-range style exports a font with the character set and finite coordinates.
- Thinning never turns a stroke inside out.
- Export then re-import gives the same glyph count and the same advance widths
  as the edited font that was exported.
