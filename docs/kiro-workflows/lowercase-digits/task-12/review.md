# Spec 6 task 12: final check recorded in research.md and tasks.md

Task 12 is a verification task. The diff changes only `tasks.md` (task 12 ticked) and `research.md` (a "Final check" section). No source, test or golden file changed. The recorded results cover every item in the task, and they match the coder notes. DEVLOG has no entry for this task.

Watch for: no DEVLOG entry for task 12 (confirmed); the heaviest effect stacks exceed FontForge's 1500-point PostScript limit on 7 to 45 glyphs per font, recorded but not decided (confirmed, outside the spec's requirements).

**Verdict**: APPROVED

## High-level view

Each check in task 12 has a recorded result. Full suite: 60 files, 875 tests, passed, 496 s. `test:perf`: 4 tests passed. `npm run build` and `zip:itch`: ok, 26 files, 743 KiB. FontForge ran on one export per starter (all six named) with Melt, Rough, Corners and Outline stacked: 0 open contours and no wrong-direction flag. The Playwright Studio run covered mixed-case text, all three Alphabet tabs and both downloads, with the font renamed and 76 of 76 characters in the cmap. The golden references were untouched, which agrees with the steering.

Two open findings were flagged, not fixed: the point-count warnings and the literal-character glyph names on 13 punctuation glyphs. Neither is covered by a requirement in `requirements.md`, and recording them as open questions is the right scope for a verification task.

<details>
<summary>Issues (3)</summary>

1. **No DEVLOG entry for task 12** (confirmed) — the `devlog` rule requires an entry per piece of work, and the newest entry still says "The full suite has not run for this task". Add a Day 5 entry with the results and the Kiro features used.
2. **Point count over 1500 under heavy stacks** (confirmed, non-blocking) — 7 (Creepster) to 45 (Abril Fatface) glyphs exceed FontForge's PostScript limit with Melt+Rough+Corners+Outline. The exports still re-parse. Ask Ramsi whether to cap points, and raise it as its own task.
3. **Literal-character glyph names** (confirmed, non-blocking) — 13 punctuation glyphs are named by the character (`,` `@` `#`) and FontForge flags them. Consider `uniXXXX` names in a later export change.

</details>

<details>
<summary>Details</summary>

## Coverage of the task 12 checklist

The `npm run build` result is recorded together with `zip:itch`, which runs the build first (`package.json`: `npm run build && node tools/zip-itch.mjs`). That covers both. Self-intersection on 72 to 76 glyphs per font is correctly classed as expected, because Outline and Rough overlap ink on purpose (`font-engine` steering). The FontForge script was temporary and removed, so the run cannot be repeated from the repo (possible, low concern). The Playwright run used only Bungee, which draws lowercase in capital shapes, so the visual check of the `abc` tab was weak for that font. The coder noted this.

## Point-count and glyph-name findings

Neither finding violates "no open contours, no wrong-direction contours, no non-finite coordinates". A font over the PostScript point limit may be rejected by some installers. This was not tested on an installer, so the real-world impact is unknown (possible). Deciding this needs Ramsi.

</details>

<details>
<summary>File map</summary>

- `.kiro/specs/lowercase-digits/tasks.md`: task 12 ticked.
- `.kiro/specs/lowercase-digits/research.md`: "Final check (task 12, Day 5)" section added. It lacks a blank line before the heading (cosmetic).

Full diff: `git diff` in the repo root.

</details>
