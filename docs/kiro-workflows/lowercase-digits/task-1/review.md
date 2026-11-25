# Pilot checks on Bungee, Creepster, Source Sans 3 and Zilla Slab

Task 1 of spec 6 reruns the pilot checks on the four remaining starter fonts. It adds four `checks-<font>.md` files and 16 PNG sheets to `pilot/`, a new research.md section, and one sentence in tasks.md task 5. No code under `src/`, `tools/` or `public/` changed, and the goldens and capitals are untouched. The one new finding is that Pixel erases small punctuation on Zilla Slab, and the coder recorded it without touching the engine, as the orchestrator instructed.

Watch for: the Zilla Pixel finding is recorded and carried into task 5 (confirmed). The "no wrong-direction flag is new" claim for Source Sans 3 capital M is taken from the coder's FontForge run and was not re-run here (possible, low impact).

**Verdict**: APPROVED

## High-level view

The deliverable matches the task: same checks as the pilot on four more fonts, with results in research.md and sheets in `pilot/`. The numbers in research.md agree with the check files (timings 2.41 to 2.87 times, Pixel failures per font).

The one result that differs from the pilot is that Zilla Slab loses `-` at grid 80 and `: ! ' -` at grid 120, its current maximum. The coder corrected the pilot's earlier "nothing goes fully blank" line so it applies to the two pilot fonts only, and added a requirement to task 5 that Zilla's Pixel ladder shows these characters and that the chosen maximum keeps them visible. This is the right place to carry it, since task 5 is where Ramsi picks maximums.

<details>
<summary>Issues (2)</summary>

1. **Source Sans 3 `M` wrong-direction flag** (possible) — research.md calls it a single self-crossing capital that is not new. Task 2 or the later export checks should confirm it appears in the plain capitals baseline, not only under Surprise 9.
2. **Duplicated entries in `checks-sourcesans3.md`** (confirmed, cosmetic) — Pixel lines read like `BOPQBOPQ`, `egoego`, `0808`, `&@&@`. This looks like the same characters listed twice for pixel 80. Harmless, but the list is misleading if someone counts affected letters.

</details>

<details>
<summary>Details</summary>

## Zilla Slab Pixel erasure and its hand-off to task 5

Zilla's Pixel maximum is the default 120. At that grid the hyphen, colon, `!` and `'` fall under 2% of their ink (confirmed in `checks-zillaslab.md`, "letter vanished", punct: `pixel 80: -`, `pixel 120: :!'-`). Today's rule only checks capitals and the spec 3 test does not cover punctuation, so nothing currently catches this. The tasks.md edit makes task 5's stop condition specific: the ladder must show these four marks at each grid. Task 5 already has a "no character goes blank" test from R5.2, so the new sentence is a reminder, not a new requirement. No other font has a vanished character under Pixel. Creepster, Source Sans 3 and the pilot fonts show only holes poking out, which the research table already rates low.

The coder's explanation that these marks are probably smaller than a grid cell is hedged as unmeasured, which is appropriate.

## Scope and golden safety

`git status` shows changes only to two files under `.kiro/specs/lowercase-digits/` plus untracked pilot files. `src/`, `public/`, `tools/` and the style-engine specs and goldens have no changes, so capitals A-Z and the 10 golden references are unchanged. The coder ran the golden test (11/11) and the build; they were not re-run for this review.

</details>

<details>
<summary>File map</summary>

- `.kiro/specs/lowercase-digits/research.md`: new "The other four starter fonts" section, pilot Pixel row corrected
- `.kiro/specs/lowercase-digits/tasks.md`: task 5 note on Zilla's `- : ! '`
- `.kiro/specs/lowercase-digits/pilot/checks-*.md` (4): per-font failure lists and timings
- `.kiro/specs/lowercase-digits/pilot/{plain,effects,zones,shapes}-*.png` (16): visual sheets

Full diff: `git diff` plus the untracked files under `pilot/`.

</details>
