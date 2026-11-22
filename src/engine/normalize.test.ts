import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { flatten, signedArea } from './geometry';
import { normalizeWinding } from './normalize';
import { arbGlyph } from './test-generators';
import type { Contour, Point } from './types';

/** Closed rectangle as lines. `ccw` picks the direction (Y up). */
function rect(x0: number, y0: number, x1: number, y1: number, ccw: boolean): Contour {
  const pts: Point[] = ccw
    ? [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]
    : [{ x: x0, y: y0 }, { x: x0, y: y1 }, { x: x1, y: y1 }, { x: x1, y: y0 }];
  return {
    start: pts[0],
    segments: pts.slice(1).map((to) => ({ kind: 'line' as const, to })),
  };
}

const area = (c: Contour): number => signedArea(flatten(c));

describe('normalizeWinding', () => {
  it('fixes an O whose contours both run the wrong way', () => {
    const outerCcw = rect(0, 0, 100, 100, true);
    const counterCw = rect(30, 30, 70, 70, false);
    const [outer, counter] = normalizeWinding([outerCcw, counterCw]);
    expect(area(outer)).toBeLessThan(0);
    expect(area(counter)).toBeGreaterThan(0);
  });

  it('leaves an already normalized O unchanged', () => {
    const input = [rect(0, 0, 100, 100, false), rect(30, 30, 70, 70, true)];
    expect(normalizeWinding(input)).toEqual(input);
  });

  it('handles a B with two counters, in any input order', () => {
    const outer = rect(0, 0, 100, 200, true);
    const top = rect(30, 110, 70, 170, false);
    const bottom = rect(30, 30, 70, 90, false);
    const [t, o, b] = normalizeWinding([top, outer, bottom]).map(area);
    expect(t).toBeGreaterThan(0);
    expect(o).toBeLessThan(0);
    expect(b).toBeGreaterThan(0);
  });

  it('treats an island inside a counter as outer (depth 2)', () => {
    const [a, b, c] = normalizeWinding([
      rect(0, 0, 100, 100, true),
      rect(10, 10, 90, 90, false),
      rect(40, 40, 60, 60, true),
    ]).map(area);
    expect(a).toBeLessThan(0);
    expect(b).toBeGreaterThan(0);
    expect(c).toBeLessThan(0);
  });

  it('does not modify its input', () => {
    const input = [rect(0, 0, 100, 100, true)];
    const copy = structuredClone(input);
    normalizeWinding(input);
    expect(input).toEqual(copy);
  });

  // **Validates: Requirements 2.1**
  it('P1: normalize is idempotent', () => {
    fc.assert(
      fc.property(arbGlyph, (g) => {
        const once = normalizeWinding(g.contours);
        expect(normalizeWinding(once)).toEqual(once);
      }),
    );
  });

  // **Validates: Requirements 2.1**
  it('P2: normalize preserves absolute area', () => {
    fc.assert(
      fc.property(arbGlyph, (g) => {
        const out = normalizeWinding(g.contours);
        g.contours.forEach((c, i) => {
          expect(Math.abs(area(out[i]))).toBeCloseTo(Math.abs(area(c)), 6);
        });
      }),
    );
  });

  it('normalizes generated glyphs: outer clockwise, counters counter-clockwise', () => {
    fc.assert(
      fc.property(arbGlyph, (g) => {
        const out = normalizeWinding(g.contours);
        expect(area(out[0])).toBeLessThan(0);
        for (const c of out.slice(1)) expect(area(c)).toBeGreaterThan(0);
      }),
    );
  });
});
