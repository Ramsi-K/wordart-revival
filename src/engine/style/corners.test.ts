import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { flatten } from '../geometry';
import { loadFont } from '../load';
import type { Contour, FontModel, Point } from '../types';
import { applyCorners } from './corners';
import { capHeight, measureZones } from './metrics';
import { STYLE_RANGES } from './style';
import type { TaggedSegment } from './tags';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id));
  }
});
const ids = STARTER_FONTS.map((f) => f.id);
const ctxOf = (m: FontModel) => ({ cap: capHeight(m), zones: measureZones(m), scale: m.metrics.unitsPerEm / 1000 });
const line = (x: number, y: number) => ({ kind: 'line' as const, to: { x, y } });
const rectangle = (w: number, h: number): Contour => ({ start: { x: 0, y: 0 }, segments: [line(0, h), line(w, h), line(w, 0)] });
const withContours = (m: FontModel, contours: Contour[]): FontModel => ({ ...m, glyphs: [{ ...m.glyphs[0], contours }] });

/** Number of proper crossings between non-adjacent pieces of one closed polygon. */
function crossings(pts: Point[]): number {
  const n = pts.length;
  const side = (a: Point, b: Point, c: Point) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  let count = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = pts[j], d = pts[(j + 1) % n];
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) count++;
    }
  }
  return count;
}

describe('applyCorners', () => {
  it.each(ids)('P1: radius 0 returns its input object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyCorners(m, { radius: 0 }, ctxOf(m))).toBe(m);
  });

  it.each(ids)('P8: rounding adds no self-crossings, keeps finite points and is repeatable (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    const radii = [STYLE_RANGES.effects.corners.radius.max, 1, 37];
    fc.assert(
      fc.property(fc.integer({ min: 1, max: STYLE_RANGES.effects.corners.radius.max }), (radius) => {
        for (const r of [radius, ...radii]) {
          const out = applyCorners(m, { radius: r }, ctx);
          expect(applyCorners(m, { radius: r }, ctx)).toEqual(out);
          out.glyphs.forEach((gl, gi) => {
            expect(gl.advanceWidth).toBe(m.glyphs[gi].advanceWidth);
            expect(gl.contours.length).toBe(m.glyphs[gi].contours.length);
            gl.contours.forEach((c, ci) => {
              const pts = flatten(c);
              for (const p of pts) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
              expect(crossings(pts), `${id} ${gl.char} contour ${ci} radius ${r}`).toBeLessThanOrEqual(crossings(flatten(m.glyphs[gi].contours[ci])));
            });
          });
        }
      }),
      { numRuns: 2 },
    );
  });

  it('smooth points stay unchanged: a contour with no sharp corner is returned as it was', () => {
    const m = models.get(ids[0]) as FontModel;
    const k = 0.5523 * 100;
    const cubic = (c1: Point, c2: Point, to: Point) => ({ kind: 'cubic' as const, c1, c2, to });
    const circle: Contour = {
      start: { x: 100, y: 0 },
      segments: [
        cubic({ x: 100, y: k }, { x: k, y: 100 }, { x: 0, y: 100 }),
        cubic({ x: -k, y: 100 }, { x: -100, y: k }, { x: -100, y: 0 }),
        cubic({ x: -100, y: -k }, { x: -k, y: -100 }, { x: 0, y: -100 }),
        cubic({ x: k, y: -100 }, { x: 100, y: -k }, { x: 100, y: 0 }),
      ],
    };
    const out = applyCorners(withContours(m, [circle]), { radius: 100 }, { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 });
    expect(out.glyphs[0].contours[0]).toBe(circle);
  });

  it('only the sharp corners of a mixed contour change: a 20 degree bend stays, a right angle is rounded', () => {
    const m = models.get(ids[0]) as FontModel;
    const bend = Math.tan((20 * Math.PI) / 180) * 200;
    // (0,0) up to (0,200), a 20 degree bend to (-bend,400), then a right angle to the right and back down.
    const shape: Contour = { start: { x: 0, y: 0 }, segments: [line(0, 200), line(-bend, 400), line(300, 400), line(300, 0)] };
    const out = applyCorners(withContours(m, [shape]), { radius: 20 }, { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 }).glyphs[0].contours[0];
    const pts = [out.start, ...out.segments.map((s) => s.to)];
    expect(pts.some((p) => p.x === 0 && p.y === 200)).toBe(true); // the 20 degree vertex is still there
    expect(pts.some((p) => p.x === -bend && p.y === 400)).toBe(false); // the 90 degree corner is gone
    expect(out.segments.some((s) => s.kind === 'cubic')).toBe(true);
  });

  it('a right angle with room becomes a quarter circle of the wanted radius', () => {
    const m = models.get(ids[0]) as FontModel;
    const out = applyCorners(withContours(m, [rectangle(500, 500)]), { radius: 50 }, { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 }).glyphs[0].contours[0];
    const pts = flatten(out, 64);
    // The corner (0,500) is replaced by an arc around (50,450): every arc point is 50 away from it.
    const arc = pts.filter((p) => p.x < 50 - 1e-6 && p.y > 450 + 1e-6);
    expect(arc.length).toBeGreaterThan(10);
    for (const p of arc) expect(Math.hypot(p.x - 50, p.y - 450)).toBeCloseTo(50, 0);
    expect(Math.min(...pts.map((p) => Math.hypot(p.x - 0, p.y - 500)))).toBeGreaterThan(14); // r(sqrt2 - 1) = 20.7 from the corner
  });

  it('arcs respect the 45% limit: the cut never goes past 45% of the shorter edge', () => {
    const m = models.get(ids[0]) as FontModel;
    // 20 wide: the wanted trim of 100 is limited to 9 on the short edges.
    const out = applyCorners(withContours(m, [rectangle(20, 400)]), { radius: 100 }, { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 }).glyphs[0].contours[0];
    const pts = [out.start, ...out.segments.map((s) => s.to)];
    const corner = { x: 0, y: 400 };
    const near = pts.filter((p) => Math.hypot(p.x - corner.x, p.y - corner.y) < 30);
    for (const p of near) expect(Math.hypot(p.x - corner.x, p.y - corner.y)).toBeGreaterThanOrEqual(9 - 1e-6);
    // The top edge keeps its middle 2 units, and nothing leaves the original box.
    const flat = flatten(out);
    for (const p of flat) {
      expect(p.x).toBeGreaterThanOrEqual(-1e-9);
      expect(p.x).toBeLessThanOrEqual(20 + 1e-9);
      expect(p.y).toBeGreaterThanOrEqual(-1e-9);
      expect(p.y).toBeLessThanOrEqual(400 + 1e-9);
    }
    expect(crossings(flat)).toBe(0);
  });

  it('new arcs carry the curves tag and trimmed edges keep their own tag', () => {
    const m = models.get(ids[0]) as FontModel;
    const tagged: Contour = {
      start: { x: 0, y: 0 },
      segments: [
        { kind: 'line', to: { x: 0, y: 100 }, tag: 'diagonal' },
        { kind: 'line', to: { x: 100, y: 100 }, tag: 'vertical' },
        { kind: 'line', to: { x: 100, y: 0 }, tag: 'horizontal' },
      ] as TaggedSegment[],
    };
    const out = applyCorners(withContours(m, [tagged]), { radius: 10 }, { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 }).glyphs[0].contours[0];
    const tags = out.segments.map((s) => (s as { tag?: string }).tag);
    expect(tags).toContain('curves');
    expect(tags).toContain('diagonal');
    expect(tags).toContain('vertical');
    expect(tags).toContain('horizontal');
  });
});
