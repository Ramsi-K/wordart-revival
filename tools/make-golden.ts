// Spec 3 R9: build reference.otf for every golden example with the PROTOTYPE
// engine in src/playground/. Run: npm run golden
// Then render the images: python tools/render-golden.py
// References are Ramsi's approved looks. Only regenerate with her approval.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from 'vitest';
import { exportFont } from '../src/engine/export';
import { loadFont } from '../src/engine/load';
import { resolveFamilyName } from '../src/engine/naming';
import { STARTER_FONTS } from '../src/fonts/catalog';
import { applyBase } from '../src/playground/base';
import { applyShape } from '../src/playground/shape';
import { applyGroups, capHeight } from '../src/playground/thicken';

const dir = join(__dirname, '../.kiro/specs/style-engine/golden');

it('builds golden reference fonts', () => {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name, 'style.json');
    if (!existsSync(file)) continue;
    const golden = JSON.parse(readFileSync(file, 'utf8'));
    const st = golden.style;
    const starter = STARTER_FONTS.find((s) => s.id === st.starter);
    if (!starter) throw new Error(`${name}: unknown starter font ${st.starter}`);
    const buf = readFileSync(join(__dirname, '../public/fonts', starter.id, starter.file));
    const model = loadFont(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, starter.id);
    const cap = capHeight(model);
    const thin = st.thinLimit == null ? 1 : st.thinLimit / 100;
    const edited = applyShape(applyGroups(applyBase(model, st.base, cap), st.thickness, thin), st.shape, cap);
    const names = resolveFamilyName(golden.name, starter);
    if (!names.ok) throw names.error;
    writeFileSync(join(dir, name, 'reference.otf'), Buffer.from(exportFont(edited, names.names, starter)));
  }
});
