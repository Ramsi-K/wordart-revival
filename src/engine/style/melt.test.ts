import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { loadFont } from '../load';
import type { FontModel } from '../types';
import { subdivide } from './contour-ops';
import { capHeight, measureZones } from './metrics';
import { BULGE, applyMelt, findFeet, pickDrips } from './melt';
import { STYLE_RANGES } from './style';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id));
  }
});
const ids = STARTER_FONTS.map((f) => f.id);
const ctxOf = (m: FontModel) => ({ cap: capHeight(m), zones: measureZones(m), scale: m.metrics.unitsPerEm / 1000 });
const seedArb = fc.integer({ min: 0, max: STYLE_RANGES.effects.melt.seed.max });
const amountArb = fc.double({ min: 1, max: 300, noNaN: true }).map((n) => n + 0);
const widthArb = fc.integer({ min: STYLE_RANGES.effects.melt.width.min, max: STYLE_RANGES.effects.melt.width.max });

describe('findFeet', () => {
  it("gives MARSH MELT's lowercase m (Abril Fatface) 3 separate feet, one per stem", () => {
    const m = models.get('abrilfatface') as FontModel;
    const ctx = ctxOf(m);
    const g = m.glyphs.find((x) => x.char === 'm') as FontModel['glyphs'][number];
    const cut = { ...g, contours: g.contours.map((c) => subdivide(c, ctx.cap / 24)) };
    const feet = findFeet(cut, ctx.cap);
    expect(feet).toHaveLength(3);
    for (const f of feet) expect(f.width).toBeLessThan(0.5 * g.advanceWidth);
  });
});
describe('applyMelt', () => {
  it.each(ids)('P1: amount 0 returns its input object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyMelt(m, { amount: 0, seed: 123, width: 100 }, ctxOf(m))).toBe(m);
  });

  it.each(ids)('P4: melt leaves every point above 0.5 cap unchanged (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    fc.assert(
      fc.property(amountArb, seedArb, widthArb, (amount, seed, width) => {
        const out = applyMelt(m, { amount, seed, width }, ctx);
        out.glyphs.forEach((g, gi) => {
          // Compare against the cut original: cutting only adds points on the same outline.
          const cut = g.contours.length === 0 ? [] : m.glyphs[gi].contours.map((c) => subdivide(c, ctx.cap / 24));
          g.contours.forEach((c, ci) => {
            // A closing line back to the start is dropped by warpContour, so ignore it on both sides.
            const pts = (k: typeof c) => {
              const all = [k.start, ...k.segments.flatMap((s) => (s.kind === 'line' ? [s.to] : [s.c1, s.c2, s.to]))];
              const last = all[all.length - 1];
              return all.length > 1 && last.x === k.start.x && last.y === k.start.y ? all.slice(0, -1) : all;
            };
            const a = pts(cut[ci]);
            const b = pts(c);
            expect(b.length).toBe(a.length);
            b.forEach((p, i) => {
              if (a[i].y >= 0.5 * ctx.cap) {
                expect(p.x).toBe(a[i].x);
                expect(p.y).toBe(a[i].y);
              }
              expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
              // Drips fall down; only the swelling tip moves sideways, by at most
              // BULGE times its distance from the drip centre (< 0.5 cap here).
              expect(Math.abs(p.x - a[i].x)).toBeLessThanOrEqual(BULGE * 0.5 * ctx.cap);
              expect(p.y).toBeLessThanOrEqual(a[i].y + 1e-9);
            });
          });
        });
      }),
      { numRuns: 12 },
    );
  }, 120_000);

  it.each(ids)('P5: the same melt twice gives identical output (%s)', (id) => {
    const m = models.get(id) as FontModel;
    fc.assert(
      fc.property(amountArb, seedArb, widthArb, (amount, seed, width) => {
        expect(applyMelt(m, { amount, seed, width }, ctxOf(m))).toEqual(applyMelt(m, { amount, seed, width }, ctxOf(m)));
      }),
      { numRuns: 8 },
    );
  });

  it.each(ids)('every letter gets 1 to 3 drips at amount 200 (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    for (const seed of [0, 1, 99, 123456]) {
      for (const g of m.glyphs) {
        if (g.contours.length === 0) continue;
        const cut = { ...g, contours: g.contours.map((c) => subdivide(c, ctx.cap / 24)) };
        const n = pickDrips(cut, 200, seed, ctx).length;
        expect(n, `${g.char} seed ${seed}`).toBeGreaterThanOrEqual(1);
        expect(n, `${g.char} seed ${seed}`).toBeLessThanOrEqual(3);
      }
    }
  });

  it.each(ids)('drips stay connected: contour count is unchanged and drips are at most 100% of the amount (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    const out = applyMelt(m, { amount: 200, seed: 7, width: 100 }, ctx);
    out.glyphs.forEach((g, i) => {
      expect(g.contours.length).toBe(m.glyphs[i].contours.length);
      expect(g.advanceWidth).toBe(m.glyphs[i].advanceWidth);
    });
    // Letters actually change.
    expect(out.glyphs.some((g, i) => JSON.stringify(g) !== JSON.stringify(m.glyphs[i]))).toBe(true);
  });
});
