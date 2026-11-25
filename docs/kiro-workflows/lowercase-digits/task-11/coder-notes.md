# Task 11 coder notes

## Iteration 1: sheets

- Added `npm run golden-sheets` (`tools/golden-sheets.ts`, `tools/render-golden-sheets.py`, entries in `tools/vitest.export.config.ts` and `package.json`). For each of the 10 golden examples it builds the style on the full 76-character set into `scratch/golden-sheets/` (never over a reference) and renders a sheet: a-z, digits, symbols and two mixed-case lines. Copies are in `.kiro/specs/lowercase-digits/golden-sheets/`.
- Stopped for Ramsi.

## Ramsi's approval (Day 5)

- She approved all 10 sheets, including Future Racer Arcade as it is (gap 0).
- MARSH MELT: she asked about the lowercase m. Cause: `findFeet` in `melt.ts` clustered low points closer than 0.08 cap (56 units). Abril Fatface's lowercase serifs are closer than that, so m became one foot 873 units wide and its drip (half-width 251) pulled the middle stem down as a block. The cap-height fall zone was not the cause: the x-height body rule barely changed it.
- On Day 5 she approved (1) the lowercase-only fix, one foot per continuous low run, shown in the bottom block of `golden-sheets/marsh-melt-m-fix.png`, and (2) explicitly rebuilding all 10 references with the full set.
- Spaced sheets and a gap ladder were requested and then cancelled. The extra sheets were deleted.

## Changes

- `src/engine/style/melt.ts`: `feetByRuns` gives lowercase one foot per low run of each outer contour. If a letter has none (for example, lifted above the baseline), it falls back to the clustering. Capitals, digits and symbols are unchanged. The comment records the reason and the approval.
- `src/engine/style/melt.test.ts`: new test: MARSH MELT's (Abril Fatface) lowercase m gets 3 separate feet, each narrower than half the advance width.
- `design.md` §8: Melt feet note.
- `tools/make-golden.ts`: builds with `CHARSET`, with a 300 s test timeout (the default 5 s timed out with 76 characters).
- `src/engine/style/golden.test.ts`: loads the starter, the new build and the reference with `CHARSET`, so it compares all 76.
- `tools/render-golden.py`: `reference.png` shows A-Z, a-z, digits, symbols and the title.
- All 10 `reference.otf` and `reference.png` were rebuilt. The golden README has a Day 5 approval note. Task 11 is ticked in `tasks.md`.

## Checks run

- Before writing: A-Z and space of the full-set builds (with the Melt fix) against the current references (fontTools RecordingPen and hmtx, `scratch/check_az.py`): identical in all 10. Only ascent/descent grew (Cathedral, Cosmic Candy, MARSH MELT, Mirror Realm, Phantom Wire).
- After `npm run golden`: the same check of the new references against the HEAD references: identical in all 10.
- `npx vitest run src/engine/style/melt.test.ts src/engine/style/zones.test.ts` (melt tests and P8): 2 files, 52 tests passed.
- `npx vitest run src/engine/style/golden.test.ts`: 11 passed (all 76 characters).
- `npm run build`: passed.
- There is no separate "capital snapshot" test in the repo. The golden A-Z check, the byte compare and P8 cover it.
- The full suite was not run (light rule for this task).
