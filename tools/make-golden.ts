// Spec 3 R9: build reference.otf for golden examples with the style engine
// (applyStyle). Run: npm run golden. Set GOLDEN_ONLY=name1,name2 to rebuild
// only those folders (the others keep their approved files).
// Then render the images: python tools/render-golden.py
// References are Ramsi's approved looks. Only regenerate with her approval.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from 'vitest';
import { exportFont } from '../src/engine/export';
import { loadFont } from '../src/engine/load';
import { CHARSET } from '../src/engine/charset';
import { resolveFamilyName } from '../src/engine/naming';
import { STARTER_FONTS } from '../src/fonts/catalog';
import { applyStyle, readStyle } from '../src/engine/style';

const dir = join(__dirname, '../.kiro/specs/style-engine/golden');

it('builds golden reference fonts', () => {
  const only = process.env.GOLDEN_ONLY?.split(',').map((n) => n.trim()).filter(Boolean);
  for (const name of readdirSync(dir)) {
    if (only && !only.includes(name)) continue;
    const file = join(dir, name, 'style.json');
    if (!existsSync(file)) continue;
    const golden = JSON.parse(readFileSync(file, 'utf8'));
    const st = golden.style;
    const starter = STARTER_FONTS.find((s) => s.id === st.starter);
    if (!starter) throw new Error(`${name}: unknown starter font ${st.starter}`);
    const buf = readFileSync(join(__dirname, '../public/fonts', starter.id, starter.file));
    const model = loadFont(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, starter.id, CHARSET);
    const style = readStyle(st);
    if (!style.ok) throw new Error(`${name}: ${style.error}`);
    const edited = applyStyle(model, style.style);
    const names = resolveFamilyName(golden.name, starter);
    if (!names.ok) throw names.error;
    writeFileSync(join(dir, name, 'reference.otf'), Buffer.from(exportFont(edited, names.names, starter)));
  }
}, 300_000);
