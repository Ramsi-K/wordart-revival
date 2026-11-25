# Thinning limit capped by a shrinking ball for non-capitals (spec 6, task 6)

Task 6 widens the P10 (holes stay inside) and P4 (thinning never inside out) tests from A-Z to all 76 characters in all six fonts. P10 passed unchanged. P4 failed in two Creepster spots (`b` with all groups at -150, `i` with Top at -65), because the three-ray thickness measure missed the near side of slanted counters. The fix adds a shrinking-ball cap (`ballThickness`) to the thinning limit for lowercase, digits and symbols only. Capitals keep the old measure, so A-Z output and the golden references stay as they were.

Watch for: `DEVLOG.md` older entries were reformatted, which is outside this task (confirmed, minor). The new cap has no timing measurement (possible).

**Verdict**: APPROVED

## High-level view

The fix is narrow. Only the thinning limit in `applyStroke` reads the new measure, and only for characters outside `CAPITALS`. Outline and Inline still use the three-ray measure for every character. The capitals exclusion follows the "golden examples need Ramsi's approval" steering rule, and the decision (option A) and the unification candidate are recorded in design section 8 and research.md.

The pilot's "hole pokes out" at +200 thickening (Abril `g`) was left alone, with reasons given: R2.3 allows closed counters and capitals do the same today. This matches the "expressive distortion is the point" rule. No golden file, public font or style-engine spec file changed.

<details>
<summary>Issues (2)</summary>

1. **DEVLOG churn on older entries** (confirmed) — the diff adds blank lines and indents `**Kiro features used.**`, `**What surprised us.**` and `**What is next.**` by two spaces in the task 4 and 5 entries and others. Revert the older entries and keep only the new task 6 entry (also unindent its bold labels).
2. **No timing check for the ball cap** (possible) — `ballThickness` compares every outline point with every edge point per glyph, cached per contour. Run `npm run test:perf` before task 7 relies on build budgets.

</details>

<details>
<summary>Details</summary>

## Capitals stay on the three-ray measure

`thinThicknessOf` returns `thicknessOf` for any character in `CAPITALS`, so capital thinning arithmetic is untouched. The only evidence that A-Z output is identical is the coder's SHA-1 snapshot over 215 font and style pairs, run from scratch scripts in `scratch/task6/`. That directory is ignored and uncommitted, and no committed test pins capitals. The 10 golden references pass, but they cover few styles. A regression in capitals would be caught only if it reaches a golden style. This is acceptable for this task because the code path is a plain early return, but the later unification should come with a committed capitals snapshot (possible).

## Where the new cap applies

`ballThickness` caps each point's thickness at the diameter of the largest circle that touches the outline there and fits inside the ink. It skips the two edges meeting at the point. It tests sampled outline points, not segment interiors, so a very long straight edge could in principle be missed (possible, not seen in the six fonts: P4 passes at 200 runs). The two shrunk counterexamples are kept as example tests with the pre-fix numbers in comments. P4 now loads all 76 characters. The R3.11 horizontal-edge test is filtered to capitals, which is the right scope for an expectation that was written for capitals.

## Scope of the other changes

`design.md` and `research.md` additions state the finding, the fix and the deferred option. They are accurate against the code. The coder reports the full suite (843 tests), build and golden test passing; these runs were not repeated here, as instructed.

## DEVLOG formatting

The new entry is fine in content and keeps failures visible. The older entries were rewrapped (blank lines, two-space indents). Indented bold labels after a bullet list render as list continuation in Markdown, which changes how old entries look. It is unrelated to the task.

</details>

<details>
<summary>File map</summary>

- `src/engine/style/stroke.ts`: `ballThickness`, `thinThicknessOf`, thinning limit uses it
- `src/engine/style/stroke.test.ts`: all 76 characters loaded, capitals filter on R3.11, two example tests
- `.kiro/specs/lowercase-digits/design.md`: section 8 note
- `.kiro/specs/lowercase-digits/research.md`: task 6 findings
- `DEVLOG.md`: new entry plus reformatting of older entries

</details>
