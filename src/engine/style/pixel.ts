// Pixel (spec 4, R4): snaps every point to a grid for a blocky, 8-bit look.
// Curves are flattened first, so the result is made of straight lines only.
import { flatten, signedArea } from '../geometry';
import type { Contour, FontModel, GlyphModel, Point } from '../types';
import type { StageContext } from './context';
import type { Effects } from './style';
import { geometricDir, type TaggedSegment } from './tags';

const STEPS = 16;
const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

/** Remove cyclic duplicates, then points that continue straight on between their neighbours. */
function simplify(pts: Point[], tol: number): Point[] {
  let p = pts.filter(
    (q, i) => !same(q, pts[(i + pts.length - 1) % pts.length]),
  );
  for (let changed = true; changed && p.length >= 3; ) {
    changed = false;
    const keep: Point[] = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[(i + p.length - 1) % p.length];
      const b = p[i];
      const c = p[(i + 1) % p.length];
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      const dot = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
      if (
        Math.abs(cross) <= tol &&
        dot > 0 &&
        keep.length + p.length - i - 1 >= 3
      )
        changed = true;
      else keep.push(b);
    }
    p = keep;
  }
  return p;
}

function pixelContour(c: Contour, g: number): Contour | null {
  let flat = flatten(c, STEPS);
  if (flat.length > 1 && same(flat[0], flat[flat.length - 1]))
    flat = flat.slice(0, -1);
  if (flat.length < 3) return null;
  const before = signedArea(flat);
  const snapped = simplify(
    flat.map((p) => ({
      x: Math.round(p.x / g) * g,
      y: Math.round(p.y / g) * g,
    })),
    1e-9 * g * g,
  );
  if (snapped.length < 3) return null;
  const after = signedArea(snapped);
  if (Math.abs(after) <= 1e-9 * g * g) return null; // zero area
  if (Math.sign(after) !== Math.sign(before)) return null; // turned inside out
  const segments: TaggedSegment[] = [];
  for (let i = 1; i < snapped.length; i++) {
    // the closing line is implied
    const from = snapped[i - 1];
    const to = snapped[i];
    segments.push({
      kind: 'line',
      to,
      tag: geometricDir(from, { kind: 'line', to }),
    });
  }
  return { start: snapped[0], segments };
}

/**
 * Largest grid (per 1000 em) at which no letter A-Z of the starter goes blank,
 * rounded down to a multiple of 10. Measured on Day 3: Source Sans 3's T goes
 * blank at 89, Poppins first loses a letter at 112, the others are safe at 120.
 * Decided with Ramsi: each font gets its own maximum. `pixel.test.ts` proves
 * every grid up to each maximum keeps every letter.
 */
export const PIXEL_MAX_BY_STARTER: Readonly<Record<string, number>> = {
  sourcesans3: 80,
  poppins: 110,
};
export const PIXEL_MAX_DEFAULT = 120;

export function pixelMaxFor(starterId: string): number {
  return PIXEL_MAX_BY_STARTER[starterId] ?? PIXEL_MAX_DEFAULT;
}

export function applyPixel(
  model: FontModel,
  e: Effects['pixel'],
  ctx: StageContext,
): FontModel {
  if (!(e.grid > 0)) return model;
  const g = Math.min(e.grid, pixelMaxFor(model.starterId)) * ctx.scale;
  const glyphs = model.glyphs.map((gl): GlyphModel => {
    if (gl.contours.length === 0) return gl;
    const contours = gl.contours
      .map((c) => pixelContour(c, g))
      .filter((c): c is Contour => c !== null);
    return { ...gl, contours };
  });
  return { ...model, glyphs };
}
