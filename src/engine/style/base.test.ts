import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { flatten, pointInPolygon, signedArea } from '../geometry';
import { loadFont } from '../load';
import type { FontModel, GlyphModel, Point } from '../types';
import { applyBase } from './base';
import type { StageContext } from './context';
import { measureZones } from './metrics';
import { DEFAULT_STYLE, ENVELOPE_IDS, HOLE_IDS, type EnvelopeId, type HoleId, type Style } from './style';
import { tagModel } from './tags';

const models = new Map<string, FontModel>();
const ctxOf = (m: FontModel): StageContext => {
  const h = m.glyphs.find((g) => g.char === 'H') as GlyphModel;
  const ys = h.contours.flatMap((c) => flatten(c, 16).map((p) => p.y));
  return { cap: Math.max(...ys), zones: measureZones(m), scale: m.metrics.unitsPerEm / 1000 };
};
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id));
  }
});
const base = (over: Partial<Style['base']>): Style['base'] => ({ ...DEFAULT_STYLE.base, ...over });
const SHAPES = HOLE_IDS.filter((h): h is Exclude<HoleId, 'none'> => h !== 'none');

function crosses(a: Point[], b: Point[]): boolean {
  const ccw = (p: Point, q: Point, r: Point) => (r.y - p.y) * (q.x - p.x) > (q.y - p.y) * (r.x - p.x);
  for (let i = 0; i < a.length; i++) {
    const a1 = a[i], a2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) {
      const b1 = b[j], b2 = b[(j + 1) % b.length];
      if (ccw(a1, b1, b2) !== ccw(a2, b1, b2) && ccw(a1, a2, b1) !== ccw(a1, a2, b2)) return true;
    }
  }
  return false;
}
function overlap(a: Point[], b: Point[]): boolean {
  return a.some((p) => pointInPolygon(p, b)) || b.some((p) => pointInPolygon(p, a)) || crosses(a, b);
}
/** Problems in one letter: a hole outside its letter or overlapping another hole. */
function holeProblems(g: GlyphModel): string[] {
  const polys = g.contours.map((c) => flatten(c, 16));
  const holes = polys.filter((p) => signedArea(p) > 0);
  const outers = polys.filter((p) => signedArea(p) <= 0);
  const out: string[] = [];
  holes.forEach((h, i) => {
    if (!outers.some((o) => h.every((p) => pointInPolygon(p, o)) && !crosses(h, o))) out.push(`hole ${i} leaves its letter`);
    holes.slice(i + 1).forEach((o, j) => {
      if (overlap(h, o)) out.push(`holes ${i} and ${i + 1 + j} overlap`);
    });
  });
  return out;
}
function problemsFor(id: string, hole: Exclude<HoleId, 'none'>, size: number): string[] {
  const m = models.get(id) as FontModel;
  const out = applyBase(tagModel(m), base({ hole, holeSize: size }), ctxOf(m));
  return out.glyphs.flatMap((g) => holeProblems(g).map((p) => `${id} ${hole} ${size}% ${g.char}: ${p}`));
}

describe('applyBase defaults', () => {
  it('returns the input object when envelope and hole are none', () => {
    const m = models.get('poppins') as FontModel;
    expect(applyBase(m, base({}), ctxOf(m))).toBe(m);
    expect(applyBase(m, base({ strength: 40, holeSize: 60 }), ctxOf(m))).toBe(m);
  });
  it('does not change the input model', () => {
    const m = models.get('poppins') as FontModel;
    const before = JSON.stringify(m);
    applyBase(m, base({ envelope: 'heart', hole: 'star', holeSize: 120 }), ctxOf(m));
    expect(JSON.stringify(m)).toBe(before);
  });
});

describe('P5: new holes stay inside their letter and never overlap', () => {
  it.each(STARTER_FONTS.map((f) => f.id))('%s: every shape at 30, 100 and 150%', (id) => {
    const problems = SHAPES.flatMap((s) => [30, 100, 150].flatMap((size) => problemsFor(id, s, size)));
    expect(problems).toEqual([]);
  });
  it('any font, shape and size 30-150', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...STARTER_FONTS.map((f) => f.id)),
        fc.constantFrom(...SHAPES),
        fc.integer({ min: 30, max: 150 }),
        (id, shape, size) => problemsFor(id, shape, size).length === 0,
      ),
      { numRuns: 60 },
    );
  });
  it('new holes run counter-clockwise (R2.8)', () => {
    const m = models.get('poppins') as FontModel;
    const out = applyBase(tagModel(m), base({ hole: 'star' }), ctxOf(m));
    const o = out.glyphs.find((g) => g.char === 'O') as GlyphModel;
    expect(o.contours.filter((c) => signedArea(flatten(c, 16)) > 0)).toHaveLength(1);
    expect(o.contours.filter((c) => signedArea(flatten(c, 16)) < 0)).toHaveLength(1);
  });
});

describe('B hole overlap regressions (R2.6)', () => {
  it.each([
    ['poppins', 'circle'],
    ['sourcesans3', 'circle'],
    ['zillaslab', 'diamond'],
  ] as const)('%s B with %s holes at 150% does not overlap', (id, shape) => {
    const m = models.get(id) as FontModel;
    const out = applyBase(tagModel(m), base({ hole: shape, holeSize: 150 }), ctxOf(m));
    const b = out.glyphs.find((g) => g.char === 'B') as GlyphModel;
    expect(b.contours.filter((c) => signedArea(flatten(c, 16)) > 0)).toHaveLength(2);
    expect(holeProblems(b)).toEqual([]);
  });
});
/** Ink area of a glyph: the net signed area (outer contours clockwise, holes counter-clockwise). */
const inkArea = (g: GlyphModel): number => -g.contours.reduce((a, c) => a + signedArea(flatten(c, 16)), 0);
describe('P9: shapes keep ink (option C)', () => {
  const ENVELOPES = ENVELOPE_IDS.filter((e): e is Exclude<EnvelopeId, 'none'> => e !== 'none');
  const STRENGTHS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  it.each(STARTER_FONTS.map((f) => f.id))('%s: every envelope, strength and character keeps at least 25% of its ink', (id) => {
    const m = models.get(id) as FontModel;
    const ctx = ctxOf(m);
    const tagged = tagModel(m);
    const bad: string[] = [];
    for (const envelope of ENVELOPES) {
      for (const strength of STRENGTHS) {
        const out = applyBase(tagged, base({ envelope, strength }), ctx);
        out.glyphs.forEach((g, i) => {
          const before = inkArea(tagged.glyphs[i]);
          if (before <= 0) return;
          const kept = inkArea(g) / before;
          if (!(kept >= 0.25)) bad.push(`${envelope} ${strength}% ${g.char}: ${(kept * 100).toFixed(1)}%`);
        });
      }
    }
    expect(bad).toEqual([]);
  });
});
