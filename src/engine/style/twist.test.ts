import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { loadFont } from '../load';
import type { Contour, FontModel, Point } from '../types';
import { subdivide } from './contour-ops';
import { capHeight, measureZones } from './metrics';
import { STYLE_RANGES } from './style';
import { applyTwist } from './twist';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id));
  }
});
const ids = STARTER_FONTS.map((f) => f.id);
const ctxOf = (m: FontModel) => ({ cap: capHeight(m), zones: measureZones(m), scale: m.metrics.unitsPerEm / 1000 });
const R = STYLE_RANGES.effects.twist.angle;
const angleArb = fc.double({ min: R.min, max: R.max, noNaN: true }).map((n) => n + 0);

// Every on-curve and handle point, without a closing line back to the start.
const points = (k: Contour): Point[] => {
  const all = [k.start, ...k.segments.flatMap((s) => (s.kind === 'line' ? [s.to] : [s.c1, s.c2, s.to]))];
  const last = all[all.length - 1];
  return all.length > 1 && last.x === k.start.x && last.y === k.start.y ? all.slice(0, -1) : all;
};

describe('applyTwist', () => {
  it.each(ids)('P1: angle 0 returns its input object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyTwist(m, { angle: 0 }, ctxOf(m))).toBe(m);
  });

  it.each(ids)('P5: the same twist twice gives identical output (%s)', (id) => {
    const m = models.get(id) as FontModel;
    fc.assert(
      fc.property(angleArb, (angle) => {
        expect(applyTwist(m, { angle }, ctxOf(m))).toEqual(applyTwist(m, { angle }, ctxOf(m)));
      }),
      { numRuns: 8 },
    );
  });

  it.each(ids)('twist leaves points on or below the baseline unchanged and keeps coordinates finite (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    fc.assert(
      fc.property(angleArb, (angle) => {
        if (angle === 0) return; // angle 0 returns the input uncut (P1)
        const out = applyTwist(m, { angle }, ctx);
        out.glyphs.forEach((g, gi) => {
          g.contours.forEach((c, ci) => {
            const a = points(subdivide(m.glyphs[gi].contours[ci], ctx.cap / 16));
            const b = points(c);
            expect(b.length).toBe(a.length);
            b.forEach((p, i) => {
              expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
              if (a[i].y <= 0) {
                expect(p.x).toBe(a[i].x);
                expect(p.y).toBe(a[i].y);
              }
            });
          });
        });
      }),
      { numRuns: 6 },
    );
  }, 120_000);

  it.each(ids)('straight edges bend: cut points on the longest straight edge move off its line at 60 degrees (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    // Longest line segment in the starter font (a stem, or the nearest thing the font has to one).
    let best: { gi: number; p: Point; q: Point } | null = null;
    m.glyphs.forEach((g, gi) => {
      for (const c of g.contours) {
        let cur = c.start;
        for (const s of c.segments) {
          if (s.kind === 'line' && (!best || Math.hypot(s.to.x - cur.x, s.to.y - cur.y) > Math.hypot(best.q.x - best.p.x, best.q.y - best.p.y))) {
            best = { gi, p: cur, q: s.to };
          }
          cur = s.to;
        }
      }
    });
    const e = best as unknown as { gi: number; p: Point; q: Point };
    expect(e, 'the font has straight edges').not.toBeNull();
    expect(Math.hypot(e.q.x - e.p.x, e.q.y - e.p.y)).toBeGreaterThan((ctx.cap / 16) * 2); // long enough to be cut
    const near = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 0.5;
    const before = m.glyphs[e.gi].contours.flatMap((c) => points(subdivide(c, ctx.cap / 16)));
    const after = applyTwist(m, { angle: 60 }, ctx).glyphs[e.gi].contours.flatMap(points);
    expect(after.length).toBe(before.length);
    const i0 = before.findIndex((p) => near(p, e.p));
    const i1 = before.findIndex((p, i) => i > i0 && near(p, e.q));
    const idx = i0 >= 0 && i1 > i0 + 2 ? Array.from({ length: i1 - i0 + 1 }, (_, k) => i0 + k) : [];
    expect(idx.length, 'the edge was cut into pieces').toBeGreaterThanOrEqual(4);
    const p = after[idx[0]];
    const z = after[idx[idx.length - 1]];
    const chord = Math.hypot(z.x - p.x, z.y - p.y);
    const off = Math.max(...idx.map((i) => Math.abs((z.x - p.x) * (p.y - after[i].y) - (p.x - after[i].x) * (z.y - p.y)) / chord));
    expect(off).toBeGreaterThan(1);
  });
});
