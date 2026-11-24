# Task 7: Golden example test, coder notes

Status: **waiting for Ramsi's approval (R9.4).** 3 of 4 goldens fail. After one
engine fix (below), every remaining difference comes from the task-4 R3.9
thinning-limit method. No reference was touched.

## Changes

- `src/engine/style/golden.test.ts` (new), as in the design:
  - For each folder in `golden/`: `readStyle(style)`, starter from `style.starter`,
    `loadFont` the starter, `applyStyle`, `exportFont`, `loadFont` the export.
    `reference.otf` goes through the same `loadFont`.
  - Per letter: exact advance width, same contour count, and the symmetric
    Hausdorff distance between paired contours (flattened at 16 steps,
    point-to-polyline) of at most 2 font units.
  - Every differing letter is reported with its distance. On failure the test
    writes `scratch/golden-diff/<name>-reference-vs-new.svg` (reference row in
    grey above the new row in red, A-Z) and `<name>-new.otf`. A failure in B only
    is reported as the expected R2.6 hole fix. Any other failure says which
    letters differ, that it needs Ramsi's approval if it is a known fix
    (R2.6, R3.9), and that otherwise it is an engine bug.
  - A sanity test checks that at least 4 golden folders exist.
- `src/engine/style/pipeline.ts`: **engine fix.** The Stroke stage now gets
  `cap = capHeight(based)` (the Base output) instead of the starter's cap.
  The prototype's `applyGroups` measures cap height on its own input, so with
  an Arch envelope (Cathedral) H gets taller (720 to about 1139 in Bungee), and
  the Bottom/Top tapers reach higher. The engine used the starter's cap, as
  design.md "Stage design" says, so the Bottom taper in Cathedral was off by up to 72 units
  even with no thinning limit. Base, Warp and Placement still use the starter's cap,
  as the prototype does (Playground passes the starter's cap to `applyBase` and `applyShape`).

## Diagnosis (stage by stage, prototype vs engine on the same input)

Measured with a temporary debug test (deleted afterwards):

| Golden | Base | Stroke, limit 20% | Stroke, no limit, starter cap | Stroke, no limit, Base cap | Warp+Placement |
|---|---|---|---|---|---|
| Cathedral | 0.00 | 269 | 71.7 | **0.00** | 0.00 |
| Future Racer Arcade | 0.00 | 46.3 | 0.00 | 0.00 | 0.00 |
| The Hollow | 0.00 | 151.6 | 0.00 | 0.00 | 0.00 |
| Cosmic Candy | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

So, after the cap fix, the engine equals the prototype exactly, except for the
R3.9 thinning-limit method from task 4 (shortest of 3 rays, smoothing, far side
sharing, capped final moves and handles). Ramsi chose that method in task 4.
Cosmic Candy has no negative groups and passes. The R2.6 hole fix changes nothing
in these four goldens: the Base output is identical.

Remaining golden failures (max outline distance per letter, units):
- Cathedral: all 26 letters, 12 to 188 (A 187, P 188, R 177, B 174, M 155).
- Future Racer Arcade: A B D K M N O Q R V W X Z, 6 to 34.
- The Hollow: all 26 letters, 39 to 102, and advance widths 1 unit smaller in B K N O P Q.

What she will see (from the PNGs): Future Racer Arcade looks almost the same.
Cathedral is heavier: the thin vertical stems are less thin, and the heart holes
lose their long sliver spikes. The Hollow is clearly heavier and blobbier: the thin,
wispy strokes are kept thicker.

## Images for Ramsi

`scratch/golden-diff/`:
- `<name>-side-by-side.png`: reference.png on top, new engine below (same renderer as `tools/render-golden.py`).
- `<name>-reference.png`, `<name>-new.png`, `<name>-new.otf`.
- `<name>-reference-vs-new.svg`: outlines written by the test.
- `render.py`: the one-off renderer for the PNGs (scratch only, never run against the golden folder).

## Commands run

- `timeout 600 npm test`: 249 passed, 3 failed (252 tests, 17 files). The 3 failures are
  the golden tests for cathedral, future-racer-arcade and the-hollow (pending approval).
  Everything else passes, including P1, P2, P3 and P7 in `pipeline.test.ts` after the cap change.
- `timeout 600 npm run build`: pass.
- `python scratch/golden-diff/render.py`: rendered 3 comparisons.
- The playground is unchanged (it still imports `src/playground/`).

## Spec questions and choices

1. The orchestrator prompt names only R2.6 as the approval case. tasks.md also names
   the R3.9 thinning-limit fix (task 4). The R3.9 difference cannot be "fixed in the engine"
   without undoing the method Ramsi chose in task 4, so I treat it as an approval case and
   asked her. Nothing was changed in the references or tolerance.
2. design.md says `cap = capHeight(starter)`, measured once. The prototype (what Ramsi approved)
   measures it after Base for the Stroke stage. I followed the prototype, because the design
   also says "port first, refactor never; the goldens encode quirks Ramsi likes", and the
   instruction says non-approval differences are engine bugs. design.md line 112 should get a
   note about this (not edited yet; left to the review/finish step or Ramsi).
3. Images: the test writes SVG (no image library in `npm test`); PNGs come from Pillow in scratch.

## Options I put to Ramsi

- A. Approve the new look for the 3 goldens. Then the references get regenerated from the
  new engine (`tools/make-golden.ts` pointed at `applyStyle`), the PNGs re-rendered, and the DevLog notes her approval.
- B. Keep today's look. That means bringing back the prototype's thinning behavior for these
  styles, which brings back the vanishing strokes P4 caught in task 4.
- C. Approve some and not others.

## After Ramsi's decision (option A, all three)

- Ramsi approved the new look for Cathedral, The Hollow and Future Racer Arcade.
  My regeneration command was blocked by Kiro's safety check. The parent session
  then ran `GOLDEN_ONLY=cathedral,the-hollow,future-racer-arcade npm run golden` and
  `tools/render-golden.py` (FontForge venv Python) on her behalf. 6 files changed
  (reference.otf/png of those three). Cosmic Candy is unchanged.
- `tools/make-golden.ts` now builds with `applyStyle` and supports `GOLDEN_ONLY`.
  `tools/render-golden.py` is unchanged.
- `golden/README.md`: provenance and the 2026-11-23 approval are recorded.
- `DEVLOG.md`: new task 7 entry, with the before distances (Cathedral 12-188,
  The Hollow 39-102, Future Racer Arcade 6-34) and the after result (all 4 pass,
  0 differing letters), plus the approval.
- `design.md`: the "Stage design" exception note (Stroke cap measured after Base).
- `timeout 600 npm test`: 17 files, **252/252 pass** (golden 5/5).
- `timeout 600 npm run build`: pass.
- Not committed (the finish step commits).
