# Font zones and Top/Bottom rule B for lowercase

Task 3 adds `measureZones` and `bodyTop` to `metrics.ts` and puts `zones` on `StageContext`. The Stroke stage now measures Top and Bottom against each glyph's body: x-height for a-z, cap height for everything else. `highlightEdges` and `groupEdgeCounts` take zones, and the Alphabet panel passes the zones of the Base output. The pipeline measures zones on the Base output, as it did for cap height, so the Arch/Cathedral behaviour is kept. For capitals `body == cap`, so the formula is the same as before.

Watch for: (1) the dev Playground highlights edges with zones of the starter, not the Base output (possible, low impact); (2) the rule B tests call `groupWeight` directly and never stroke a real lowercase glyph (confirmed, low impact).

**Verdict**: APPROVED

## High-level view

The change follows design §2 closely. Zones come from H, x, b d h k l and g j p q y, with fallbacks so a capitals-only model still works. `groupWeight` receives the body top in place of `cap`. Ascenders and descenders get full Top and Bottom through the existing `smooth` clamp, with no extra code, as the design says.

Capitals are protected two ways. The formula is algebraically unchanged for them. No golden file or `.kiro` file is modified in `git status`, and the coder's record shows the golden test and the full suite passing (58 files, 827 tests). P8 adds a direct check that a capitals-only build equals the capitals of the full build, over 6 starters.

The remaining gaps are small. The Playground dev page and the Alphabet panel use different zone sources for highlighting. The tests do not exercise the full pipeline on a lowercase glyph. The zone test checks most starters only by x-height share, because the pilot table holds nothing more.

<details>
<summary>Issues (3)</summary>

1. **Playground highlight zones** (possible) — `Playground.tsx` passes `measureZones(model)` (starter) to `highlightEdges` on Base-output glyphs, while `AlphabetWindow` and the Stroke stage use zones of the Base output. Under an Arch-type envelope the dev highlight can differ from the real stroke. Compute zones from `baseModel` there too. Not blocking: dev page only.
2. **Rule B not tested end to end** (confirmed) — `zones.test.ts` checks `groupWeight` and `highlightEdges` at given y values, but no test runs `applyStroke` or `applyStyle` with Top or Bottom on a lowercase glyph and checks that the x-height edges move. Add one when convenient, for example in task 6.
3. **Weak zone check for most starters** (confirmed) — the pilot table only has x-height shares, so ascender and descender values are checked only for Creepster, plus sign checks elsewhere. Acceptable given the data, but a regression in `bdhkl` or `gjpqy` selection would go unnoticed on other fonts.

</details>

<details>
<summary>Details</summary>

### Zones measured on the Base output, with a Playground mismatch

The pipeline passes `measureZones(based)` to Stroke and keeps starter zones for later stages, matching the earlier cap handling. `AlphabetWindow` passes a `baseZones` memo measured on the Base output, matching the Stroke stage, which satisfies R3.5. `Playground.tsx` instead builds one `zones` value from the starter and uses it both for the Base context and for `highlightEdges` on Base-output glyphs. Before this change it did the same with `capHeight(model)`, so this is a carried-over inconsistency rather than a regression. It also casts `zones as Zones` where `zones` can be null, which is safe only because every use is behind a `model` check.

### Test coverage

Covered: zone values for each starter by x-height share, exact Creepster values, `bodyTop` for lowercase, capitals, digits and symbols, weights at x-height, baseline, ascender and descender, highlight on a lowercase glyph, and P8 capitals equality across fixed and arbitrary styles. Existing tests were updated only to supply `zones`. Not tested: a full stroke on lowercase, and digits or symbols through the stroke with `cap` as body (covered only by `bodyTop`).

</details>

<details>
<summary>File map</summary>

Full diff: `git diff` plus untracked `src/engine/style/zones.test.ts`.

- `src/engine/style/metrics.ts`: `Zones`, `measureZones`, `bodyTop`
- `src/engine/style/context.ts`: `zones` on `StageContext`
- `src/engine/style/pipeline.ts`: zones in ctx and on Base output
- `src/engine/style/stroke.ts`: `groupWeight` body argument, zone-based highlight and edge counts
- `src/engine/style/index.ts`: new exports
- `src/ui/panels/AlphabetWindow.tsx`, `src/playground/Playground.tsx`: pass zones
- `src/engine/style/*.test.ts` (15 files): contexts include `zones`
- `src/engine/style/zones.test.ts`: new tests

</details>
