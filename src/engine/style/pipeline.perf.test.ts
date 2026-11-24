import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { loadFont } from '../load';
import { applyStyle } from './pipeline';
import { DEFAULT_STYLE, type Style } from './style';

// R1.6 in Node, with a loose bound for slow CI machines (design "Testing strategy").
// The real check is in the browser on Ramsi's laptop, recorded in the DevLog.
// Run with `npm run test:perf`, alone. Excluded from `npm test`, where the
// parallel 200-seed surprise test made it fail at 1348 ms while it passes alone.
it('performance: a non-trivial style on Poppins and Creepster stays under 500 ms', () => {
  const style: Style = {
    ...DEFAULT_STYLE,
    base: { envelope: 'arch', strength: 80, hole: 'star', holeSize: 110 },
    thickness: { ...DEFAULT_STYLE.thickness, horizontal: 60, vertical: -40, curves: 30, bottom: 40 },
    shape: { ...DEFAULT_STYLE.shape, width: 120, slant: 10, wave: 30, curve: 100, bounce: 20, gap: 20 },
  };
  for (const id of ['poppins', 'creepster']) {
    const f = STARTER_FONTS.find((x) => x.id === id) as (typeof STARTER_FONTS)[number];
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    const m = loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id);
    applyStyle(m, style); // warm up the JIT
    // Best of three, so one garbage-collection pause does not fail the test.
    let best = Infinity;
    for (let i = 0; i < 3; i++) {
      const t0 = performance.now();
      applyStyle(m, style);
      best = Math.min(best, performance.now() - t0);
    }
    expect(best, `${id} took ${best.toFixed(0)} ms`).toBeLessThan(500);
  }
});
