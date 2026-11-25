# Task 1 coder notes (spec 6, other four starter fonts)

## What I did
- Reran the pilot scripts in `scratch/lc/` (not committed) on Bungee, Creepster, Source Sans 3 and Zilla Slab: 160-style checks, coverage, plain/effects/zones/Shapes sheets, and 28 exported fonts (7 per font) validated with FontForge.
- Copied 12 PNG sheets + 4 `checks-<font>.md` into `.kiro/specs/lowercase-digits/pilot/` (plain, effects, zones, shapes per font).
- `research.md`: new section "The other four starter fonts"; corrected the pilot's "Nothing goes fully blank" line to the two pilot fonts.
- `tasks.md` task 5: added the line that Zilla's ladder must show `- : ! '` and the chosen maximum must keep them visible.
- No app or engine code changed.

## Finding (stop condition, answered by orchestrator: record it, no engine change)
Zilla Slab, Pixel: grid 80 erases `-`; grid 120 (its max) erases `: ! ' -`. Other fonts: no vanished characters under Pixel, only holes poking out. Source Sans 3 capital M with Surprise 9 gets one FontForge wrong-direction flag (self-crossing capital, not new). No open contours anywhere.

## Verification
- `npm run build`: exit 0.
- `npx vitest run src/engine/style/golden.test.ts`: 11/11 passed (224 s).
- Pilot checks: 5/5 passed; FontForge sample: 28 fonts, 77 glyphs each.
- Goldens untouched; no vitest processes left running.
