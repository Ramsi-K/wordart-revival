import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import * as opentype from 'opentype.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { exportFont } from '../export';
import { flatten, signedArea } from '../geometry';
import { loadFont } from '../load';
import { makePostScriptName } from '../naming';
import type { Contour, FontModel, Point } from '../types';
import { capHeight, measureZones } from './metrics';
import { applyOutline } from './outline';
import { applyStyle } from './pipeline';
import { DEFAULT_STYLE, STYLE_RANGES } from './style';
const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id));
  }
});
const ids = STARTER_FONTS.map((f) => f.id);
const ctxOf = (m: FontModel) => ({ cap: capHeight(m), zones: measureZones(m), scale: m.metrics.unitsPerEm / 1000 });
const W = STYLE_RANGES.effects.outline.wall;
const line = (x: number, y: number) => ({ kind: 'line' as const, to: { x, y } });
// Y up. Clockwise outer rectangle, counter-clockwise hole.
const outerRect = (w: number, h: number): Contour => ({ start: { x: 0, y: 0 }, segments: [line(0, h), line(w, h), line(w, 0)] });
const holeRect = (x0: number, y0: number, x1: number, y1: number): Contour => ({
  start: { x: x0, y: y0 }, segments: [line(x1, y0), line(x1, y1), line(x0, y1)],
});
const withContours = (m: FontModel, contours: Contour[]): FontModel => ({ ...m, glyphs: [{ ...m.glyphs[0], contours }] });
const unitCtx = { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 };

function distToPolyline(p: Point, pts: Point[]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    const u = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    best = Math.min(best, Math.hypot(p.x - (a.x + u * dx), p.y - (a.y + u * dy)));
  }
  return best;
}
/** Nonzero winding number of a point over several polygons. */
function winding(p: Point, polys: Point[][]): number {
  let w = 0;
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if (a.y <= p.y) {
        if (b.y > p.y && (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y) > 0) w++;
      } else if (b.y <= p.y && (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y) < 0) w--;
    }
  }
  return w;
}

describe('applyOutline', () => {
  it.each(ids)('P1: off returns its input object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyOutline(m, { on: false, wall: 40 }, ctxOf(m))).toBe(m);
    expect(applyStyle(m, { ...DEFAULT_STYLE, effects: { ...DEFAULT_STYLE.effects, outline: { on: false, wall: 90 } } })).toBe(m);
  });

  it('P9: the band is the wall thickness where the stroke is thick enough (letter with a hole)', () => {
    const m = models.get('poppins') as FontModel;
    fc.assert(
      fc.property(fc.integer({ min: W.min, max: 70 }), fc.integer({ min: 150, max: 250 }), (wall, stroke) => {
        const outer = outerRect(600, 800);
        const hole = holeRect(stroke, stroke, 600 - stroke, 800 - stroke);
        const out = applyOutline(withContours(m, [outer, hole]), { on: true, wall }, unitCtx);
        const cs = out.glyphs[0].contours;
        expect(cs.length).toBe(4);
        const inner = cs.slice(2);
        const innerPolys = inner.map((c) => flatten(c));
        // Reversed inner contours: ink stays on the right of every contour.
        expect(signedArea(innerPolys[0])).toBeGreaterThan(0);
        expect(signedArea(innerPolys[1])).toBeLessThan(0);
        for (const c of [outer, hole]) {
          const pts = flatten(c);
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i], b = pts[(i + 1) % pts.length];
            for (const u of [0.3, 0.5, 0.7]) {
              const p = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
              expect(Math.abs(Math.min(...innerPolys.map((q) => distToPolyline(p, q))) - wall)).toBeLessThanOrEqual(1);
            }
          }
        }
      }),
      { numRuns: 25 },
    );
  });

  it('thin strokes stay solid: no slivers where the stroke is thinner than two walls', () => {
    const m = models.get('poppins') as FontModel;
    const wall = 40;
    const bar = outerRect(900, 2 * wall - 20); // thinner than two walls
    const out = applyOutline(withContours(m, [bar]), { on: true, wall }, unitCtx);
    const polys = out.glyphs[0].contours.map((c) => flatten(c));
    expect(Math.abs(signedArea(polys[1]))).toBeLessThan(1); // the inner shape has no width
    for (let x = 5; x < 900; x += 40) for (let y = 3; y < bar.segments[0].to.y; y += 8) {
      expect(winding({ x, y }, polys), `(${x},${y})`).not.toBe(0);
    }
  });

  it('follows the thickened shape: outline of a thickened letter equals the thickened letter plus its band', () => {
    const m = models.get('poppins') as FontModel;
    const thick = { ...DEFAULT_STYLE, thickness: { ...DEFAULT_STYLE.thickness, vertical: 60 } };
    const a = applyStyle(m, thick);
    const b = applyStyle(m, { ...thick, effects: { ...DEFAULT_STYLE.effects, outline: { on: true, wall: 30 } } });
    const ia = a.glyphs.findIndex((g) => g.char === 'I');
    const outer = a.glyphs[ia].contours;
    const got = b.glyphs[ia].contours;
    expect(got.length).toBe(outer.length * 2);
    expect(got.slice(0, outer.length)).toEqual(outer);
    // The inner shape lies inside the thickened outer shape.
    const outerPolys = outer.map((c) => flatten(c));
    for (const c of got.slice(outer.length)) for (const p of flatten(c)) expect(winding(p, outerPolys)).not.toBe(0);
  });

  it.each(ids)('exported O renders hollow: wall of ink at the edge, empty in the middle of thick strokes (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const wall = 30;
    const out = applyStyle(m, { ...DEFAULT_STYLE, effects: { ...DEFAULT_STYLE.effects, outline: { on: true, wall } } });
    const names = { familyName: 'Outline Test', postScriptName: makePostScriptName('Outline Test') };
    const font = opentype.parse(exportFont(out, names, STARTER_FONTS.find((f) => f.id === id) as (typeof STARTER_FONTS)[number]));
    const upm = m.metrics.unitsPerEm;
    const scale = upm / 1000;
    const glyph = font.glyphs.get(font.charToGlyphIndex('O'));
    // opentype.js keeps parsed paths y-down; flip when the path extent says so.
    const bb = glyph.getBoundingBox();
    const ys = glyph.path.commands.map((c) => c.y).filter((y): y is number => y !== undefined);
    const flip = Math.abs(Math.min(...ys) + bb.y2) < 1 ? -1 : 1;
    const polys: Point[][] = [];
    let cur: Point[] = [];
    let last = { x: 0, y: 0 };
    for (const raw of glyph.path.commands) {
      const c = { type: raw.type, x: raw.x ?? 0, y: raw.y ?? 0, x1: raw.x1 ?? 0, y1: raw.y1 ?? 0, x2: raw.x2 ?? 0, y2: raw.y2 ?? 0 };
      const pt = (x: number, y: number): Point => ({ x, y: flip * y });
      if (c.type === 'M') { cur = [pt(c.x, c.y)]; last = { x: c.x, y: c.y }; }
      else if (c.type === 'L') { cur.push(pt(c.x, c.y)); last = { x: c.x, y: c.y }; }
      else if (c.type === 'C') {
        for (let i = 1; i <= 12; i++) {
          const t = i / 12, u = 1 - t;
          cur.push(pt(
            u * u * u * last.x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x,
            u * u * u * last.y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y,
          ));
        }
        last = { x: c.x, y: c.y };
      } else if (c.type === 'Z') polys.push(cur);
    }
    const orig = (m.glyphs.find((g) => g.char === 'O') as FontModel['glyphs'][number]).contours.map((c) => flatten(c));
    let band = 0, bandFilled = 0, middle = 0;
    for (let x = -upm * 0.1; x < upm; x += 9) for (let y = -upm * 0.3; y < upm; y += 9) {
      const p = { x, y };
      if (winding(p, orig) === 0) continue;
      const d = Math.min(...orig.map((q) => distToPolyline(p, q)));
      const filled = winding(p, polys) !== 0;
      // Only the outer half of the wall is checked, and 90% of it must be ink: where a
      // hairline meets a thick stroke the inner edge tapers (thickness is smoothed
      // along the contour), so a few samples there are cut out early.
      if (d > 3 && d < (wall * scale) / 2) { band++; if (filled) bandFilled++; }
      if (d > wall * scale + 4) { middle++; expect(filled, `${id} middle (${x},${y}) d=${d}`).toBe(false); }
    }
    expect(band).toBeGreaterThan(50);
    expect(bandFilled / band, id).toBeGreaterThan(0.9);
    expect(middle).toBeGreaterThan(0);
  });
});
