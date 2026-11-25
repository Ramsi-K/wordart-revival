import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { CHARSET } from '../charset';
import { flatten, signedArea } from '../geometry';
import { loadFont } from '../load';
import type { FontModel } from '../types';
import { capHeight, measureZones } from './metrics';
import { PRESETS } from '../../ui/presets';
import { PIXEL_MAX_BY_STARTER, applyPixel, pixelMaxFor } from './pixel';
import { STYLE_RANGES } from './style';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id, CHARSET));
  }
});
const ids = STARTER_FONTS.map((f) => f.id);
const ctxOf = (m: FontModel) => ({ cap: capHeight(m), zones: measureZones(m), scale: m.metrics.unitsPerEm / 1000 });
/** True when every point of the glyph lies on the grid g (font units). */
const onGrid = (gl: FontModel['glyphs'][number], g: number): boolean =>
  gl.contours.every((c) => flatten(c).every((p) => Math.abs(p.x / g - Math.round(p.x / g)) < 1e-9 && Math.abs(p.y / g - Math.round(p.y / g)) < 1e-9));
/** A glyph uses the clamped grid, or a finer whole grid when a piece would have vanished (R5.4). */
const onSomeGrid = (gl: FontModel['glyphs'][number], requested: number, scale: number): boolean => {
  if (onGrid(gl, requested * scale)) return true;
  for (let k = Math.ceil(requested) - 1; k >= 1; k--) if (onGrid(gl, k * scale)) return true;
  return false;
};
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
        const requested = Math.min(grid, pixelMaxFor(id)); // the grid asked for on this font
        const out = applyPixel(m, { grid }, ctx);
        expect(applyPixel(m, { grid }, ctx)).toEqual(out);
        for (const gl of out.glyphs) {
          expect(gl.advanceWidth).toBe(m.glyphs[out.glyphs.indexOf(gl)].advanceWidth);
          for (const c of gl.contours) {
            for (const p of flatten(c)) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
          }
          expect(onSomeGrid(gl, requested, ctx.scale), `${gl.char} lies on a grid`).toBe(true);
        }
      }),
      { numRuns: 8 },
    );
  });

  it.each(ids)('no zero-length pieces or zero-area contours, only lines, and no flipped contours (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    for (const grid of [10, 35, 80]) {
      const g = ctx.scale; // the finest grid a character can fall back to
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

  it.each(ids)("no character and no piece of a character goes blank at any whole grid up to the font's own maximum (%s)", (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    expect(m.glyphs.filter((g) => g.contours.length > 0).length).toBe(CHARSET.length); // the space has no ink
    expect(pixelMaxFor(id)).toBeLessThanOrEqual(STYLE_RANGES.effects.pixel.grid.max);
    for (let grid = STYLE_RANGES.effects.pixel.grid.min; grid <= pixelMaxFor(id); grid++) {
      const out = applyPixel(m, { grid }, ctx);
      const lost = out.glyphs.filter((g, i) => g.contours.length !== m.glyphs[i].contours.length).map((g) => g.char);
      expect(lost, `grid ${grid}`).toEqual([]);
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

  it('a character with a piece that would collapse to nothing falls back to a finer grid that keeps it', () => {
    const m = models.get(ids[0]) as FontModel;
    const ctx = { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 };
    const sliver = { start: { x: 1, y: 1 }, segments: [{ kind: 'line' as const, to: { x: 1, y: 3 } }, { kind: 'line' as const, to: { x: 2, y: 3 } }] };
    const square = { start: { x: 0, y: 0 }, segments: [{ kind: 'line' as const, to: { x: 0, y: 100 } }, { kind: 'line' as const, to: { x: 100, y: 100 } }, { kind: 'line' as const, to: { x: 100, y: 0 } }] };
    const glyph = { ...m.glyphs[0], contours: [square, sliver] };
    const out = applyPixel({ ...m, glyphs: [glyph] }, { grid: 50 }, ctx);
    // The sliver would vanish at grid 50, so this character falls back to a finer grid that keeps both pieces.
    expect(out.glyphs[0].contours).toHaveLength(2);
    expect(onSomeGrid(out.glyphs[0], 49, 1)).toBe(true);
    expect(onGrid(out.glyphs[0], 50)).toBe(false);
  });
  it('a piece that would turn inside out also triggers the fallback, and the pieces stay clockwise', () => {
    const m = models.get(ids[0]) as FontModel;
    const ctx = { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 };
    const line = (x: number, y: number) => ({ kind: 'line' as const, to: { x, y } });
    const square = { start: { x: 0, y: 0 }, segments: [line(0, 100), line(100, 100), line(100, 0)] };
    // Clockwise (area -400) as drawn; at grid 50 it becomes (0,0),(50,0),(100,50): counter-clockwise, area 2500.
    const flipper = { start: { x: 0, y: 0 }, segments: [line(50, 24), line(100, 40)] };
    const glyph = { ...m.glyphs[0], contours: [square, flipper] };
    expect(signedArea(flatten(flipper))).toBeLessThan(0);
    const out = applyPixel({ ...m, glyphs: [glyph] }, { grid: 50 }, ctx);
    // Turning inside out counts as vanishing, so the character falls back to a finer grid and keeps both pieces, both clockwise.
    expect(out.glyphs[0].contours).toHaveLength(2);
    for (const c of out.glyphs[0].contours) expect(signedArea(flatten(c))).toBeLessThan(0);
  });
});
describe('pixel maximums (spec 6, R5)', () => {
  it('every starter font has its own maximum, within the slider range', () => {
    expect(Object.keys(PIXEL_MAX_BY_STARTER).sort()).toEqual([...ids].sort());
  });
  it.each(ids)('a and e keep the requested grid at the maximum, so the maximum alone handles pieces that only break apart (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    const out = applyPixel(m, { grid: pixelMaxFor(id) }, ctx);
    for (const ch of 'ae') {
      const gl = out.glyphs.find((g) => g.char === ch) as FontModel['glyphs'][number];
      expect(onGrid(gl, pixelMaxFor(id) * ctx.scale), ch).toBe(true);
    }
  });
  it('guard: no preset and no golden example uses a grid above its font maximum', () => {
    const goldenDir = join(process.cwd(), '.kiro', 'specs', 'style-engine', 'golden');
    const used: { name: string; starter: string; grid: number }[] = [];
    for (const name of readdirSync(goldenDir)) {
      let raw: string;
      try { raw = readFileSync(join(goldenDir, name, 'style.json'), 'utf8'); } catch { continue; }
      const st = JSON.parse(raw).style;
      used.push({ name: `golden ${name}`, starter: st.starter, grid: st.effects?.pixel?.grid ?? 0 });
    }
    for (const p of PRESETS) {
      const st = p.style as { effects?: { pixel?: { grid?: number } } };
      used.push({ name: `preset ${p.name}`, starter: p.starter, grid: st.effects?.pixel?.grid ?? 0 });
    }
    expect(used.length).toBeGreaterThanOrEqual(12);
    const over = used.filter((u) => u.grid > pixelMaxFor(u.starter)).map((u) => `${u.name}: grid ${u.grid} on ${u.starter}, maximum ${pixelMaxFor(u.starter)}`);
    expect(over).toEqual([]);
  });
});
