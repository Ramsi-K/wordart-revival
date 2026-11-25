import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { flatten, signedArea } from '../geometry';
import { loadFont } from '../load';
import type { Contour, FontModel, Point } from '../types';
import { applyFlip } from './flip';
import { capHeight, measureZones } from './metrics';
import { toEdges } from './contour-ops';
import { tagModel } from './tags';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, tagModel(loadFont(b.buffer.slice(b.byteOffset, b.byteLength + b.byteOffset) as ArrayBuffer, f.id)));
  }
});
const ids = STARTER_FONTS.map((f) => f.id);
const ctxOf = (m: FontModel) => ({ cap: capHeight(m), zones: measureZones(m), scale: m.metrics.unitsPerEm / 1000 });
const area = (c: Contour): number => signedArea(flatten(c, 8));
const sorted = (v: number[]) => [...v].sort((a, b) => a - b);

// Every on-curve point once, start first, without a final point repeating the start.
const nodes = (c: Contour): Point[] => {
  const all = [c.start, ...c.segments.map((s) => s.to)];
  const last = all[all.length - 1];
  return all.length > 1 && last.x === c.start.x && last.y === c.start.y ? all.slice(0, -1) : all;
};

describe('applyFlip', () => {
  it.each(ids)('P1: flip none returns its input object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyFlip(m, 'none', ctxOf(m))).toBe(m);
  });

  it.each(ids)('P6: flip twice is the identity within 1e-9, both kinds (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    for (const kind of ['mirror', 'upside'] as const) {
      const back = applyFlip(applyFlip(m, kind, ctx), kind, ctx);
      back.glyphs.forEach((g, gi) => {
        const orig = m.glyphs[gi];
        expect(g.advanceWidth).toBe(orig.advanceWidth);
        expect(g.contours.length).toBe(orig.contours.length);
        g.contours.forEach((c, ci) => {
          const o = orig.contours[ci];
          // The start point moves to the same place after two flips; compare every point.
          const a = nodes(c);
          const b = nodes(o);
          expect(a.length).toBe(b.length);
          a.forEach((p, i) => {
            expect(Math.abs(p.x - b[i].x)).toBeLessThan(1e-9);
            expect(Math.abs(p.y - b[i].y)).toBeLessThan(1e-9);
          });
          expect(c.segments.map((s) => s.kind)).toEqual(o.segments.map((s) => s.kind));
        });
      });
    }
  });

  it.each(ids)('winding convention kept: every contour keeps its area sign, nonzero area unchanged (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    for (const kind of ['mirror', 'upside'] as const) {
      const out = applyFlip(m, kind, ctx);
      out.glyphs.forEach((g, gi) => {
        g.contours.forEach((c, ci) => {
          const before = area(m.glyphs[gi].contours[ci]);
          const after = area(c);
          expect(Math.sign(after)).toBe(Math.sign(before));
          expect(Math.abs(after - before)).toBeLessThan(Math.max(1, Math.abs(before)) * 1e-9);
        });
      });
    }
  });

  it.each(ids)('mirror keeps advance widths and heights; upside keeps the baseline and cap line (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    const mirror = applyFlip(m, 'mirror', ctx);
    const upside = applyFlip(m, 'upside', ctx);
    m.glyphs.forEach((g, gi) => {
      expect(mirror.glyphs[gi].advanceWidth).toBe(g.advanceWidth);
      expect(upside.glyphs[gi].advanceWidth).toBe(g.advanceWidth);
      const ys = (x: FontModel) => sorted(x.glyphs[gi].contours.flatMap((c) => nodes(c).map((p) => p.y)));
      const y0 = ys(m);
      const ym = ys(mirror);
      y0.forEach((y, i) => expect(ym[i]).toBeCloseTo(y, 9));
      const lo = Math.min(...y0);
      const hi = Math.max(...y0);
      if (lo >= 0 && hi <= ctx.cap) {
        // Letters that sit between the baseline and the cap line stay there.
        const yu = ys(upside);
        expect(Math.min(...yu)).toBeGreaterThanOrEqual(-1e-9);
        expect(Math.max(...yu)).toBeLessThanOrEqual(ctx.cap + 1e-9);
      }
      if (g.contours.length > 0 && Math.abs(lo) < 1e-9 && Math.abs(hi - ctx.cap) < 1e-9) {
        // A letter that touches both lines still touches both after Upside down.
        const yu = ys(upside);
        expect(yu[0]).toBeCloseTo(0, 9);
        expect(yu[yu.length - 1]).toBeCloseTo(ctx.cap, 9);
      }
    });
    // The flat bottom of "H" becomes a flat bottom again (the baseline holds ink).
    const hi = m.glyphs.findIndex((g) => g.char === 'H');
    expect(hi).toBeGreaterThanOrEqual(0);
    const lowest = Math.min(...upside.glyphs[hi].contours.flatMap((c) => nodes(c).map((p) => p.y)));
    expect(Math.abs(lowest)).toBeLessThan(ctx.cap * 0.05);
  });

  it.each(ids)('mirror maps every x to advanceWidth - x, upside maps every y to cap - y (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    const mirror = applyFlip(m, 'mirror', ctx);
    const upside = applyFlip(m, 'upside', ctx);
    m.glyphs.forEach((g, gi) => {
      const xs = sorted(g.contours.flatMap((c) => nodes(c).map((p) => g.advanceWidth - p.x)));
      expect(sorted(mirror.glyphs[gi].contours.flatMap((c) => nodes(c).map((p) => p.x)))).toEqual(xs.map((x) => expect.closeTo(x, 9)));
      const ys = sorted(g.contours.flatMap((c) => nodes(c).map((p) => ctx.cap - p.y)));
      expect(sorted(upside.glyphs[gi].contours.flatMap((c) => nodes(c).map((p) => p.y)))).toEqual(ys.map((y) => expect.closeTo(y, 9)));
    });
  });

  it.each(ids)('tags are kept: the multiset of edge tags per contour is unchanged (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    // Edge view: the implied closing line counts as an edge (its tag is geometric).
    const tags = (c: Contour) => toEdges(c).map((e) => e.tag).sort();
    for (const kind of ['mirror', 'upside'] as const) {
      applyFlip(m, kind, ctx).glyphs.forEach((g, gi) =>
        g.contours.forEach((c, ci) => expect(tags(c)).toEqual(tags(m.glyphs[gi].contours[ci]))));
    }
  });

  it('property: any kind gives finite coordinates and the same glyph count', () => {
    const m = models.get(ids[0]) as FontModel;
    fc.assert(
      fc.property(fc.constantFrom('none', 'mirror', 'upside'), (kind) => {
        const out = applyFlip(m, kind, ctxOf(m));
        expect(out.glyphs.length).toBe(m.glyphs.length);
        for (const g of out.glyphs) for (const c of g.contours) for (const p of nodes(c)) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
      }),
      { numRuns: 10 },
    );
  });
});
