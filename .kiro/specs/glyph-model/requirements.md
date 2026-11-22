# Spec 1: Glyph model and export round trip

Status: requirements draft. Risk checks done (`research.md`). Design next.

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
5. The system SHALL keep the font's `unitsPerEm` unchanged.

### R2. Normalized glyph model

**User story:** As a developer, I want every glyph in one consistent form, so
that editing code does not need to care where the font came from.

Acceptance criteria:

1. WHEN a glyph is loaded, the system SHALL normalize winding so outer contours run clockwise and counters counter-clockwise.
2. The glyph model SHALL be plain, serializable data with no references to the parsing library.
3. The glyph model SHALL record each contour as an ordered list of segments, each with its type (line, quadratic or cubic) and points, so a later spec can address segments by index.
4. WHEN a glyph is loaded and then converted back to an outline, the outline SHALL enclose the same area as the original within a tolerance of 1 font unit at every sampled point.
5. WHEN a glyph is loaded, the system SHALL drop zero-length segments (start and end at the same point, with all control points at that point too). See `research.md`, check 1.
6. WHEN a contour's last segment is a line back to its start point, the system SHALL drop it, since closing the contour implies it.

### R3. Export an installable font

**User story:** As a user, I want to download my font, so that I can install and use it.

Acceptance criteria:

1. WHEN the user exports, the system SHALL produce an `.otf` file (CFF outlines) containing A-Z.
2. The exported file SHALL use the CFF winding convention (outer contours counter-clockwise).
3. The exported family name SHALL differ from the starter font's name, and SHALL be user-supplied or generated with a recognizable suffix.
4. IF the starter font declares a Reserved Font Name, THEN the exported name SHALL NOT contain it.
5. The exported file SHALL embed copyright and license information that credits the starter font.
6. The exported font SHALL keep the starter font's `unitsPerEm`.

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

## Open questions

1. **Starter font set:** which 4 to 6 fonts. Needed before R5 can be tested. Candidates are chosen by comparing letter construction.
2. **Name generation:** user types a name, or we generate one? Default proposal: user types, with a generated fallback.
