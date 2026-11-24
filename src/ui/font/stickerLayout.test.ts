import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { loadFont } from '../../engine/load';
import type { FontModel } from '../../engine/types';
import { STARTER_FONTS } from '../../fonts/catalog';
import { layoutSticker } from './plainLayout';
import { layoutShaped, shapeLine } from './stickerLayout';
import { STICKER_SHAPES } from './stickerStyle';
import type { StickerShape } from './stickerStyle';
function starter(id: string): FontModel {
  const f = STARTER_FONTS.find((s) => s.id === id)!;
  const b = readFileSync(join(process.cwd(), 'public', 'fonts', id, f.file));
  return loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, id);
}
const bungee = starter('bungee');
const EPS = 1e-6;
const shapeArb = fc.constantFrom(...STICKER_SHAPES);
const textArb = fc
  .array(fc.stringMatching(/^[A-Z]{1,9}$/), { minLength: 1, maxLength: 7 })
  .map((w) => w.join(' '));
const boxArb = fc.record({ w: fc.integer({ min: 120, max: 1200 }), h: fc.integer({ min: 60, max: 700 }) });
describe('shapeLine (R9a.9)', () => {
  const advancesArb = fc.array(fc.integer({ min: 5, max: 120 }), { minLength: 1, maxLength: 20 });
  const metricsArb = fc.record({ size: fc.integer({ min: 8, max: 300 }), mid: fc.integer({ min: -150, max: 0 }) });
  it('property: every value is finite and letters keep reading order along the path', () => {
    fc.assert(
      fc.property(shapeArb, advancesArb, metricsArb, (shape, advances, m) => {
        const placed = shapeLine(shape, advances, m);
        expect(placed).toHaveLength(advances.length);
        for (const p of placed) for (const v of [p.x, p.y, p.angle, p.sx, p.sy, p.t]) expect(Number.isFinite(v)).toBe(true);
        for (let i = 1; i < placed.length; i++) {
          expect(placed[i].t).toBeGreaterThanOrEqual(placed[i - 1].t);
          if (shape === 'circle') expect(placed[i].angle).toBeGreaterThan(placed[i - 1].angle - EPS);
          else expect(placed[i].x).toBeGreaterThanOrEqual(placed[i - 1].x - EPS);
        }
        for (const p of placed) {
          expect(p.sx).toBeGreaterThan(0);
          expect(p.sy).toBeGreaterThan(0);
        }
      }),
      { numRuns: 300 },
    );
  });
  it('Straight puts the letters side by side on one baseline', () => {
    const placed = shapeLine('straight', [10, 20, 30], { size: 50, mid: -20 });
    expect(placed.map((p) => p.x)).toEqual([5, 20, 45]);
    expect(placed.every((p) => p.y === 0 && p.angle === 0 && p.sx === 1 && p.sy === 1)).toBe(true);
  });
});
describe('layoutShaped on a real font (R9a.1, R9a.9)', () => {
  it('property: Straight matches the plain text box layout', () => {
    fc.assert(
      fc.property(textArb, boxArb, (text, box) => {
        const plain = layoutSticker(bungee, text, box.w, box.h);
        const shaped = layoutShaped(bungee, text, box, 'straight');
        const k = plain.size / bungee.metrics.unitsPerEm;
        let n = 0;
        plain.lines.forEach((line, li) => {
          let pen = line.x;
          for (const g of line.glyphs) {
            const l = shaped.letters[n++];
            expect(l.line).toBe(li);
            expect(l.glyph).toBe(g);
            expect(l.x).toBeCloseTo(pen + (g.advanceWidth * k) / 2, 6);
            expect(l.y).toBeCloseTo(line.baseline, 6);
            expect(l.angle).toBe(0);
            expect(l.kx).toBeCloseTo(k, 9);
            expect(l.ky).toBeCloseTo(k, 9);
            pen += g.advanceWidth * k;
          }
        });
        expect(n).toBe(shaped.letters.length);
      }),
      { numRuns: 60 },
    );
  });
  it('property: every shape is finite, stays inside its box and its lines never overlap', () => {
    fc.assert(
      fc.property(shapeArb, textArb, boxArb, (shape, text, box) => {
        const l = layoutShaped(bungee, text, box, shape);
        for (const v of l.letters.flatMap((p) => [p.x, p.y, p.angle, p.kx, p.ky])) expect(Number.isFinite(v)).toBe(true);
        const tol = 1e-6 * Math.max(box.w, box.h) + 1e-6;
        const b = l.bounds;
        expect(b.x0).toBeGreaterThanOrEqual(-tol);
        expect(b.y0).toBeGreaterThanOrEqual(-tol);
        expect(b.x1).toBeLessThanOrEqual(box.w + tol);
        expect(b.y1).toBeLessThanOrEqual(box.h + tol);
        for (let i = 1; i < l.lineBounds.length; i++) {
          expect(l.lineBounds[i].y0).toBeGreaterThanOrEqual(l.lineBounds[i - 1].y1 - tol);
        }
      }),
      { numRuns: 150 },
    );
  });
  it('a sentence on several lines bends as one block: each line is shaped, lines are stacked in order', () => {
    const l = layoutShaped(bungee, 'MAKE SOME MISCHIEF TONIGHT', { w: 400, h: 400 }, 'archUp');
    expect(l.lineBounds.length).toBeGreaterThan(1);
    for (let i = 1; i < l.lineBounds.length; i++) expect(l.lineBounds[i].y0).toBeGreaterThanOrEqual(l.lineBounds[i - 1].y1 - 1e-6);
    expect(new Set(l.letters.map((p) => p.line)).size).toBe(l.lineBounds.length);
  });
  it('every shape lays out differently from Straight', () => {
    const base = layoutShaped(bungee, 'WORDART', { w: 800, h: 300 }, 'straight').letters.map((p) => [p.x, p.y, p.angle, p.kx, p.ky].join());
    const seen = new Set<string>([base.join('|')]);
    for (const s of STICKER_SHAPES.filter((x): x is Exclude<StickerShape, 'straight'> => x !== 'straight')) {
      const sig = layoutShaped(bungee, 'WORDART', { w: 800, h: 300 }, s).letters.map((p) => [p.x, p.y, p.angle, p.kx, p.ky].join()).join('|');
      expect(seen.has(sig), s).toBe(false);
      seen.add(sig);
    }
  });
  it('Circle puts the whole text on one ring, even when it wraps onto several lines (Ramsi, Day 4)', () => {
    const l = layoutShaped(bungee, 'COSMIC CANDY', { w: 220, h: 90 }, 'circle');
    expect(new Set(l.letters.map((p) => p.line))).toEqual(new Set([0]));
    expect(l.lineBounds.length).toBe(1);
  });
  it('Wave and Double Wave keep letters upright', () => {
    for (const shape of ['wave', 'doubleWave'] as const) {
      const l = layoutShaped(bungee, 'PHANTOM WIRE', { w: 220, h: 90 }, shape);
      expect(l.letters.every((p) => p.angle === 0)).toBe(true);
    }
  });
  it('empty text gives an empty layout', () => {
    const l = layoutShaped(bungee, '', { w: 300, h: 100 }, 'circle');
    expect(l.letters).toEqual([]);
  });
});
