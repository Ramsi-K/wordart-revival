# Task 3 coder notes (spec 6: font zones and Top/Bottom rule B)

## Changes
- `metrics.ts`: `Zones` type, `measureZones(model)` (cap = top of H, xHeight = top of x, ascender = max top of b d h k l, descender = min bottom of g j p q y; missing letters fall back to cap / 0) and `bodyTop(ch, zones)` (x-height for a-z, cap otherwise).
- `context.ts`: `StageContext.zones`; `cap` stays.
- `pipeline.ts`: ctx zones from the starter; the Stroke stage gets `cap` and `zones` measured on the Base output.
- `stroke.ts`: `groupWeight` takes the body top of the glyph being stroked; `groupEdgeCounts` and `highlightEdges` take `zones`.
- `AlphabetWindow.tsx` passes the zones of the Base output; `Playground.tsx` updated to the new signatures. `index.ts` exports the new functions.
- Existing tests: contexts built in tests now include `zones`.
- New `zones.test.ts`: zones vs pilot table (x-height share per starter, Creepster 750/763/-66), bodyTop, Top/Bottom weights at x-height, baseline, ascender, descender, highlightEdges on a lowercase glyph, P8 (capitals-only build equals capitals of the full build; fixed style on 2 fonts, arbStyle x 6 starters, 2 runs each).
- The pilot table only holds x-height percentages and Creepster's absolute values, so the other fonts are checked by x-height share (1.5% tolerance).

## Ran
- `npx tsc --noEmit`: clean. `npm run build`: passes.
- Affected files incl. golden test and src/ui: 28 files, all pass (after fixing one wrong assertion of mine: Bungee does have a -90 descender, so I test only that its x-height equals cap).
- `timeout 3000 npm test`: 58 files, 827 tests pass, 397 s.
- Golden references not touched.
