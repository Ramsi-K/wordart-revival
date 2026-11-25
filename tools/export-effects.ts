// Spec 4 task 11: export one font per effect (and a few surprises) to
// scratch/effects/ for FontForge validation. Dev-time only.
// Run: npm run export:effects
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from 'vitest';
import { exportFont } from '../src/engine/export';
import { loadFont } from '../src/engine/load';
import { CAPITALS } from '../src/engine/charset';
import { makePostScriptName } from '../src/engine/naming';
import { STARTER_FONTS } from '../src/fonts/catalog';
import { DEFAULT_STYLE, applyStyle, surprise, type Style } from '../src/engine/style';

const out = join(__dirname, '../scratch/effects');

const withEffects = (patch: Partial<Style['effects']>): Style => ({
  ...structuredClone(DEFAULT_STYLE),
  effects: { ...structuredClone(DEFAULT_STYLE.effects), ...patch },
});

const cases: [string, Style][] = [
  ['melt', withEffects({ melt: { amount: 150, seed: 7 } })],
  ['twist', withEffects({ twist: { angle: 45 } })],
  ['flip-mirror', withEffects({ flip: 'mirror' })],
  ['flip-upside', withEffects({ flip: 'upside' })],
  ['rough', withEffects({ rough: { amount: 20, seed: 7 } })],
  ['pixel', withEffects({ pixel: { grid: 40 } })],
  ['corners', withEffects({ corners: { radius: 40 } })],
  ['outline', withEffects({ outline: { on: true, wall: 40 } })],
  ['inline', withEffects({ inline: { on: true, width: 15, inset: 30 } })],
];

it('exports one font per effect', () => {
  mkdirSync(out, { recursive: true });
  const index: string[] = [];
  const load = (id: string) => {
    const s = STARTER_FONTS.find((x) => x.id === id)!;
    const b = readFileSync(join(__dirname, '../public/fonts', s.id, s.file));
    return { s, m: loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, s.id, CAPITALS) };
  };
  const write = (label: string, id: string, style: Style) => {
    const { s, m } = load(id);
    const fam = `WR Effects ${index.length + 1}`;
    const file = join(out, `${label}__${id}.otf`);
    writeFileSync(file, Buffer.from(exportFont(applyStyle(m, style), { familyName: fam, postScriptName: makePostScriptName(fam) }, s)));
    index.push(`${label}\t${id}\t${file}`);
  };
  for (const [label, style] of cases) for (const id of ['poppins', 'bungee', 'creepster']) write(label, id, style);
  for (const seed of [1, 2, 3, 601845]) {
    const sp = surprise(seed);
    write(`surprise-${seed}`, sp.starter, sp.style);
  }
  writeFileSync(join(out, 'index.tsv'), index.join('\n') + '\n');
});
