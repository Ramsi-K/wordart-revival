import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import * as opentype from 'opentype.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { exportFont } from '../export';
import { flatten } from '../geometry';
import { loadFont } from '../load';
import { makePostScriptName } from '../naming';
import type { FontModel } from '../types';
import { capHeight, fitMetrics } from './metrics';
import { applyStyle } from './pipeline';
import { groupEdgeCounts } from './stroke';
import { DEFAULT_STYLE, ENVELOPE_IDS, FLIP_IDS, GROUP_IDS, HOLE_IDS, STYLE_RANGES, type Style } from './style';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id));
  }
});

const arbIn = (r: { min: number; max: number }) => fc.double({ min: r.min, max: r.max, noNaN: true }).map((n) => n + 0);
const arbStyle: fc.Arbitrary<Style> = fc.record({
  version: fc.constant(1 as const),
  base: fc.record({
    envelope: fc.constantFrom(...ENVELOPE_IDS),
    strength: arbIn(STYLE_RANGES.base.strength),
    hole: fc.constantFrom(...HOLE_IDS),
    holeSize: arbIn(STYLE_RANGES.base.holeSize),
  }),
  thickness: fc.record(Object.fromEntries(GROUP_IDS.map((g) => [g, arbIn(STYLE_RANGES.thickness[g])])) as Record<(typeof GROUP_IDS)[number], fc.Arbitrary<number>>),
  shape: fc.record(Object.fromEntries(
    (Object.keys(STYLE_RANGES.shape) as (keyof Style['shape'])[]).map((k) => [k, arbIn(STYLE_RANGES.shape[k])]),
  ) as Record<keyof Style['shape'], fc.Arbitrary<number>>),
  thinLimit: fc.oneof(fc.constant(null), arbIn(STYLE_RANGES.thinLimit)),
  // The effect tasks widen this as each effect lands (task 2: melt, task 3: twist, task 4: flip, task 5: rough).
  effects: fc.record({
    ...Object.fromEntries(Object.entries(DEFAULT_STYLE.effects).map(([k, v]) => [k, fc.constant(v)])),
    melt: fc.record({
      amount: arbIn(STYLE_RANGES.effects.melt.amount),
      seed: fc.integer({ min: 0, max: STYLE_RANGES.effects.melt.seed.max }),
    }),
    rough: fc.record({
      amount: arbIn(STYLE_RANGES.effects.rough.amount),
      seed: fc.integer({ min: 0, max: STYLE_RANGES.effects.rough.seed.max }),
    }),
    twist: fc.record({ angle: arbIn(STYLE_RANGES.effects.twist.angle) }),
    flip: fc.constantFrom(...FLIP_IDS),
    outline: fc.record({ on: fc.boolean(), wall: arbIn(STYLE_RANGES.effects.outline.wall) }),
    inline: fc.record({ on: fc.boolean(), width: arbIn(STYLE_RANGES.effects.inline.width), inset: arbIn(STYLE_RANGES.effects.inline.inset) }),
  }) as fc.Arbitrary<Style['effects']>,
});

const ids = STARTER_FONTS.map((f) => f.id);
const names = { familyName: 'Pipeline Test', postScriptName: makePostScriptName('Pipeline Test') };
const exportOf = (m: FontModel, id: string): ArrayBuffer =>
  exportFont(m, names, STARTER_FONTS.find((f) => f.id === id) as (typeof STARTER_FONTS)[number]);

describe('applyStyle', () => {
  it.each(ids)('P1: the default style returns the starter object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyStyle(m, DEFAULT_STYLE)).toBe(m);
    expect(applyStyle(m, { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, waveLength: 3 } })).toBe(m);
  });

  it.each(ids)('P2: applying a style twice gives equal results (%s)', (id) => {
    const m = models.get(id) as FontModel;
    fc.assert(
      fc.property(arbStyle, (s) => {
        expect(applyStyle(m, s)).toEqual(applyStyle(m, s));
      }),
      { numRuns: 15 },
    );
  }, 120_000);

  it.each(ids)('P3: any style exports, re-parses, has A-Z, finite coordinates, whole widths (%s)', (id) => {
    const m = models.get(id) as FontModel;
    fc.assert(
      fc.property(arbStyle, (s) => {
        const out = applyStyle(m, s);
        for (const g of out.glyphs) {
          expect(Number.isInteger(g.advanceWidth)).toBe(true);
          for (const c of g.contours) for (const p of flatten(c, 4)) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
        }
        const font = opentype.parse(exportOf(out, id));
        for (let i = 0; i < 26; i++) expect(font.charToGlyphIndex(String.fromCharCode(65 + i))).toBeGreaterThan(0);
        expect(font.glyphs.length).toBe(out.glyphs.length + 1);
        for (let i = 0; i < font.glyphs.length; i++) {
          const g = font.glyphs.get(i);
          expect(Number.isInteger(g.advanceWidth ?? 0)).toBe(true);
          const b = g.getBoundingBox();
          for (const v of [b.x1, b.y1, b.x2, b.y2]) expect(Number.isFinite(v)).toBe(true);
        }
      }),
      { numRuns: 40 },
    );
  }, 300_000);

  it.each(ids)('P7: all ink sits inside the exported ascender and descender (%s)', (id) => {
    const m = models.get(id) as FontModel;
    fc.assert(
      fc.property(arbStyle, (s) => {
        const out = applyStyle(m, s);
        const font = opentype.parse(exportOf(out, id));
        const t = font.tables as Record<string, Record<string, number>>;
        // Metrics in the file follow model.metrics, in hhea and OS/2.
        expect(t.hhea.ascender).toBe(out.metrics.ascender);
        expect(t.hhea.descender).toBe(out.metrics.descender);
        expect(t.os2.sTypoAscender).toBe(out.metrics.ascender);
        expect(t.os2.sTypoDescender).toBe(out.metrics.descender);
        expect(t.os2.usWinAscent).toBe(out.metrics.ascender);
        expect(t.os2.usWinDescent).toBe(-out.metrics.descender);
        // getBoundingBox uses exact curve extrema; fitMetrics does too, so no slack.
        for (let i = 0; i < font.glyphs.length; i++) {
          const b = font.glyphs.get(i).getBoundingBox();
          if (b.y1 === 0 && b.y2 === 0) continue;
          expect(b.y2).toBeLessThanOrEqual(t.hhea.ascender + 1e-6);
          expect(b.y1).toBeGreaterThanOrEqual(t.hhea.descender - 1e-6);
        }
      }),
      { numRuns: 25 },
    );
  }, 300_000);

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
        if (groupEdgeCounts(m, capHeight(m))[g] === 0) continue; // the font has no such edges
        const moved = applyStyle(m, { ...bentStyle, thickness: { ...DEFAULT_STYLE.thickness, [g]: 120 } });
        expect(moved, `${id} ${envelope} ${g}`).not.toEqual(bent);
      }
    }
  });
});

