# Product: WordArt Revival

A browser-based font editor for people who are not type designers. Users pick a
starter font, adjust a few controls, and **download a real, installable font**.
The inspiration is Microsoft WordArt: playful, button-driven, no learning curve.

## Hackathon context

Kiroween 2026, category **Resurrection**. The submission is judged on potential
impact, Kiro usage, design, innovation and presentation. Deadline: Dec 4, 2026.

## What "AI assisted" means here

Kiro assists the _development_ of this app. The app itself has no LLM feature.
Do not add one.

## Scope

1. MVP: capital letters A-Z, several open-licensed starter fonts, three kinds of
   controls (below), live preview, font download as OpenType (`.otf`, CFF outlines), plus WOFF2 if feasible.
2. Stretch, in order: WordArt-style effects, lowercase, digits.

Status (Day 5): all done. The MVP, the effects pack (spec 4), the Studio with WordArt stickers (spec 5) and lowercase, digits and punctuation (spec 6) are built. The font holds 76 characters.

## Three kinds of controls

Fonts differ by construction, not just stroke weight, so thickness alone is not enough.

- **Sliders:** continuous values, e.g. italic angle, overall weight, proportion.
- **Edge groups:** named groups of contours or segments, e.g. "bottom edges of A".
  A change applies to the matching group across all letters.
- **Shape choices:** discrete alternates, e.g. flat vs rounded terminals.

The end product is a new font style. A "style" is a saved set of control values
applied to a starter font and exported as a font file.

## Rules

- Only fonts under the SIL Open Font License (or similarly permissive) are bundled.
- Exported fonts must be renamed (OFL reserved-name rule) and keep license credit.
- Document every Kiro feature used in `DEVLOG.md` as it is used.
