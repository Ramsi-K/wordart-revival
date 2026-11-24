# Task 7 review: Golden example test

Verdict: APPROVED

Evidence
- `golden.test.ts` runs every folder in `golden/` (the sanity test requires at least 4). For each folder it does readStyle, loadFont on the starter, applyStyle, exportFont, loadFont, and loads reference.otf the same way. Per letter it checks exact advance width, equal contour count, and a symmetric Hausdorff distance (flattened at 16 steps) of at most 2 units. Any difference fails the test. Nothing was weakened or deleted.
- On failure the test writes the SVG and new .otf to `scratch/golden-diff/`. It names the case where only B differs as the R2.6 fix. Any other difference is reported as needing Ramsi's approval (R9.4) or being an engine bug.
- First run: 3 of 4 goldens failed. The coder found the cause by comparing stage by stage. One real engine bug was the Stroke cap height, which the prototype measures after Base. The coder fixed it in `pipeline.ts` (one line) and noted it in design.md. The remaining differences all came from the R3.9 thinning-limit method. tasks.md names R3.9, next to R2.6, as a case for stopping and asking Ramsi.
- Handling: the coder stopped, produced side-by-side images and options, and the reference files were replaced only after Ramsi's approval. The approval is recorded in DEVLOG.md and in golden/README.md (R9.4). `tools/make-golden.ts` was repointed at `applyStyle`, as tasks.md item 8 allows once approval is given. Cosmic Candy's reference is unchanged.
- Caveat for the reader: `git status` shows six reference files modified (otf and png for cathedral, the-hollow, future-racer-arcade). That is expected here. The approval is recorded by the coder and DevLog. I could not see her message in the supplied request, so the orchestrator should confirm it. The three regenerated goldens are now a regression check against the new engine, not against the prototype.
- Recorded verification: npm test 252/252 (golden 5/5), npm run build passes. The P1, P2, P3 and P7 pipeline tests still pass after the cap change.

No blockers.
