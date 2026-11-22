import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  flatten,
  pointInPolygon,
  quadToCubic,
  reverseContour,
  samplePoints,
  signedArea,
} from './geometry';
import { arbContour, arbGlyph } from './test-generators';
import type { Contour, Point } from './types';

const square: Contour = {
  start: { x: 0, y: 0 },
  segments: [
    { kind: 'line', to: { x: 10, y: 0 } },
    { kind: 'line', to: { x: 10, y: 10 } },
    { kind: 'line', to: { x: 0, y: 10 } },
  ],
};

describe('quadToCubic', () => {
  it('converts a simple quadratic', () => {
    const seg = quadToCubic({ x: 0, y: 0 }, { x: 30, y: 30 }, { x: 60, y: 0 });
    expect(seg).toEqual({
      kind: 'cubic',
      c1: { x: 20, y: 20 },
      c2: { x: 40, y: 20 },
      to: { x: 60, y: 0 },
    });
  });

  it('matches the quadratic at sampled t within 1e-9', () => {
    const pt = fc.record({
      x: fc.double({ min: -2000, max: 2000, noNaN: true }),
      y: fc.double({ min: -2000, max: 2000, noNaN: true }),
    });
    fc.assert(
      fc.property(pt, pt, pt, (p0, q, p) => {
        const seg = quadToCubic(p0, q, p);
        if (seg.kind !== 'cubic') throw new Error('expected cubic');
        for (const t of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
          const u = 1 - t;
          const qx = u * u * p0.x + 2 * u * t * q.x + t * t * p.x;
          const qy = u * u * p0.y + 2 * u * t * q.y + t * t * p.y;
          const cx =
            u ** 3 * p0.x + 3 * u * u * t * seg.c1.x + 3 * u * t * t * seg.c2.x + t ** 3 * p.x;
          const cy =
            u ** 3 * p0.y + 3 * u * u * t * seg.c1.y + 3 * u * t * t * seg.c2.y + t ** 3 * p.y;
          expect(Math.abs(cx - qx)).toBeLessThan(1e-9);
          expect(Math.abs(cy - qy)).toBeLessThan(1e-9);
        }
      }),
    );
  });
});

describe('flatten', () => {
  it('returns start plus each line end', () => {
    expect(flatten(square)).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]);
  });

  it('samples cubics with the requested step count', () => {
    const c: Contour = {
      start: { x: 0, y: 0 },
      segments: [{ kind: 'cubic', c1: { x: 0, y: 5 }, c2: { x: 5, y: 10 }, to: { x: 10, y: 10 } }],
    };
    const pts = flatten(c, 4);
    expect(pts).toHaveLength(5);
    expect(pts[4]).toEqual({ x: 10, y: 10 });
  });
});

describe('signedArea', () => {
  it('is positive for counter-clockwise and negative for clockwise', () => {
    const ccw = flatten(square);
    expect(signedArea(ccw)).toBe(100);
    expect(signedArea([...ccw].reverse())).toBe(-100);
  });
});

describe('pointInPolygon', () => {
  const poly = flatten(square);
  it('detects inside and outside points', () => {
    expect(pointInPolygon({ x: 5, y: 5 }, poly)).toBe(true);
    expect(pointInPolygon({ x: 15, y: 5 }, poly)).toBe(false);
    expect(pointInPolygon({ x: 5, y: -1 }, poly)).toBe(false);
  });
});

describe('reverseContour', () => {
  it('reverses a square with implicit closing', () => {
    const r = reverseContour(square);
    expect(r.start).toEqual({ x: 0, y: 0 });
    expect(r.segments).toEqual([
      { kind: 'line', to: { x: 0, y: 10 } },
      { kind: 'line', to: { x: 10, y: 10 } },
      { kind: 'line', to: { x: 10, y: 0 } },
    ]);
    expect(signedArea(flatten(r))).toBe(-100);
  });

  it('swaps cubic control points', () => {
    const c: Contour = {
      start: { x: 0, y: 0 },
      segments: [
        { kind: 'cubic', c1: { x: 1, y: 2 }, c2: { x: 3, y: 4 }, to: { x: 5, y: 0 } },
      ],
    };
    const r = reverseContour(c);
    expect(r.segments).toEqual([
      { kind: 'line', to: { x: 5, y: 0 } },
      { kind: 'cubic', c1: { x: 3, y: 4 }, c2: { x: 1, y: 2 }, to: { x: 0, y: 0 } },
    ]);
  });

  it('returns an empty contour unchanged', () => {
    expect(reverseContour({ start: { x: 1, y: 2 }, segments: [] })).toEqual({
      start: { x: 1, y: 2 },
      segments: [],
    });
  });

  it('P8: reversing twice is the identity', () => {
    // **Validates: Requirements R2.3** (geometry helper, P8)
    fc.assert(
      fc.property(arbContour, (c) => {
        expect(reverseContour(reverseContour(c))).toEqual(c);
      }),
    );
  });

  it('P8: also holds for every contour of a generated glyph, and flips area sign', () => {
    fc.assert(
      fc.property(arbGlyph, (g) => {
        for (const c of g.contours) {
          expect(reverseContour(reverseContour(c))).toEqual(c);
          const a = signedArea(flatten(c));
          const b = signedArea(flatten(reverseContour(c)));
          expect(b).toBeCloseTo(-a, 6);
        }
      }),
    );
  });
});

describe('samplePoints', () => {
  it('gives 5 samples per segment including the implied closing line', () => {
    const pts = samplePoints(square);
    expect(pts).toHaveLength(4 * 5);
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    expect(pts[2]).toEqual({ x: 5, y: 0 });
    expect(pts[19]).toEqual({ x: 0, y: 0 });
  });

  it('samples a cubic at t = 0 and 1 exactly', () => {
    const start: Point = { x: 0, y: 0 };
    const to: Point = { x: 10, y: 10 };
    const pts = samplePoints({
      start,
      segments: [{ kind: 'cubic', c1: { x: 0, y: 5 }, c2: { x: 5, y: 10 }, to }],
    });
    expect(pts[0]).toEqual(start);
    expect(pts[4]).toEqual(to);
  });
});

describe('generators', () => {
  it('produce a counter inside the outer contour', () => {
    fc.assert(
      fc.property(arbGlyph, (g) => {
        const [outer, ...counters] = g.contours;
        const poly = flatten(outer);
        for (const c of counters) expect(pointInPolygon(c.start, poly)).toBe(true);
      }),
    );
  });
});
