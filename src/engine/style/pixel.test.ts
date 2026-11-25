import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { CAPITALS } from '../charset';
import { flatten, signedArea } from '../geometry';
import { loadFont } from '../load';
import type { FontModel } from '../types';
import { capHeight, measureZones } from './metrics';
import { PIXEL_MAX_BY_STARTER, applyPixel, pixelMaxFor } from './pixel';
import { STYLE_RANGES } from './style';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id, CAPITALS)); // capitals only until task 6 of spec 6 (Pixel maximums)
  }
});
const ids = STARTER_FONTS.map((f) => f.id);
const ctxOf = (m: FontModel) => ({ cap: capHeight(m), zones: measureZones(m), scale: m.metrics.unitsPerEm / 1000 });
const gridArb = fc.integer({ min: STYLE_RANGES.effects.pixel.grid.min, max: STYLE_RANGES.effects.pixel.grid.max });

describe('applyPixel', () => {
  it.each(ids)('P1: grid 0 returns its input object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyPixel(m, { grid: 0 }, ctxOf(m))).toBe(m);
  });

  it.each(ids)('P7: every point lies on the grid, and the result is repeatable (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    fc.assert(
      fc.property(gridArb, (grid) => {
        const g = Math.min(grid, pixelMaxFor(id)) * ctx.scale; // the grid actually used on this font
        const out = applyPixel(m, { grid }, ctx);
        expect(applyPixel(m, { grid }, ctx)).toEqual(out);
        for (const gl of out.glyphs) {
          expect(gl.advanceWidth).toBe(m.glyphs[out.glyphs.indexOf(gl)].advanceWidth);
          for (const c of gl.contours) {
            for (const p of flatten(c)) {
              expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
              expect(Math.abs(p.x / g - Math.round(p.x / g))).toBeLessThan(1e-9);
              expect(Math.abs(p.y / g - Math.round(p.y / g))).toBeLessThan(1e-9);
            }
          }
        }
      }),
      { numRuns: 8 },
    );
  });

  it.each(ids)('no zero-length pieces or zero-area contours, only lines, and no flipped contours (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    for (const grid of [10, 35, 80]) {
      const g = grid * ctx.scale;
      const out = applyPixel(m, { grid }, ctx);
      out.glyphs.forEach((gl, gi) => {
        if (m.glyphs[gi].contours.length === 0) return; // e.g. space
        expect(gl.contours.length, `${gl.char} keeps ink at grid ${grid}`).toBeGreaterThan(0);
        for (const c of gl.contours) {
          let cur = c.start;
          for (const s of c.segments) {
            expect(s.kind).toBe('line');
            expect(Math.hypot(s.to.x - cur.x, s.to.y - cur.y)).toBeGreaterThan(0);
            cur = s.to;
          }
          expect(Math.abs(signedArea(flatten(c)))).toBeGreaterThan(1e-9 * g * g);
        }
        // Winding is kept: outer contours stay clockwise, holes stay counter-clockwise, so total ink is positive.
        const before = m.glyphs[gi].contours.map((c) => Math.sign(signedArea(flatten(c)))).sort();
        const after = gl.contours.map((c) => Math.sign(signedArea(flatten(c))));
        // Each sign can only lose contours (dropped ones), never gain: a hole must not turn into an outer contour or the reverse.
        expect(after.filter((s) => s < 0).length).toBeGreaterThan(0);
        expect(after.filter((s) => s < 0).length).toBeLessThanOrEqual(before.filter((s) => s < 0).length);
        expect(after.filter((s) => s > 0).length).toBeLessThanOrEqual(before.filter((s) => s > 0).length);
        // The biggest contour is the outer edge and stays clockwise.
        const areas = gl.contours.map((c) => signedArea(flatten(c)));
        expect(areas[areas.map(Math.abs).indexOf(Math.max(...areas.map(Math.abs)))]).toBeLessThan(0);
      });
    }
  });

  it.each(ids)("no letter A-Z goes blank at any whole grid up to the font's own maximum (%s)", (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    expect(pixelMaxFor(id)).toBeLessThanOrEqual(STYLE_RANGES.effects.pixel.grid.max);
    for (let grid = STYLE_RANGES.effects.pixel.grid.min; grid <= pixelMaxFor(id); grid++) {
      const out = applyPixel(m, { grid }, ctx);
      const blank = out.glyphs.filter((g, i) => m.glyphs[i].contours.length > 0 && g.contours.length === 0).map((g) => g.char);
      expect(blank, `grid ${grid}`).toEqual([]);
    }
  });

  it("clamps the grid to the font's own maximum, so a style at 120 is safe on every font", () => {
    for (const id of Object.keys(PIXEL_MAX_BY_STARTER)) {
      const m = models.get(id) as FontModel;
      const ctx = ctxOf(m);
      expect(applyPixel(m, { grid: STYLE_RANGES.effects.pixel.grid.max }, ctx)).toEqual(applyPixel(m, { grid: pixelMaxFor(id) }, ctx));
    }
    // Every catalog font either has a measured lower maximum or is safe at the global maximum (checked above).
    for (const id of Object.keys(PIXEL_MAX_BY_STARTER)) expect(ids).toContain(id);
  });

  it('drops a contour that snapping would turn inside out, and one that collapses to nothing', () => {
    const m = models.get(ids[0]) as FontModel;
    const ctx = { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 };
    const sliver = { start: { x: 1, y: 1 }, segments: [{ kind: 'line' as const, to: { x: 1, y: 3 } }, { kind: 'line' as const, to: { x: 2, y: 3 } }] };
    const square = { start: { x: 0, y: 0 }, segments: [{ kind: 'line' as const, to: { x: 0, y: 100 } }, { kind: 'line' as const, to: { x: 100, y: 100 } }, { kind: 'line' as const, to: { x: 100, y: 0 } }] };
    const glyph = { ...m.glyphs[0], contours: [square, sliver] };
    const out = applyPixel({ ...m, glyphs: [glyph] }, { grid: 50 }, ctx);
    expect(out.glyphs[0].contours).toHaveLength(1);
    expect(out.glyphs[0].contours[0].segments).toHaveLength(3);
  });
  it('drops a contour whose snapped version has the opposite winding (not merely zero area)', () => {
    const m = models.get(ids[0]) as FontModel;
    const ctx = { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 };
    const line = (x: number, y: number) => ({ kind: 'line' as const, to: { x, y } });
    const square = { start: { x: 0, y: 0 }, segments: [line(0, 100), line(100, 100), line(100, 0)] };
    // Clockwise (area -400) as drawn; at grid 50 it becomes (0,0),(50,0),(100,50): counter-clockwise, area 2500.
    const flipper = { start: { x: 0, y: 0 }, segments: [line(50, 24), line(100, 40)] };
    const glyph = { ...m.glyphs[0], contours: [square, flipper] };
    expect(signedArea(flatten(flipper))).toBeLessThan(0);
    const out = applyPixel({ ...m, glyphs: [glyph] }, { grid: 50 }, ctx);
    expect(out.glyphs[0].contours).toHaveLength(1);
    expect(signedArea(flatten(out.glyphs[0].contours[0]))).toBeLessThan(0);
  });
});
