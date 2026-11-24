# Task 1 coder notes
Files: `src/engine/style/style.ts`, `src/engine/style/style.test.ts`. Playground untouched (not yet switched, task 8).

## Ran
- `timeout 600 npm test`: 10 files, 131 tests passed (includes new style.test.ts).
- `timeout 600 npm run build`: tsc + vite build passed.
Logs: test.log, build.log in this folder.

## Spec questions and choices
1. Range of `thinLimit` unspecified. Chose 5..50, default 20 (the playground slider's range). `null` is kept as "no limit".
2. `isDefaultStyle` mirrors the prototype's per-stage "is default" checks: Base idle when envelope and hole are both `none` (strength/holeSize ignored); `shape.waveLength` ignored; `thinLimit` ignored. Therefore it can be true for styles not deep-equal to DEFAULT_STYLE.
3. Non-finite numbers (NaN/Infinity, only possible outside JSON) are treated as non-numbers: default plus warning, not clamped.
4. `-0` is normalized to `0` on read so JSON round trips deep-equal.
5. Non-object `thickness`/`base`/`shape` sections: defaults with a warning. Non-string/unknown ids: `none` with a warning (a missing id also warns).
6. `writeStyle` re-reads the style through `readStyle` (fixed key order, sanitized); out-of-range input is clamped on write.
7. Id lists (`ENVELOPE_IDS`, `HOLE_IDS`, `GROUP_IDS`) live in style.ts so the engine does not import from `src/playground/`. Same ids and order as the prototype.
8. Golden `style.json` files wrap the style in `{name, approvedBy, approvedOn, style}`; the test reads `.style` and asserts zero warnings (they include `starter`, which is ignored silently).
