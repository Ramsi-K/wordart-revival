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
 * Largest Pixel grid (per 1000 em) of each starter font, picked by Ramsi on Day 5 (spec 6, R5) from
 * the pixel-ladder sheets so that lowercase, digits and symbols stay recognisable. A requested grid
 * above this is clamped to it. Characters that lose a whole piece at the clamped grid (a hyphen, the
 * dot of i or j) fall back to a finer grid, see `applyPixel`. `pixel.test.ts` proves no character and
 * no piece of a character goes blank at any grid up to each maximum.
 */
export const PIXEL_MAX_BY_STARTER: Readonly<Record<string, number>> = {
  sourcesans3: 60,
  poppins: 80,
  bungee: 100,
  abrilfatface: 60,
  creepster: 80,
  zillaslab: 60,
};
export const PIXEL_MAX_DEFAULT = 120;
export function pixelMaxFor(starterId: string): number {
  return PIXEL_MAX_BY_STARTER[starterId] ?? PIXEL_MAX_DEFAULT;
}
/** Snap every contour of one glyph to grid g. `whole` is false when any piece disappeared. */
function pixelGlyph(gl: GlyphModel, g: number): { glyph: GlyphModel; whole: boolean } {
  const out = gl.contours.map((c) => pixelContour(c, g));
  const contours = out.filter((c): c is Contour => c !== null);
  return { glyph: { ...gl, contours }, whole: contours.length === out.length };
}
/**
 * A character that would lose a whole piece at the requested grid uses the largest whole grid below
 * it that keeps every piece (spec 6, R5.4). Pieces that only break apart do not count. If no grid
 * keeps them all (a piece that is empty to begin with), the requested grid is used.
 */
function pixelGlyphWithFallback(gl: GlyphModel, requested: number, unit: number): GlyphModel {
  const first = pixelGlyph(gl, requested * unit);
  if (first.whole) return first.glyph;
  for (let grid = Math.ceil(requested) - 1; grid >= 1; grid--) {
    const next = pixelGlyph(gl, grid * unit);
    if (next.whole) return next.glyph;
  }
  return first.glyph;
}
export function applyPixel(
  model: FontModel,
  e: Effects['pixel'],
  ctx: StageContext,
): FontModel {
  if (!(e.grid > 0)) return model;
  const requested = Math.min(e.grid, pixelMaxFor(model.starterId));
  const glyphs = model.glyphs.map((gl): GlyphModel =>
    gl.contours.length === 0 ? gl : pixelGlyphWithFallback(gl, requested, ctx.scale),
  );
  return { ...model, glyphs };
}
