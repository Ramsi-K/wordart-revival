// Font zones and Top/Bottom rule B (spec 6, task 3, R3).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { CAPITALS } from '../charset';
import type { GlyphModel } from '../types';
import { loadStarter, arbStyle } from './pipeline.props';
import { applyStyle } from './pipeline';
import { bodyTop, measureZones } from './metrics';
import { groupWeight, highlightEdges } from './stroke';
import { DEFAULT_STYLE } from './style';

// x-height as a share of cap height, from the pilot table in research.md (Day 5).
const PILOT_X_SHARE: Record<string, number> = {
  poppins: 0.79, bungee: 1.0, abrilfatface: 0.68, creepster: 0.98, sourcesans3: 0.74, zillaslab: 0.68,
};

describe('measureZones', () => {
  it.each(STARTER_FONTS.map((f) => f.id))('matches the pilot table (%s)', (id) => {
    const z = measureZones(loadStarter(id));
    expect(z.xHeight / z.cap).toBeCloseTo(PILOT_X_SHARE[id], 1);
    expect(Math.abs(z.xHeight / z.cap - PILOT_X_SHARE[id])).toBeLessThan(0.015);
    expect(z.ascender).toBeGreaterThanOrEqual(z.xHeight);
    expect(z.descender).toBeLessThanOrEqual(0);
  });
  it('Creepster has the values given in the pilot', () => {
    const z = measureZones(loadStarter('creepster'));
    expect(Math.round(z.xHeight)).toBe(750);
    expect(Math.round(z.cap)).toBe(763);
    expect(Math.round(z.descender)).toBe(-66);
  });
  it('Bungee lowercase is as tall as its capitals', () => {
    const z = measureZones(loadStarter('bungee'));
    expect(z.xHeight).toBeCloseTo(z.cap, 6);
  });
  it('bodyTop is the x-height for lowercase and the cap height for everything else', () => {
    const z = { cap: 700, xHeight: 500, ascender: 740, descender: -200 };
    for (const ch of 'abxyz') expect(bodyTop(ch, z)).toBe(500);
    for (const ch of 'AZ09.,;:!?\'"-()&@#') expect(bodyTop(ch, z)).toBe(700);
  });
});

describe('Top and Bottom weights on a lowercase glyph (rule B)', () => {
  const m = loadStarter('poppins');
  const z = measureZones(m);
  const body = bodyTop('b', z);
  const w = (g: 'top' | 'bottom', y: number) => groupWeight(g, { x: 0, y }, 'horizontal', false, body);
  it('Top is full at the x-height and the ascender, nothing at the baseline and the descender', () => {
    expect(w('top', z.xHeight)).toBe(1);
    expect(w('top', z.ascender)).toBe(1);
    expect(w('top', 0)).toBe(0);
    expect(w('top', z.descender)).toBe(0);
  });
  it('Bottom is full at the baseline and the descender, nothing at the x-height and the ascender', () => {
    expect(w('bottom', 0)).toBe(1);
    expect(w('bottom', z.descender)).toBe(1);
    expect(w('bottom', z.xHeight)).toBe(0);
    expect(w('bottom', z.ascender)).toBe(0);
  });
  it('capitals still use the cap height', () => {
    const cap = bodyTop('H', z);
    expect(cap).toBe(z.cap);
    expect(groupWeight('top', { x: 0, y: z.cap }, 'horizontal', false, cap)).toBe(1);
    expect(groupWeight('bottom', { x: 0, y: z.cap * 0.6 }, 'horizontal', false, cap)).toBe(0);
  });
  it('highlightEdges uses the glyph body: a lowercase top edge lights up at the x-height', () => {
    const x = m.glyphs.find((g) => g.char === 'x') as GlyphModel;
    const lit = highlightEdges(x, 'top', z);
    expect(lit.length).toBeGreaterThan(0);
    expect(Math.max(...lit.map((e) => e.w))).toBe(1);
    // With the cap height as the body, the same edges would be weaker.
    const asCap = highlightEdges({ ...x, char: 'X' }, 'top', z);
    expect(Math.max(...asCap.map((e) => e.w))).toBeLessThan(1);
  });
});

describe('P8: capitals unchanged by the lowercase, digits and symbols in the model', () => {
  const heavy = { ...DEFAULT_STYLE, thickness: { ...DEFAULT_STYLE.thickness, top: 120, bottom: -80 } };
  it.each(['poppins', 'abrilfatface'])('capitals match a capitals-only build, fixed style (%s)', (id) => {
    const full = loadStarter(id);
    const caps = { ...full, glyphs: full.glyphs.filter((g) => CAPITALS.includes(g.char)) };
    const a = applyStyle(full, heavy).glyphs.filter((g) => CAPITALS.includes(g.char));
    const b = applyStyle(caps, heavy).glyphs;
    expect(a).toEqual(b);
  });
  it.each(STARTER_FONTS.map((f) => f.id))('any style, capitals only equal the capitals of the full build (%s)', (id) => {
    const full = loadStarter(id);
    const caps = { ...full, glyphs: full.glyphs.filter((g) => CAPITALS.includes(g.char)) };
    fc.assert(
      fc.property(arbStyle, (style) => {
        const a = applyStyle(full, style).glyphs.filter((g) => CAPITALS.includes(g.char));
        expect(applyStyle(caps, style).glyphs).toEqual(a);
      }),
      { numRuns: 2 },
    );
  }, 600_000);
});
