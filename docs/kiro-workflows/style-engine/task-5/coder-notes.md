# Task 5 coder notes

Added `src/engine/style/warp.ts` (`applyWarp`), `placement.ts` (`applyPlacement`), `warp.test.ts`. Playground untouched (still uses prototype shape.ts).

Ran: `timeout 600 npm test` -> 14 files, 219 tests pass. `timeout 600 npm run build` -> OK. Logs in this folder.

Order kept: stretch, curve, wave, slant (Warp); bounce, gap (Placement). Both return the input object at defaults (Warp ignores waveLength, as the prototype did).

## Spec question and choice
The prototype computed `round(adv*sx + gap*k)` once. Split in two, Warp must hand over an integer width (R4.3), so Placement computes `round(round(adv*sx) + gap*k)`. This can differ by 1 unit from the prototype only when width != 100, gap != 0 and unitsPerEm/1000 is not an integer. Outlines are unaffected (Warp's curve uses the unrounded width internally). Chosen over passing an unrounded width between stages, which would break "integer widths after each stage".

## Tests
Defaults identity (6 fonts), integer/non-negative advances after Warp+Placement for several extreme settings (6 fonts), wave and curve bend a straight stem of Poppins I (more points, moved x / raised y).
