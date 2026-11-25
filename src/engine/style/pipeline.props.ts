// Shared property tests for the whole pipeline (spec 3 P2, P3, P7, extended by
// spec 4). Each starter font runs them from its own file,
// `pipeline.props.<font>.test.ts`, so Vitest runs the six fonts in parallel.
// In one file they ran one after another and took 522 s of a 523 s suite.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import * as opentype from 'opentype.js';
import { describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { CHARSET } from '../charset';
import { exportFont } from '../export';
import { flatten } from '../geometry';
import { loadFont } from '../load';
import { makePostScriptName } from '../naming';
import type { FontModel } from '../types';
import { applyStyle } from './pipeline';
import { ENVELOPE_IDS, FLIP_IDS, GROUP_IDS, HOLE_IDS, STYLE_RANGES, type Style } from './style';

export function loadStarter(id: string): FontModel {
  const f = STARTER_FONTS.find((x) => x.id === id);
  if (!f) throw new Error(`unknown starter ${id}`);
  const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
  return loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id);
}

const arbIn = (r: { min: number; max: number }) => fc.double({ min: r.min, max: r.max, noNaN: true }).map((n) => n + 0);
const E = STYLE_RANGES.effects;

/** Any style with every control in range, every effect included. */
export const arbStyle: fc.Arbitrary<Style> = fc.record({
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
  effects: fc.record({
    melt: fc.record({
      amount: arbIn(E.melt.amount),
      seed: fc.integer({ min: 0, max: E.melt.seed.max }),
      width: arbIn(E.melt.width),
    }),
    rough: fc.record({ amount: arbIn(E.rough.amount), seed: fc.integer({ min: 0, max: E.rough.seed.max }) }),
    twist: fc.record({ angle: arbIn(E.twist.angle) }),
    // Found on Day 3: Pixel and Corner rounding were left at their defaults here,
    // so P2, P3 and P7 never combined them with the other effects.
    pixel: fc.record({ grid: fc.oneof(fc.constant(0), fc.integer({ min: E.pixel.grid.min, max: E.pixel.grid.max })) }),
    corners: fc.record({ radius: arbIn(E.corners.radius) }),
    flip: fc.constantFrom(...FLIP_IDS),
    outline: fc.record({ on: fc.boolean(), wall: arbIn(E.outline.wall) }),
    inline: fc.record({ on: fc.boolean(), width: arbIn(E.inline.width), inset: arbIn(E.inline.inset) }),
  }) as fc.Arbitrary<Style['effects']>,
});

const names = { familyName: 'Pipeline Test', postScriptName: makePostScriptName('Pipeline Test') };

/** Declares P2, P3 and P7 for one starter font. */
export function pipelineProperties(id: string): void {
  const starter = STARTER_FONTS.find((f) => f.id === id) as (typeof STARTER_FONTS)[number];
  const m = loadStarter(id);
  const exportOf = (out: FontModel): ArrayBuffer => exportFont(out, names, starter);

  describe(`applyStyle properties (${id})`, () => {
    it('P2: applying a style twice gives equal results', () => {
      fc.assert(
        fc.property(arbStyle, (s) => {
          expect(applyStyle(m, s)).toEqual(applyStyle(m, s));
        }),
        { numRuns: 15 },
      );
    }, 300_000);

    it('P3: any style exports, re-parses, has the whole character set, finite coordinates, whole widths', () => {
      fc.assert(
        fc.property(arbStyle, (s) => {
          const out = applyStyle(m, s);
          for (const g of out.glyphs) {
            expect(Number.isInteger(g.advanceWidth)).toBe(true);
            for (const c of g.contours) for (const p of flatten(c, 4)) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
          }
          const font = opentype.parse(exportOf(out));
          for (const c of CHARSET) expect(font.charToGlyphIndex(c)).toBeGreaterThan(0);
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
    }, 600_000);

    it('P7: all ink sits inside the exported ascender and descender', () => {
      fc.assert(
        fc.property(arbStyle, (s) => {
          const out = applyStyle(m, s);
          const font = opentype.parse(exportOf(out));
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
    }, 600_000);
  });
}

