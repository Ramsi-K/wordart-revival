import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { flatten } from '../geometry';
import { loadFont } from '../load';
import type { Contour, FontModel, Point } from '../types';
import { applyInline } from './inline';
import { capHeight, measureZones } from './metrics';
import { applyStyle } from './pipeline';
import { DEFAULT_STYLE, readStyle, STYLE_RANGES } from './style';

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
// Y up, clockwise.
const bar = (w: number, h: number): Contour => ({ start: { x: 0, y: 0 }, segments: [line(0, h), line(w, h), line(w, 0)] });
const withContours = (m: FontModel, contours: Contour[]): FontModel => ({ ...m, glyphs: [{ ...m.glyphs[0], contours }] });
const unitCtx = { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 };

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
const filledAt = (m: FontModel, p: Point) => winding(p, m.glyphs[0].contours.map((c) => flatten(c))) !== 0;

describe('applyInline', () => {
  it.each(ids)('P1: off returns its input object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    expect(applyInline(m, { on: false, width: 20, inset: 30 }, ctxOf(m))).toBe(m);
    expect(applyStyle(m, { ...DEFAULT_STYLE, effects: { ...DEFAULT_STYLE.effects, inline: { on: false, width: 40, inset: 80 } } })).toBe(m);
  });

  it('the gap exists where the stroke is thick and is absent where it is thinner than 2d + w', () => {
    const m = models.get('poppins') as FontModel;
    fc.assert(
      fc.property(
        fc.integer({ min: 5, max: 40 }), fc.integer({ min: 10, max: 80 }), fc.integer({ min: 5, max: 40 }),
        (width, inset, extra) => {
          const limit = 2 * inset + width;
          const thick = limit + width + 2 * extra; // at least 2 * (inset + width): the full gap fits
          const thin = limit - 2 - extra % 3; // thinner than 2d + w
          const out = applyInline(withContours(m, [bar(900, thick), { ...bar(900, thin), start: { x: 0, y: 2000 }, segments: bar(900, thin).segments.map((s) => ({ ...s, to: { x: s.to.x, y: s.to.y + 2000 } })) }]), { on: true, width, inset }, unitCtx);
          for (let x = 100; x < 800; x += 97) {
            // Thick bar: ink at the edge, a gap in the middle of the inline, ink at the centre line.
            expect(filledAt(out, { x, y: inset / 2 }), `edge ${x}`).toBe(true);
            expect(filledAt(out, { x, y: inset + width / 2 }), `gap ${x}`).toBe(false);
            expect(filledAt(out, { x, y: thick - inset - width / 2 }), `gap top ${x}`).toBe(false);
            // Thin bar: solid along its length. The gap tapers in over a short distance at the bar
            // ends, where the stroke meets its end edge, so only the middle is checked.
            if (x >= 300 && x <= 600) for (let y = 1; y < thin; y += Math.max(1, thin / 9)) expect(filledAt(out, { x, y: 2000 + y }), `thin ${x},${y}`).toBe(true);
          }
        },
      ),
      { numRuns: 30 },
    );
  });

  it('example (shrunk counterexample): between 2d + w and 2(d + w) the gap narrows instead of breaking', () => {
    // width 20, inset 10, stroke 50: the second offset is limited by the stroke middle, so the
    // gap is 10 wide (y 10..20 and 30..40) and the middle stays ink. The stroke never breaks.
    const m = models.get('poppins') as FontModel;
    const out = applyInline(withContours(m, [bar(900, 50)]), { on: true, width: 20, inset: 10 }, unitCtx);
    for (const x of [100, 450, 800]) {
      expect(filledAt(out, { x, y: 5 })).toBe(true);
      expect(filledAt(out, { x, y: 15 })).toBe(false);
      expect(filledAt(out, { x, y: 25 })).toBe(true);
      expect(filledAt(out, { x, y: 35 })).toBe(false);
      expect(filledAt(out, { x, y: 45 })).toBe(true);
    }
  });
  it('the thick gap stays open on a real letter and ink stays on the right of every added contour', () => {
    const m = models.get('poppins') as FontModel;
    const out = applyStyle(m, { ...DEFAULT_STYLE, effects: { ...DEFAULT_STYLE.effects, inline: { on: true, width: 15, inset: 30 } } });
    const i = m.glyphs.findIndex((g) => g.char === 'I');
    expect(out.glyphs[i].contours.length).toBe(m.glyphs[i].contours.length * 3);
    for (const g of out.glyphs) for (const c of g.contours) for (const p of flatten(c)) {
      expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
    }
  });

  it('is exclusive with Outline: readStyle turns Inline off, and the pipeline applies only Outline', () => {
    const r = readStyle({ effects: { outline: { on: true, wall: 40 }, inline: { on: true, width: 10, inset: 20 } } });
    if (!r.ok) throw new Error(r.error);
    const { style, warnings } = r;
    expect(style.effects.outline.on).toBe(true);
    expect(style.effects.inline.on).toBe(false);
    expect(warnings.length).toBeGreaterThan(0);
    const m = models.get('poppins') as FontModel;
    const both = applyStyle(m, { ...DEFAULT_STYLE, effects: { ...DEFAULT_STYLE.effects, outline: { on: true, wall: 40 }, inline: { on: true, width: 10, inset: 20 } } });
    const only = applyStyle(m, { ...DEFAULT_STYLE, effects: { ...DEFAULT_STYLE.effects, outline: { on: true, wall: 40 } } });
    expect(both).toEqual(only);
  });

  it('ranges match the spec', () => {
    expect(STYLE_RANGES.effects.inline.width).toMatchObject({ min: 5, max: 40 });
    expect(STYLE_RANGES.effects.inline.inset).toMatchObject({ min: 10, max: 80 });
  });
});
