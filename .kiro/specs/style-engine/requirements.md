# Spec 3: Style engine

Status: **complete** (all 9 tasks done, 2026-11-23). Requirements revised after review; open questions resolved in the design and DevLog.

## Purpose

Turn the playground prototype into the real engine, in working steps. A
**style** is a set of control values. The engine applies a style to a starter
font and returns an edited font model that spec 1 exports as an `.otf`.

This spec is written _after_ a prototype, on purpose. Ramsi approved the
behavior by using it in `src/playground/` (see DEVLOG, Day 2 "Off-spec detour"
and "Base shapes"). The prototype is the reference for how things should look.
Because "as in the prototype" is too loose on its own, Ramsi's favourite
styles are saved as **golden examples** (R9) that the new engine must reproduce.

This spec only rebuilds what exists. New effects are in spec 4.

**Supersedes spec 2** (`.kiro/specs/edge-groups/`). Spec 2's research stays
valid. Its requirements are replaced by R3 below.

## Scope

In scope: the style data format, the pipeline, base shapes, thickness by group,
warp and placement effects, validity checks, style files, golden examples.

Out of scope, with where it goes:

- **Spec 4, Effects pack:** Melt, Twist, Rough, Pixel, Flip, Outline, Inline,
  Corner rounding. Each one is its own requirement and task.
- **Spec 5, Studio UI:** the real interface, preset gallery, share links and
  deployment. Not designed yet: Ramsi and Kiro design the UI together first.
- **Spec 6, Lowercase and digits.**
- **Ideas, not planned:** colour, gradients and 3D (these need colour-font
  export and would only suit a "headings" banner mode, which is a picture,
  not a font), and whole-word effects that depend on a letter's position.

## Glossary

- **Style:** plain data holding every control value. Applying the default style changes nothing.
- **Stage:** one step of the pipeline. Each stage reads the output of the stage before.
- **Ink:** the filled area of a letter. After spec 1 normalization, the ink is on the right of the walking direction of every contour.
- **Stroke thickness at a point:** the distance from a point on an outline, straight into the ink, to the next outline.
- **Construction tag:** the group classification an edge had in the starter font (direction, outer or inner). It travels with the edge through later stages.
- **Golden example:** a saved style plus starter font that Ramsi approved, with its reference image and exported font.
- **Cap height:** the top of the capital H in the starter font.

## Requirements

### R1. Style and pipeline

**User story:** As a user, I want every control to combine predictably with every other one.

1. The system SHALL represent a style as plain, JSON-serializable data with a `version` field.
2. The system SHALL apply a style in these stages, in this order. Spec 4 adds effects into these stages without changing their order.
   1. **Base:** hole shape, then envelope (R2).
   2. **Stroke:** thickness by group (R3).
   3. **Warp:** stretch width and height, slant, wave, curve (R4).
   4. **Placement:** bounce, gap between letters (R4).
3. WHEN a stage's values are all at their defaults, the system SHALL return that stage's input unchanged.
4. Applying a style SHALL always start from the starter font, never from a previous result, so the output depends only on the style and the font.
5. WHEN the same style is applied to the same font twice, the system SHALL produce identical output.
6. The system SHALL apply a style to all 26 letters in under 100 ms for Poppins and under 250 ms for Creepster (the most detailed font) on Ramsi's laptop, measured in the browser, so sliders feel live.

### R2. Base shapes

**User story:** As a user, I want to give every letter a base shape, then build the rest of my style on top.

1. **Envelope:** the system SHALL offer None, Circle, Triangle, Upside-down triangle, Diamond, Hourglass, Arch, Shield and Heart, each fitting every letter into that outline.
2. The envelope SHALL have a strength from 0 to 100%, where 0 is the original letter. The baseline SHALL stay where it is.
3. Straight edges SHALL bend with the envelope (they are cut into short pieces before warping).
4. **Hole shape:** the system SHALL offer Original, Circle, Square, Diamond, Triangle, Star and Heart for the holes of A, B, D, O, P, Q and R, with a size from 30 to 150% of the original hole.
5. A new hole SHALL be centered where the original hole was and SHALL stay inside its letter with a margin of 10% of its own size.
6. New holes in the same letter SHALL NOT overlap or touch each other. (Found in review: B's two holes overlapped at 150% in Poppins and Source Sans 3 with circles, and in Zilla Slab with diamonds.)
7. WHEN a new hole does not fit, the system SHALL shrink it, and WHEN it still does not fit at 30% of its requested size, the system SHALL keep the original hole.
8. New holes SHALL follow the model's winding convention (counter-clockwise).

### R3. Thickness by group (replaces spec 2)

**User story:** As a user, I want to thicken or thin matching parts of every letter at once, with smooth transitions.

1. The system SHALL offer seven groups: Horizontal strokes, Vertical stems, Diagonals, Curves, Bottom, Top, Inner shapes (holes).
2. **Groups follow the original letter (decided with Ramsi).** Direction groups (Horizontal, Vertical, Diagonal, Curves) and Inner SHALL use each edge's construction tag from the starter font, not its shape after the Base stage. When the Base stage cuts an edge into pieces, every piece SHALL keep its parent's tag. Edges of new hole shapes SHALL be tagged Inner, and get a direction from their own shape. (Found in review: without this, a circle envelope at only 20% moved Poppins from 96 horizontal and 62 vertical edges to 0 and 0, so those sliders stopped working.)
3. Bottom and Top SHALL use each point's height after the Base stage.
4. Each group SHALL have a value from -150 to +200 per 1000 em. Positive values thicken, negative values thin.
5. Every point SHALL move by its own amount, computed from the groups that cover it.
6. **Tapers:** Bottom SHALL apply fully at the baseline and fade smoothly to nothing at 60% of cap height. Top SHALL apply fully at cap height and fade to nothing at 40% of cap height.
7. **Overlapping groups:** a point's amount SHALL be the sum of its signed group values, clamped once to -150..+200 (decided with Ramsi).
8. At a smooth point, the point SHALL move along the shared normal by the average of the two sides' amounts. At a corner, the two moved edges SHALL meet where they cross, limited to 3 times the larger amount. A corner where only one side moves SHALL slide along the fixed side by at most 90% of that side's length.
9. **Thinning never destroys a stroke:** for any negative values, no stroke SHALL vanish or turn inside out. The method (a per-point limit based on the stroke thickness at that point) and its value are in the design. The value is chosen by Ramsi by looking at it (Open question 1).
10. Overlapping ink is allowed (holes closing, strokes merging). It is the user's choice.
11. For each starter font, the system SHALL report how many edges each group affects, so the UI can mark near-empty groups (Creepster has 2 horizontal edges).

### R4. Warp and placement effects

**User story:** As a user, I want WordArt-style distortions on every letter.

1. The system SHALL offer, with these ranges and defaults:

   | Control             | Range              | Default | Effect                                                    |
   | ------------------- | ------------------ | ------- | --------------------------------------------------------- |
   | Stretch width       | 50 to 200%         | 100     | Scale letters and their widths horizontally               |
   | Stretch height      | 60 to 140%         | 100     | Scale letters vertically from the baseline                |
   | Gap between letters | -150 to +400       | 0       | Added to every letter's width, letter centered            |
   | Angled              | -25 to +35 degrees | 0       | Slant                                                     |
   | Wavy                | 0 to 120           | 0       | Strokes wobble in both directions                         |
   | Waves per letter    | 0.5 to 4           | 1.5     | Wave frequency relative to cap height                     |
   | Curved              | -250 to +250       | 0       | Arch the top of each letter up, or sag it                 |
   | Bounce              | 0 to 200           | 0       | Each letter moves up or down by a fixed amount per letter |

2. Wave and Curve SHALL bend straight edges.
3. Advance widths SHALL be whole numbers, never negative.

### R5. No clipped letters

**User story:** As a user, I want tall or bouncing letters to show in full in every app.

1. WHEN any stage (including spec 4's effects) moves ink above the font's ascender or below its descender, the exported font's vertical metrics SHALL grow to contain the highest and lowest point of every letter.

### R6. Acceptance checks for exported fonts

**User story:** As a user, I want my slider choices to give me a font that works.

Overlaps and self-intersections are allowed (R3.10). The nonzero fill rule
decides which areas are filled, but it does not guarantee a crossing looks the
way the user intended, and no test can prove that every combination looks
right. So this spec promises these specific checks instead:

1. **No crash, valid file:** FOR ALL styles with every value in range, on all six starter fonts, applying the style SHALL NOT throw, SHALL give only finite coordinates and whole-number widths, and the export SHALL re-parse with A-Z. (Property test.)
2. **No open or wrong-direction contours:** exported fonts SHALL show neither in FontForge validation. (Dev-time check on the golden examples.)
3. **No clipping:** every letter's outline SHALL sit inside the exported ascender and descender (R5). (Property test.)
4. **Looks as approved:** every golden example SHALL match its reference (R9). (Automated test.)
5. **Renders in real apps:** every golden example SHALL look like its reference image in Chrome, Firefox, and as an installed font on Windows. (Dev-time check, recorded in the DevLog.)

### R7. Style files

**User story:** As a user, I want to save, share and reload a style. (Needed for spec 5's presets and share links.)

1. The system SHALL convert a style to JSON and back without loss.
2. WHEN reading a style, the system SHALL fill missing values with defaults, clamp out-of-range values into range, ignore unknown fields, and reject anything that is not an object, with a clear message.
3. A style SHALL NOT contain the starter font. The starter font is chosen separately.

### R8. Thinning-limit tuning (prototype support)

**User story:** As Ramsi, I want to choose the thinning limit by looking at it.

1. The playground SHALL get a temporary thinning-limit slider, so the value in R3.9 is picked visually before the design is locked.

### R9. Golden examples

**User story:** As Ramsi, I want the styles I love to survive the rebuild.

1. The playground SHALL have a "Copy settings" button that copies the current starter font and style as JSON.
2. Each golden example SHALL be stored in `.kiro/specs/style-engine/golden/<name>/` as `style.json` (with the starter font id), `reference.png` rendered from the prototype, and `reference.otf` exported by the prototype.
3. An automated test SHALL apply each golden example with the new engine and compare it with the reference outline. A difference SHALL fail the test.
4. A reference SHALL only be replaced with Ramsi's approval, noted in the DevLog. Known prototype bugs fixed by this spec (R2.6, R3.2) are expected differences, and their references get re-approved once.

## Properties for property-based testing

- P1 `the default style leaves every glyph unchanged` (R1.3)
- P2 `applying a style twice gives identical results` (R1.4, R1.5)
- P3 `any style in range gives a valid file with A-Z` (R6.1), all six fonts
- P4 `thinning never turns a stroke inside out or makes it vanish`, for any negative group values (R3.9)
- P5 `new holes stay inside their letter and never overlap each other`, every hole shape and size (R2.5, R2.6)
- P6 `every piece of a cut edge keeps its parent's group`, for any envelope and strength (R3.2)
- P7 `every letter fits inside the exported vertical metrics`, any style (R5, R6.3)
- P8 `style JSON round-trips`, and `reading any JSON value never throws` except the documented rejection (R7)

## Open questions

1. **Thinning limit:** chosen by Ramsi with the slider from R8. Measured
   first, with every group at -150 (maximum thinning), counting contours that
   turned inside out across A-Z:

   | Font          | No limit | 50% | 40% | 30% | 20% |
   | ------------- | -------- | --- | --- | --- | --- |
   | Poppins       | 22       | 19  | 14  | 7   | 0   |
   | Bungee        | 20       | 20  | 11  | 2   | 0   |
   | Abril Fatface | 22       | 9   | 2   | 0   | 0   |
   | Creepster     | 22       | 17  | 11  | 0   | 0   |
   | Source Sans 3 | 22       | 18  | 14  | 6   | 0   |
   | Zilla Slab    | 23       | 19  | 15  | 5   | 0   |

   The 40% guess was wrong: it still broke 2 to 15 contours per font. 20% is
   the playground default because it is the only measured value with zero
   inside-out contours in every font. This counts whole-contour flips only, so
   it is evidence, not proof (P4 must test the stroke itself).

2. **Vertical metrics (R5):** growing the ascender for tall styles also adds
   space between lines in apps. Proposal: accept it, since clipped letters are worse.
