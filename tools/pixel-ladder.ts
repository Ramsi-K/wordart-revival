// Spec 6 task 5 (R5): one sheet per starter font showing all 76 characters at
// Pixel grids 40, 50, 60 and so on up to the font's maximum before spec 6.
// Ramsi picks the new maximum per font from these sheets.
// Run: npm run pixel-ladder   (writes scratch/pixel-ladder/<font>.png, needs Pillow)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from 'vitest';
import { exportFont } from '../src/engine/export';
import { loadFont } from '../src/engine/load';
import { resolveFamilyName } from '../src/engine/naming';
import { STARTER_FONTS } from '../src/fonts/catalog';
import { capHeight, measureZones } from '../src/engine/style/metrics';
import { applyPixel } from '../src/engine/style/pixel';
// A Python with Pillow. Set PYTHON to its full path (bare `python` can open a REPL on Windows).
const PYTHON = process.env.PYTHON ?? 'python';
/** Top of the ladder: each font's maximum before spec 6 (kept here so the sheets stay the same after the maximums change). */
const LADDER_TOP: Record<string, number> = { sourcesans3: 80, poppins: 110 };
const LADDER_TOP_DEFAULT = 120;
const out = join(__dirname, '../scratch/pixel-ladder');
it('renders the pixel ladder sheets', () => {
  mkdirSync(out, { recursive: true });
  for (const starter of STARTER_FONTS) {
    const buf = readFileSync(join(__dirname, '../public/fonts', starter.id, starter.file));
    const model = loadFont(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, starter.id);
    // An unknown starter id has no per-font maximum, so applyPixel does not clamp the ladder.
    const free = { ...model, starterId: `${starter.id}-ladder` };
    const ctx = { cap: capHeight(model), zones: measureZones(model), scale: model.metrics.unitsPerEm / 1000 };
    const top = LADDER_TOP[starter.id] ?? LADDER_TOP_DEFAULT;
    for (let grid = 40; grid <= top; grid += 10) {
      const names = resolveFamilyName(`Ladder ${grid}`, starter);
      if (!names.ok) throw names.error;
      const edited = { ...applyPixel(free, { grid }, ctx), starterId: starter.id };
      writeFileSync(join(out, `${starter.id}-${grid}.otf`), Buffer.from(exportFont(edited, names.names, starter)));
    }
    writeFileSync(join(out, `${starter.id}.json`), JSON.stringify({ id: starter.id, name: starter.displayName, top }));
  }
  if (process.env.PYTHON && !existsSync(PYTHON)) throw new Error(`Python not found at ${PYTHON}`);
  execFileSync(PYTHON, [join(__dirname, 'render-pixel-ladder.py'), out], { stdio: 'inherit', timeout: 120000 });
});
