import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { flatten } from '../geometry';
import { loadFont } from '../load';
import type { FontModel, GlyphModel, Point } from '../types';
import type { StageContext } from './context';
import { measureZones } from './metrics';
import { DEFAULT_STYLE, type Style } from './style';
import { tagModel } from './tags';
import { applyWarp } from './warp';
import { applyPlacement } from './placement';

const models = new Map<string, FontModel>();
const ctxOf = (m: FontModel): StageContext => {
  const h = m.glyphs.find((g) => g.char === 'H') as GlyphModel;
  const ys = h.contours.flatMap((c) => flatten(c, 16).map((p) => p.y));
  return { cap: Math.max(...ys), zones: measureZones(m), scale: m.metrics.unitsPerEm / 1000 };
};
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, tagModel(loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id)));
  }
});
const shape = (p: Partial<Style['shape']>): Style['shape'] => ({ ...DEFAULT_STYLE.shape, ...p });
const all = [...STARTER_FONTS];

describe('Warp and Placement stages', () => {
  it.each(all.map((f) => f.id))('defaults return the input object (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    expect(applyWarp(m, DEFAULT_STYLE.shape, ctx)).toBe(m);
    expect(applyPlacement(m, DEFAULT_STYLE.shape, ctx)).toBe(m);
    expect(applyWarp(m, shape({ waveLength: 3 }), ctx)).toBe(m);
  });

  it.each(all.map((f) => f.id))('advance widths are whole and not negative (%s)', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    for (const s of [shape({ width: 73 }), shape({ width: 50, gap: -150 }), shape({ width: 137, gap: 333, bounce: 200 }), shape({ gap: -150 })]) {
      const out = applyPlacement(applyWarp(m, s, ctx), s, ctx);
      for (const g of out.glyphs) {
        expect(Number.isInteger(g.advanceWidth)).toBe(true);
        expect(g.advanceWidth).toBeGreaterThanOrEqual(0);
      }
    }
  });

  const lineOf = (m: FontModel, ch: string): Point[] => {
    const g = m.glyphs.find((x) => x.char === ch) as GlyphModel;
    return flatten(g.contours[0], 8);
  };

  it('wave and curve bend a straight edge', () => {
    const m = models.get('poppins') as FontModel;
    const ctx = ctxOf(m);
    const before = m.glyphs.find((g) => g.char === 'I') as GlyphModel;
    const waved = applyWarp(m, shape({ wave: 80 }), ctx);
    const left = (mm: FontModel): number[] => lineOf(mm, 'I').filter((p) => p.x < before.advanceWidth / 2).map((p) => p.x);
    const spread = (v: number[]): number => Math.max(...v) - Math.min(...v);
    expect(spread(left(waved))).toBeGreaterThan(spread(left(m)) + 5);
    const curved = applyWarp(m, shape({ curve: 200 }), ctx);
    const ys = (mm: FontModel): number[] => lineOf(mm, 'I').map((p) => p.y);
    expect(Math.max(...ys(curved))).toBeGreaterThan(Math.max(...ys(m)) + 5);
    // the side stem has more points after bending, so it is no longer one line
    expect(lineOf(waved, 'I').length).toBeGreaterThan(lineOf(m, 'I').length);
  });
});
