# Golden references rebuilt for the full 76-character set (spec 6, task 11)

All 10 golden references (`reference.otf` and `reference.png`) are rebuilt with `CHARSET`, and `golden.test.ts` now loads the starter, the new build and the reference with `CHARSET`. The task adds `npm run golden-sheets` and, for MARSH MELT, a lowercase-only fix to Melt's foot detection that Ramsi approved after seeing the `m` problem on the sheets. Per `coder-notes.md`, the sheets were approved before any reference was rebuilt.

Watch for: (1) design.md §7 still describes the old plan (references stay A-Z, read with `CAPITALS`), which is stale (confirmed). (2) design.md has about 40 lines of table reformatting unrelated to the task (confirmed). (3) I did not independently re-check that A-Z is unchanged against HEAD: fontTools is not installed in the default Python here, so that rests on the coder's recorded checks (possible gap in verification, not a defect found).

**Verdict**: APPROVED

## High-level view

The approval order matches R8.2 and the steering. The coder produced sheets into `scratch/` first, stopped, and recorded Ramsi's approval of all 10 sheets, including Future Racer Arcade at gap 0. Her follow-up approvals for the Melt fix and for rebuilding all 10 references are recorded separately. The golden README carries a dated approval note.

The one behavioral engine change is in `melt.ts`. For lowercase, a foot is now one continuous low run of an outer contour instead of an x-cluster, which stops Abril Fatface's close serifs merging the whole `m` into one 873-unit foot. Capitals, digits and symbols still use the old clustering, so R8.1 (A-Z unchanged) is protected by construction. Lowercase letters that have no low run fall back to clustering.

The golden test compares every character present in the reference, loaded with `CHARSET`. That covers all 76 once the references contain them. The comparison code is unchanged (outline Hausdorff tolerance, exact advance widths, contour count, missing glyph reported).

<details>
<summary>Issues (3)</summary>

1. **Stale design §7** (confirmed) — update to say references now hold all 76 characters, the test reads them with `CHARSET`, and the sheets/rebuild step is done.
2. **Unrelated design.md reformatting** (confirmed) — table and type-block whitespace changes in design.md are formatter noise. Revert them and keep only the new "Melt feet on lowercase" note.
3. **No explicit 76-count assertion in the golden test** (likely) — `compare` iterates the reference's glyphs, so a reference that silently lacked characters would pass. Add an `expect(reference.glyphs.length)` check against `CHARSET.length` (plus space, if counted). Non-blocking.

</details>

<details>
<summary>Details</summary>

### Approval order and Melt fix scope

`coder-notes.md` records sheets built first and never over a reference, then the stop, then Ramsi's approval, then the Melt fix and rebuild approvals. The cause given for the `m` problem (`findFeet` clustering below 0.08 cap = 56 units against Abril Fatface's serif spacing) matches the diff. `feetByRuns` is gated on `a`-`z` in `findFeet`, so the change cannot reach A-Z. The new test pins the case: three feet for MARSH MELT's `m`, each under half the advance.

The fix does change Melt output for lowercase in every font, not only in the golden examples. That is within what Ramsi approved ("lowercase-only fix") and matches design §8, but anyone exporting Melt with lowercase now gets the new feet. No test checks other lowercase letters or other fonts for regressions in foot count, so the other nine references are the only coverage.

### A-Z unchanged (R8.1)

The coder compared A-Z and space glyph outlines and advance widths of the new references against HEAD with fontTools (all 10 identical), and ran the golden test (11 passed). Only ascent/descent grew in five fonts, which is expected because new ink is taller or deeper. The golden test alone would not catch a change to A-Z, since it compares against the new references, so the HEAD comparison is the real evidence and was not re-run in this review.

### Design §7 and design.md churn

§7 says the test reads references with `CAPITALS`, that the 10 references stay A-Z, and that the sheets step is future work. All three are now false. The diff also rewrites the Zones code block and four tables in design.md with wider padding, which hides the real change.

### Tooling

`make-golden.ts` now has a 300 s timeout, which the 76-character build needs. `render-golden.py` adds a-z, digits and symbols lines. `golden-sheets.ts` and `render-golden-sheets.py` are new and are registered in the vitest export config, which keeps them out of `npm test`. The committed `golden-sheets/` images (including `marsh-melt-m-fix.png`) are the evidence for the approval, and the README points to them.

</details>

<details>
<summary>File map</summary>

- `src/engine/style/melt.ts`: lowercase feet by low run
- `src/engine/style/melt.test.ts`: `m` has 3 feet test
- `src/engine/style/golden.test.ts`: loads with `CHARSET`
- `tools/make-golden.ts`: builds with `CHARSET`, 300 s timeout
- `tools/golden-sheets.ts`, `tools/render-golden-sheets.py`: new sheet generator
- `tools/render-golden.py`: reference.png shows all character groups
- `tools/vitest.export.config.ts`, `package.json`: register `golden-sheets`
- `.kiro/specs/style-engine/golden/*/reference.{otf,png}`: 10 rebuilt references
- `.kiro/specs/style-engine/golden/README.md`: Day 5 approval note
- `.kiro/specs/lowercase-digits/golden-sheets/`: approved sheets
- `.kiro/specs/lowercase-digits/design.md`, `tasks.md`: Melt note, formatting noise, task ticked

Full diff: `git diff` plus untracked files in the working tree.

</details>
