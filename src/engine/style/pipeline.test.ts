import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { loadFont } from '../load';
import type { FontModel } from '../types';
import { capHeight, fitMetrics, measureZones } from './metrics';
import { applyStyle } from './pipeline';
import { groupEdgeCounts } from './stroke';
import { DEFAULT_STYLE, ENVELOPE_IDS, type Style } from './style';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id));
  }
});

const ids = STARTER_FONTS.map((f) => f.id);

describe('applyStyle', () => {
  it.each(ids)('P1: the default style returns the starter object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyStyle(m, DEFAULT_STYLE)).toBe(m);
    expect(applyStyle(m, { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, waveLength: 3 } })).toBe(m);
  });

  // P2, P3 and P7 live in pipeline.props.ts and run per font from
  // pipeline.props.<font>.test.ts, in parallel (they took 522 s here in one file).

  it('grows the metrics for a tall bouncing style and never shrinks them', () => {
    const m = models.get('poppins') as FontModel;
    const tall = applyStyle(m, { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, height: 140, bounce: 200 } });
    expect(tall.metrics.ascender).toBeGreaterThan(m.metrics.ascender);
    expect(tall.metrics.descender).toBeLessThanOrEqual(m.metrics.descender);
    const flat = applyStyle(m, { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, height: 60 } });
    expect(flat.metrics).toEqual(m.metrics);
  });

  it('fitMetrics returns its input when nothing grows', () => {
    const m = models.get('poppins') as FontModel;
    expect(fitMetrics(m, m.metrics)).toBe(m);
  });

  it('capHeight is the top of H', () => {
    for (const id of ids) {
      const m = models.get(id) as FontModel;
      expect(capHeight(m)).toBeGreaterThan(0);
      expect(capHeight(m)).toBeLessThan(m.metrics.unitsPerEm);
    }
  });
  // Moved from the prototype tests. Regression: with any envelope on, Horizontal and
  // Vertical did nothing, because bent pieces of straight edges were classified as Curves.
  it.each(ids)('Horizontal and Vertical still move ink under any envelope (%s)', (id) => {
    const m = models.get(id) as FontModel;
    for (const envelope of ENVELOPE_IDS.filter((e) => e !== 'none')) {
      const bentStyle: Style = { ...DEFAULT_STYLE, base: { ...DEFAULT_STYLE.base, envelope, strength: 60 } };
      const bent = applyStyle(m, bentStyle);
      for (const g of ['horizontal', 'vertical'] as const) {
        if (groupEdgeCounts(m, measureZones(m))[g] === 0) continue; // the font has no such edges
        const moved = applyStyle(m, { ...bentStyle, thickness: { ...DEFAULT_STYLE.thickness, [g]: 120 } });
        expect(moved, `${id} ${envelope} ${g}`).not.toEqual(bent);
      }
    }
  });
});

