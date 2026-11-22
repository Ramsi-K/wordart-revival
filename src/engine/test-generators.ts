// Shared fast-check generators for engine tests. Not shipped in the app.
import fc from 'fast-check';
import type { Arbitrary } from 'fast-check';
import type { Contour, GlyphModel, Point, Segment } from './types';

type ContourSpec = {
  cx: number;
  cy: number;
  radii: number[];
  /** true = points go counter-clockwise around the center. */
  ccw: boolean;
  /** true = every segment kind comes from `kinds`; else all lines. */
  kinds: boolean[];
  /** Perpendicular control offsets as a fraction of chord length, per segment. */
  bends: number[];
  /** When true, the last segment is left out and closing is implied. */
  implicitClose: boolean;
};

function buildContour(spec: ContourSpec): Contour {
  const n = spec.radii.length;
  const pts: Point[] = spec.radii.map((r, i) => {
    const a = ((spec.ccw ? 1 : -1) * 2 * Math.PI * i) / n;
    return { x: spec.cx + r * Math.cos(a), y: spec.cy + r * Math.sin(a) };
  });
  const segments: Segment[] = [];
  for (let i = 1; i <= n; i++) {
    const from = pts[i - 1];
    const to = pts[i % n];
    const isClosing = i === n;
    if (spec.kinds[i - 1]) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const b = spec.bends[i - 1];
      const nx = -dy * b;
      const ny = dx * b;
      segments.push({
        kind: 'cubic',
        c1: { x: from.x + dx / 3 + nx, y: from.y + dy / 3 + ny },
        c2: { x: from.x + (2 * dx) / 3 + nx, y: from.y + (2 * dy) / 3 + ny },
        to: { ...to },
      });
    } else if (!isClosing) {
      segments.push({ kind: 'line', to: { ...to } });
    }
    // A closing line back to start is never stored.
  }
  if (spec.implicitClose && segments.length > 1) segments.pop();
  return { start: pts[0], segments };
}

function contourSpec(
  cx: Arbitrary<number>,
  cy: Arbitrary<number>,
  radius: Arbitrary<number>,
  minPoints = 3,
  allowImplicitClose = true,
): Arbitrary<ContourSpec> {
  return fc.integer({ min: minPoints, max: 12 }).chain((n) =>
    fc.record({
      cx,
      cy,
      radii: fc.array(radius, { minLength: n, maxLength: n }),
      ccw: fc.boolean(),
      kinds: fc.array(fc.boolean(), { minLength: n, maxLength: n }),
      bends: fc.array(fc.double({ min: -0.1, max: 0.1, noNaN: true }), {
        minLength: n,
        maxLength: n,
      }),
      implicitClose: allowImplicitClose ? fc.boolean() : fc.constant(false),
    }),
  );
}

/** A star-shaped closed contour (radii vary, never self-intersecting lines). */
export const arbContour: Arbitrary<Contour> = contourSpec(
  fc.integer({ min: -500, max: 500 }),
  fc.integer({ min: -500, max: 500 }),
  fc.integer({ min: 60, max: 100 }),
).map(buildContour);

/**
 * One outer contour (radii 60-100) plus 0-2 counters fully inside it
 * (radii 6-15, centered 25 units off the outer center, so disjoint).
 * Every contour has a random direction, so the glyph is NOT normalized.
 */
export const arbGlyph: Arbitrary<GlyphModel> = fc
  .record({
    cx: fc.integer({ min: -500, max: 500 }),
    cy: fc.integer({ min: -500, max: 500 }),
    counters: fc.integer({ min: 0, max: 2 }),
    advanceWidth: fc.integer({ min: 0, max: 4000 }),
    code: fc.integer({ min: 65, max: 90 }),
  })
  .chain(({ cx, cy, counters, advanceWidth, code }) => {
    const offsets = counters === 1 ? [0] : counters === 2 ? [-25, 25] : [];
    return fc
      .tuple(
        contourSpec(fc.constant(cx), fc.constant(cy), fc.integer({ min: 60, max: 100 }), 8, false),
        ...offsets.map((dx) =>
          contourSpec(fc.constant(cx + dx), fc.constant(cy), fc.integer({ min: 6, max: 15 }), 4),
        ),
      )
      .map(
        (specs): GlyphModel => ({
          char: String.fromCharCode(code),
          unicode: code,
          advanceWidth,
          contours: specs.map(buildContour),
        }),
      );
  });
