# Spec 6: Lowercase, digits and punctuation

Status: requirements approved by Ramsi (Day 5). Design: `design.md`. Tasks: `tasks.md` (after design).

## Purpose

Today the downloaded font has only A to Z. Once installed, it can only write capitals. This spec
adds lowercase letters, digits and common punctuation, so people can type real sentences in
their own font. Every effect, the Studio and the downloads have to work with the new
characters.

The pilot (`research.md`, Day 5) tested 76 characters on Poppins and Abril Fatface with 160
styles each. It found that most effects carry over unchanged. Four things do not: Top and Bottom
thickness, Shapes, Pixel and speed. Those get their own requirements below.

## Scope

In scope:

- the character set below, in the engine, the export, the tests and the Studio
- font zones (x-height, ascender, descender) for Top, Bottom and Shapes
- new Pixel maximums, picked by Ramsi
- a live preview that stays fast with more characters
- Alphabet panel tabs
- typing in mixed case

Out of scope:

- kerning (opentype.js cannot write it; the exported fonts have none today either)
- accented letters and other symbols (`% $ / + * = < >` and so on)
- new effects
- changing the look of the 10 approved golden examples on A to Z

## Glossary

- **Character set:** A to Z, a to z, 0 to 9, and `. , ; : ! ? ' " - ( ) & @ #`. That's 76 characters plus space.
- **Groups:** *capitals* (A–Z), *lowercase* (a–z), *digits* (0–9), *symbols* (the 14 punctuation marks).
- **Zones of a starter font,** measured from its outlines:
  - *cap height:* the top of H
  - *x-height:* the top of x
  - *ascender:* the highest top of b d h k l
  - *descender:* the lowest bottom of g j p q y
- **Body of a character:** baseline to x-height for lowercase, baseline to cap height for every
  other character. Ascenders and descenders are the parts above or below the body.

## Requirements

### R1. Character set in the engine and the export

1. WHEN a starter font loads, the system SHALL load every character of the character set plus
   space, in the order capitals, lowercase, digits, symbols, space.
2. IF a starter font lacks any character of the set, THEN loading SHALL fail with an error that
   names the missing characters, as it does for A to Z today. All 6 starters have the full set
   (pilot, step 0), and a test SHALL keep it that way.
3. Every exported font SHALL contain the whole character set, and SHALL re-parse with the same
   glyph count and advance widths as the edited font. The export checks in
   `.kiro/steering/font-engine.md` apply to every character, not just A to Z.
4. Bungee's lowercase SHALL stay as the font designs it: copies of its capitals. The system SHALL
   NOT invent lowercase shapes.

### R2. Every effect works on the new characters

1. Every effect and control of specs 3 and 4 SHALL apply to every character of the set, under
   the same rules as A to Z: the invariants in `.kiro/steering/font-engine.md` and the acceptance
   checks of spec 3 R6.
2. The property tests P2, P3 and P7 SHALL cover the whole character set for all six starter
   fonts.
3. The thinning property (strokes never turn inside out) SHALL hold for the new characters. The
   pilot found closed and flipped counters only under +200 thickening, which is allowed (closed
   holes are allowed).
4. WHEN a new hole shape is too big for a small lowercase counter, the system SHALL shrink it or
   keep the original hole, as spec 3 R2.7 does for capitals. A hole SHALL never poke outside its
   letter.

### R3. Top and Bottom thickness zones (rule B, Ramsi's choice)

1. Top and Bottom SHALL measure each character against its **body**: x-height for lowercase, cap
   height for capitals, digits and symbols.
2. Top SHALL be full at the top of the body and fade to nothing at 40% of the body height, as it
   does on capitals today. Bottom SHALL be full at the baseline and fade to nothing at 60% of the
   body height.
3. Ascenders SHALL get the full Top weight, and descenders the full Bottom weight.
4. On capitals the result SHALL be unchanged, so the 10 golden examples still match their A–Z
   references exactly.
5. The Alphabet panel's edge highlighting (spec 5 R7.3) SHALL use the same zones.

### R4. Shapes keep descenders and small symbols readable

1. Shapes (envelopes) SHALL bend each character within its own vertical extent (body plus
   ascender or descender), not against cap height only.
2. WHEN a shape is applied at any strength, every character SHALL keep at least 25% of its ink.
   Descenders SHALL NOT shrink to hairlines, and `. , ' "` SHALL NOT shrink away. The pilot
   measured under 15% for these marks today.
3. On capitals the result SHALL be unchanged (the golden examples must still match).

The exact way to bend descenders is a design choice. The design will show options as pictures
for Ramsi to pick.

### R5. Pixel maximums (Ramsi's choice: lowercase stays recognisable)

1. Each starter font SHALL get a new Pixel maximum, picked by Ramsi from a sheet that shows all
   76 characters at a ladder of grid sizes.
2. At its maximum, no character of the set SHALL go blank, as with A to Z today.
3. IF a new maximum is lower than the grid an approved preset or golden example uses, THEN that
   preset changes. The system SHALL NOT change it without Ramsi's approval. ARCADE AFTERLIFE uses
   grid 65 on Bungee.
4. Ramsi's maximums (Day 5): Source Sans 3 60, Poppins 80, Bungee 100, Abril Fatface 60,
   Creepster 80, Zilla Slab 60. Bungee stays above ARCADE AFTERLIFE's grid of 65, so no preset
   changes.
5. IF snapping to the requested grid would make any separate piece (contour) of a character
   disappear (the hyphen of Abril Fatface and Zilla Slab, the dot of i and j, the dots of
   `! ? : ;`), THEN that character alone SHALL use the largest whole grid at or below the requested
   grid that keeps every piece. A character that only breaks apart (a, e) SHALL NOT trigger this;
   the lower maximums handle that. The result SHALL be deterministic.

### R6. Speed

1. Moving a slider SHALL still meet spec 5 R15.1 (canvas updated within 100 ms for Poppins and
   250 ms for Creepster) for the same styles the speed tests use, with mixed-case canvas text.
2. The live preview SHALL build only the characters the screen shows: the canvas text and the
   open Alphabet tab. Other characters build when they are needed.
3. Download font SHALL build the whole character set. IF that takes longer than 1 second, THEN
   the app SHALL show that it is building and SHALL stay responsive.
4. The full test suite SHALL keep running within the memory limits in `.kiro/steering/tech.md`.

### R7. Studio

1. **Typing:** the text box SHALL keep the case the user types. The sticker image and the Fill
   tool's hit test SHALL use the same mixed-case text.
2. **Alphabet panel:** three tabs, `ABC`, `abc` and `123 & symbols`, each showing its characters
   in the current style. The panel SHALL keep its current compact size. Edge highlighting SHALL
   work on every tab.
3. **Help:** How to use and Install your font SHALL say which characters the font contains.
4. **Typing a character outside the set** (for example `%`): the canvas SHALL leave it out, as
   it does today for digits. The status bar SHALL say once which characters fonts can contain.

### R8. Golden examples

1. The 10 approved golden references SHALL keep matching on A to Z, unchanged.
2. References for the new characters SHALL be added only after Ramsi approves sheets of them
   (rule in `.kiro/steering/font-engine.md`).

## Decisions (Ramsi, Day 5)

1. **Character set:** A–Z, a–z, 0–9, `. , ; : ! ? ' " - ( ) & @ #`.
2. **Zones:** rule B (R3). It was picked from four rules shown as pictures in the pilot.
3. **Pixel:** lower each font's default maximum so lowercase stays recognisable (R5).
4. **Alphabet panel:** tabs `ABC`, `abc` and `123 & symbols` (R7.2).
5. **Default canvas text:** stays **MAKE SOME MISCHIEF**, unchanged.

## Open questions

None. Shapes and descenders (R4) was settled in the design: option C.
