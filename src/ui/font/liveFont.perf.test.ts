import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { exportFont } from '../../engine/export';
import { loadFont } from '../../engine/load';
import { DEFAULT_STYLE, applyStyle, zonesFor } from '../../engine/style';
import { canvasChars } from './useEditedFont';
import type { Style } from '../../engine/style';
import { STARTER_FONTS } from '../../fonts/catalog';
// R15.1 in Node: the work of one slider move without the browser's FontFace decode
// (applyStyle + exportFont) of the characters on screen: the canvas text "Make some Mischief, 2026!" plus the open Alphabet tab. Run alone with `npm run test:perf`; numbers go in the notes and DevLog.
const heavy: Style = {
  ...DEFAULT_STYLE,
  base: { envelope: 'arch', strength: 80, hole: 'star', holeSize: 110 },
  thickness: { ...DEFAULT_STYLE.thickness, horizontal: 60, vertical: -40, curves: 30, bottom: 40 },
  shape: { ...DEFAULT_STYLE.shape, width: 120, slant: 10, wave: 30, curve: 100, bounce: 20, gap: 20 },
};
const moderate: Style = { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, wave: 30, slant: 10 } };
const CANVAS_TEXT = 'Make some Mischief, 2026!';
const budget: Record<string, number> = { poppins: 100, creepster: 250 };
for (const [label, style] of [['default', DEFAULT_STYLE], ['moderate (wave + slant)', moderate], ['heavy', heavy]] as const) {
  it(`R15.1: ${label} style, slider move to export for Poppins and Creepster`, () => {
    const lines: string[] = [];
    for (const id of ['poppins', 'creepster']) {
      const f = STARTER_FONTS.find((x) => x.id === id) as (typeof STARTER_FONTS)[number];
      const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
      const m = loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id);
      const once = () => {
        const t0 = performance.now();
        // A slider move: zones are cached per starter and Base values; the glyphs are rebuilt.
        const edited = applyStyle(m, style, { chars: canvasChars(CANVAS_TEXT, true), zones: zonesFor(m, style.base) });
        const t1 = performance.now();
        exportFont(edited, { familyName: 'WRLive1', postScriptName: 'WRLive1' }, f);
        const t2 = performance.now();
        return { apply: t1 - t0, exp: t2 - t1, total: t2 - t0 };
      };
      once();
      const runs = [once(), once(), once()].sort((a, c) => a.total - c.total);
      const best = runs[0];
      lines.push(`${id} ${label}: applyStyle ${best.apply.toFixed(0)} ms, exportFont ${best.exp.toFixed(0)} ms, total ${best.total.toFixed(0)} ms (target ${budget[id]} ms incl. 80 ms debounce + browser font decode)`);
      expect(best.total, lines[lines.length - 1]).toBeLessThan(500);
    }
    mkdirSync('scratch', { recursive: true });
    appendFileSync(join('scratch', 'r15-timings.txt'), lines.join('\n') + '\n');
  });
}
