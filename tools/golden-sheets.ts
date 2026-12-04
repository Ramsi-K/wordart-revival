// Spec 6 task 11 (R8.2): for each golden example, build the style on the full
// character set (into scratch/, never over the reference) and render a sheet of
// its new characters plus a mixed-case line. Ramsi approves the sheets before
// `npm run golden` rebuilds the references.
// Run: npm run golden-sheets   (writes scratch/golden-sheets/<name>.png, needs Pillow)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from 'vitest';
import { exportFont } from '../src/engine/export';
import { loadFont } from '../src/engine/load';
import { resolveFamilyName } from '../src/engine/naming';
import { STARTER_FONTS } from '../src/fonts/catalog';
import { applyStyle, readStyle } from '../src/engine/style';
// A Python with Pillow. Set PYTHON to its full path (bare `python` can open a REPL on Windows).
const PYTHON = process.env.PYTHON ?? 'python';
const goldenDir = join(__dirname, '../.kiro/specs/style-engine/golden');
const out = join(__dirname, '../scratch/golden-sheets');
it('renders the golden sheets for the new characters', () => {
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync(goldenDir)) {
    const file = join(goldenDir, name, 'style.json');
    if (!existsSync(file)) continue;
    const golden = JSON.parse(readFileSync(file, 'utf8'));
    const starter = STARTER_FONTS.find((s) => s.id === golden.style.starter);
    if (!starter) throw new Error(`${name}: unknown starter font ${golden.style.starter}`);
    const buf = readFileSync(join(__dirname, '../public/fonts', starter.id, starter.file));
    const model = loadFont(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, starter.id);
    const style = readStyle(golden.style);
    if (!style.ok) throw new Error(`${name}: ${style.error}`);
    const names = resolveFamilyName(golden.name, starter);
    if (!names.ok) throw names.error;
    writeFileSync(join(out, `${name}.otf`), Buffer.from(exportFont(applyStyle(model, style.style), names.names, starter)));
    writeFileSync(join(out, `${name}.json`), JSON.stringify({ id: name, name: golden.name }));
  }
  if (process.env.PYTHON && !existsSync(PYTHON)) throw new Error(`Python not found at ${PYTHON}`);
  execFileSync(PYTHON, [join(__dirname, 'render-golden-sheets.py'), out], { stdio: 'inherit', timeout: 120000 });
}, 300_000);
