# Spec 1: Glyph model and export round trip

Status: requirements complete. Risk checks done (`research.md`). Design: `design.md`.

## Purpose

Prove the whole pipeline end to end before any editing feature exists: load a
starter font, hold its capital letters in a clean internal model, and export an
installable font that matches. Every later spec (edge groups, sliders, shape
choices, UI) builds on this model.

## Scope

In scope: capital letters A-Z, loading from bundled font files, the internal
glyph model, export to `.otf` (CFF), and validation of the exported file.

Out of scope: any editing control, the UI, lowercase, digits, WOFF2, color or
effects, true TrueType (`glyf`) export, kerning and OpenType layout features.

## Glossary

- **Starter font:** a bundled, open-licensed font file the user begins from.
- **Glyph model:** the app's own representation of one letter: contours, each a
  list of segments, plus advance width.
- **Segment:** a line or curve between two on-curve points.
- **Contour:** a closed loop of segments. A letter has outer contours and may
  have counters (holes).
- **Normalized:** outer contours run clockwise and counters counter-clockwise.

## Requirements

### R1. Load a starter font

**User story:** As a user, I want to pick a starter font and see its letters, so
that I can start from something I like.

Acceptance criteria:

1. WHEN a bundled starter font file is loaded, the system SHALL produce a glyph model for each capital letter A-Z.
2. WHEN the file is TrueType (quadratic) or CFF (cubic), the system SHALL load it successfully.
3. IF the file cannot be parsed, THEN the system SHALL report an error naming the file and SHALL NOT produce a partial font.
4. IF any of A-Z is missing from the file, THEN the system SHALL report which letters are missing.
5. The system SHALL keep the font's `unitsPerEm` unchanged (bundled fonts use 1000 and 1024).
6. The system SHALL find letters by Unicode code point through the font's character map, not by glyph name. Zilla Slab names its glyphs `uni0041` and so on.

### R2. Normalized glyph model

**User story:** As a developer, I want every glyph in one consistent form, so
that editing code does not need to care where the font came from.

Acceptance criteria:

1. WHEN a glyph is loaded, the system SHALL normalize winding so outer contours run clockwise and counters counter-clockwise. (As read by `opentype.js`, the 5 TrueType starter fonts are already clockwise and Source Sans 3, the CFF one, is counter-clockwise, so CFF sources are reversed on load.)
2. The glyph model SHALL be plain, serializable data with no references to the parsing library.
3. The glyph model SHALL record each contour as an ordered list of segments, each either a line or a cubic curve, so a later spec can address segments by index. Quadratic curves SHALL be converted to cubic on load (an exact conversion), so editing code handles one curve type.
4. WHEN a glyph is loaded and then converted back to an outline, the outline SHALL enclose the same area as the original within a tolerance of 1 font unit at every sampled point.
5. WHEN a glyph is loaded, the system SHALL drop zero-length segments (start and end at the same point, with all control points at that point too). See `research.md`, check 1.
6. WHEN a contour's last segment is a line back to its start point, the system SHALL drop it, since closing the contour implies it.

### R3. Export an installable font

**User story:** As a user, I want to download my font, so that I can install and use it.

Acceptance criteria:

1. WHEN the user exports, the system SHALL produce an `.otf` file (CFF outlines) containing A-Z.
2. The exported file SHALL use the CFF winding convention (outer contours counter-clockwise).
3. WHEN the user types a family name, the system SHALL use it. WHEN the name is empty, the system SHALL generate one: `<starter name> Remix` if the starter has no Reserved Font Name, otherwise `WordArt Revival Custom`.
4. IF a name (typed or generated) contains a Reserved Font Name of the starter font, compared case-insensitively, THEN the system SHALL reject it and tell the user which reserved name it contains. The exported name SHALL also never equal the starter font's family name.
5. The exported font SHALL contain a `.notdef` glyph and a space glyph (U+0020) with the starter font's space width, so that typed text with spaces renders.
6. The PostScript name SHALL contain only printable ASCII characters 33-126 except `[](){}<>/%`, and SHALL be at most 63 characters, derived from the family name.
7. The exported file SHALL embed copyright and license information that credits the starter font.
8. The exported font SHALL keep the starter font's `unitsPerEm`.

### R4. Round-trip fidelity

**User story:** As a user, I want an unedited export to look like the starter
font, so that I can trust the tool before I change anything.

Acceptance criteria:

1. WHEN an unedited starter font is exported and re-parsed, the result SHALL contain the same glyph count for A-Z as the glyph model it was exported from.
2. WHEN re-parsed, each exported glyph's advance width SHALL equal the glyph model's advance width.
3. WHEN re-parsed, each exported glyph SHALL enclose the same area as the glyph model within a tolerance of 1 font unit at sampled points.
4. The exported file SHALL pass FontForge `ff_validate` with no contour direction errors.
5. The exported file SHALL pass `tools/validate_font.py`.

### R5. Starter font library metadata

**User story:** As a user, I want to see who made the font I started from.

Acceptance criteria:

1. The system SHALL provide, for each bundled starter font: display name, designer, source URL, license name, and path to its license text.
2. The system SHALL refuse to list a starter font that has no license text file next to it.

## Properties for property-based testing

Names are final. Generators and tolerances go in the design.

- P1 `normalize is idempotent`: normalizing a normalized glyph changes nothing.
- P2 `normalize preserves area`: the enclosed area, ignoring sign convention, is unchanged by normalization.
- P3 `model to outline to model is stable`: converting a glyph to an outline and back yields the same segments within tolerance.
- P4 `export then parse keeps advance widths`: for any set of widths in range, exported then parsed widths are equal.
- P5 `export name never contains the reserved name`: for any starter name and suffix, the exported family name differs from the starter's.

- P6 `loaded glyphs have no zero-length segments`: for any loaded glyph, no segment starts and ends at the same point.
- P7 `export winding is CFF convention`: for any exported glyph, the outer contour is counter-clockwise when re-parsed.

## Resolved by risk checks (see `research.md`)

1. **Quadratic to CFF:** curves are converted to cubic, not flattened. But the
   parser emits zero-length segments that make FontForge report
   self-intersections, so load must drop them (R2.5, R2.6).
2. **CFF winding:** outer contours must be counter-clockwise (matches Adobe
   Source Sans 3, validates clean in FontForge). `opentype.js` does not convert
   winding, so the exporter reverses contours (R3.2).

3. **Starter font set (decided with Ramsi):** Poppins, Source Sans 3, Zilla Slab,
   Abril Fatface, Bungee, Creepster, in `public/fonts/<name>/` with `OFL.txt` and
   `CREDITS.md`. Reserved Font Names to avoid on export: Source, Abril,
   Abril Fatface, Creepster. Comparison and rejected candidates: `research.md`, check 3.

4. **Export name (decided with Ramsi):** user types a name, with a generated
   fallback that avoids Reserved Font Names (R3.3, R3.4).

## Open questions

None. Ready for design.
