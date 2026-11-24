# Tasks: effects pack

Each task leaves `npm test` and `npm run build` passing, the four golden
examples unchanged, and the playground working. Each effect task adds its
playground control. Requirements refer to `requirements.md`, properties and
methods to `design.md`.

- [x] 1. Effects format and Finish stage
  - Add the `effects` section to `Style`, `STYLE_RANGES`, `DEFAULT_STYLE`, `readStyle`, `isDefaultStyle` (outline/inline mutual exclusion in `readStyle`).
  - Add `effects-util.ts` (`rng`, `inkBounds`, shared `smoothstep`), an empty `applyFinish` stage in `pipeline.ts`, and empty hooks in Stroke and Warp for the new effects.
  - Add the "Winding after Outline and Inline" rule to `.kiro/steering/font-engine.md`.
  - Playground: an empty Effects section, and Copy settings includes `effects`.
  - Tests: golden `style.json` files load with every effect off; style round-trip with effects; `readStyle` turns off Inline when both are on; golden test unchanged.
  - _Requirements: rules 1, 2, 4_

- [x] 2. Melt
  - `melt.ts` as in the design (feet, seeded drips, displacement field). Playground: amount slider + Reroll.
  - Tests: P1, P4, P5; every letter of every font gets 1 to 3 drips at amount 200; drips stay connected (contour count unchanged); P2 subset with melt.
  - _Requirements: R1_

- [x] 3. Twist
  - `twist.ts`. Playground: angle slider.
  - Tests: P1, P5; baseline points unchanged; straight edges bend.
  - _Requirements: R2_

- [x] 4. Flip
  - `flip.ts` (reverse every contour, not `normalizeWinding`). Playground: None / Mirror / Upside down.
  - Tests: P1, P6; letters still sit on the baseline after Upside down; winding convention kept.
  - _Requirements: R5_

- [x] 5. Rough
  - `rough.ts` (periodic value noise along each contour). Playground: amount slider + Reroll.
  - Tests: P1, P5; no seam (first and last pieces of each contour move by matching amounts); points move at most the amount.
  - _Requirements: R3_

- [x] 6. Pixel
  - `pixel.ts`. Playground: grid slider (0 = off).
  - Tests: P1, P7; no zero-length pieces or zero-area contours; flipped contours dropped.
  - _Requirements: R4_

- [x] 7. Corner rounding
  - `corners.ts`. Playground: radius slider.
  - Tests: P1, P8; smooth points unchanged; arcs respect the 45% limit.
  - _Requirements: R8_

- [x] 8. Outline
  - Refactor `stroke.ts` to expose `offsetGlyph` with no behaviour change (stroke tests and golden test unchanged), then `outline.ts`. Playground: toggle + wall slider.
  - Tests: P1, P9; thin strokes stay solid (no slivers); outline follows thickened shape; exported font renders hollow letters (check one letter's filled area against expectation).
  - _Requirements: R6_

- [x] 9. Inline
  - `inline.ts`. Playground: toggle (exclusive with Outline) + width and inset sliders.
  - Tests: P1; the gap exists where strokes are thick and is absent where thinner than `2d + w`; exclusive with Outline.
  - _Requirements: R7_

- [x] 10. Surprise me
  - `surprise.ts` with the sub-range table and conflict rules. Playground: Surprise me button.
  - Tests: P10 (200 seeds valid, repeatable, readability check).
  - _Requirements: R9_

- [ ] 11. Dev-time validation and new golden examples (manual)
  - [x] FontForge `ff_validate` on one export per effect (`npm run export:effects`): 31 fonts, all clean (Day 3).
  - [ ] Ramsi tries every effect in the playground and saves new favourites as golden examples.
  - _Requirements: P3, spec 3 R9_
