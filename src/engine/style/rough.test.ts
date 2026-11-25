import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { loadFont } from '../load';
import type { Contour, FontModel, Point } from '../types';
import { subdivide } from './contour-ops';
import { capHeight, measureZones } from './metrics';
import { applyRough, periodicNoise } from './rough';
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
const seedArb = fc.integer({ min: 0, max: STYLE_RANGES.effects.rough.seed.max });
const amountArb = fc.double({ min: 1, max: STYLE_RANGES.effects.rough.amount.max, noNaN: true }).map((n) => n + 0);
// Every on-curve point and handle, without a closing line back to the start.
const points = (k: Contour): Point[] => {
  const all = [k.start, ...k.segments.flatMap((s) => (s.kind === 'line' ? [s.to] : [s.c1, s.c2, s.to]))];
  const last = all[all.length - 1];
  return all.length > 1 && last.x === k.start.x && last.y === k.start.y ? all.slice(0, -1) : all;
};
describe('applyRough', () => {
  it.each(ids)('P1: amount 0 returns its input object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyRough(m, { amount: 0, seed: 123 }, ctxOf(m))).toBe(m);
  });
  it.each(ids)('P5: the same rough twice gives identical output (%s)', (id) => {
    const m = models.get(id) as FontModel;
    fc.assert(
      fc.property(amountArb, seedArb, (amount, seed) => {
        expect(applyRough(m, { amount, seed }, ctxOf(m))).toEqual(applyRough(m, { amount, seed }, ctxOf(m)));
      }),
      { numRuns: 8 },
    );
  });
  it.each(ids)('points move at most the amount, stay finite, keep contour count and advance widths (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    fc.assert(
      fc.property(amountArb, seedArb, (amount, seed) => {
        const limit = amount * ctx.scale + 1e-6;
        const out = applyRough(m, { amount, seed }, ctx);
        out.glyphs.forEach((g, gi) => {
          expect(g.advanceWidth).toBe(m.glyphs[gi].advanceWidth);
          expect(g.contours.length).toBe(m.glyphs[gi].contours.length);
          g.contours.forEach((c, ci) => {
            const a = points(subdivide(m.glyphs[gi].contours[ci], ctx.cap / 40));
            const b = points(c);
            expect(b.length).toBe(a.length);
            b.forEach((p, i) => {
              expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
              expect(Math.hypot(p.x - a[i].x, p.y - a[i].y)).toBeLessThanOrEqual(limit);
            });
          });
        });
      }),
      { numRuns: 6 },
    );
  }, 120_000);
  it('no seam: the noise at the contour end equals the noise at its start, and is continuous across it', () => {
    fc.assert(
      fc.property(seedArb, fc.integer({ min: 65, max: 90 }), fc.integer({ min: 0, max: 5 }), fc.double({ min: 200, max: 8000, noNaN: true }), (seed, u, ci, length) => {
        const f = periodicNoise(seed, u, ci, length, 700);
        expect(f(length)).toBeCloseTo(f(0), 12);
        expect(Math.abs(f(length - 1e-6) - f(0))).toBeLessThan(1e-3);
        expect(Math.abs(f(1e-6) - f(0))).toBeLessThan(1e-3);
        for (const s of [0, length / 3, length * 0.99]) expect(Math.abs(f(s))).toBeLessThanOrEqual(1);
      }),
    );
  });
  it.each(ids)('no seam in the output: the start point and the last piece move by matching amounts (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    const amount = 40;
    const out = applyRough(m, { amount, seed: 5 }, ctx);
    for (const [gi, g] of out.glyphs.entries()) {
      for (const [ci, c] of g.contours.entries()) {
        const a = points(subdivide(m.glyphs[gi].contours[ci], ctx.cap / 40));
        const b = points(c);
        const disp = (i: number) => ({ x: b[i].x - a[i].x, y: b[i].y - a[i].y });
        // Neighbouring pieces differ by at most the largest step seen along the contour, so the
        // first and last pieces (which meet at the start) must not differ more than that.
        const nodes = [0];
        let at = 0;
        for (const seg of subdivide(m.glyphs[gi].contours[ci], ctx.cap / 40).segments) {
          at += seg.kind === 'line' ? 1 : 3;
          if (at < b.length) nodes.push(at);
        }
        // Compare how far each piece moved (the noise value); the direction follows the outline's own corners.
        const step = (i: number, j: number) => Math.abs(Math.hypot(disp(i).x, disp(i).y) - Math.hypot(disp(j).x, disp(j).y));
        let maxStep = 0;
        for (let k = 1; k < nodes.length; k++) maxStep = Math.max(maxStep, step(nodes[k - 1], nodes[k]));
        const seam = step(nodes[nodes.length - 1], nodes[0]);
        expect(seam, `${g.char} contour ${ci}`).toBeLessThanOrEqual(maxStep + 1e-9);
      }
    }
  });
});
