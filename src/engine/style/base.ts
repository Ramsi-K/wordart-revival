// Base stage (spec 3, R2): hole shapes, then envelope. Ported from the playground
// prototype with one fix (R2.6): a new hole is also checked against holes of the
// same letter that were already replaced, so new holes never overlap each other.
import { CAPITALS, DIGITS, groupOf } from '../charset';
import { flatten, pointInPolygon, reverseContour, signedArea } from '../geometry';
import type { Contour, FontModel, GlyphModel, Point, Segment } from '../types';
import { subdivide, warpContour } from './contour-ops';
import type { StageContext } from './context';
import type { EnvelopeId, HoleId, Style } from './style';

export type BaseValues = Style['base'];

// ---------- envelope profiles ----------
// width(v): how wide the letter may be at height v (0 = baseline, 1 = cap height), 0..1.
// top(u): how tall the letter is at horizontal position u (-1 = left edge, 1 = right edge).
type Profile = { width: (v: number) => number; top: (u: number) => number };
const flat = () => 1;

export const PROFILES: Record<Exclude<EnvelopeId, 'none'>, Profile> = {
  circle: { width: (v) => Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)), top: flat },
  triangle: { width: (v) => 1 - v, top: flat },
  funnel: { width: (v) => v, top: flat },
  diamond: { width: (v) => 1 - Math.abs(2 * v - 1), top: flat },
  hourglass: { width: (v) => 0.3 + 0.7 * Math.abs(2 * v - 1), top: flat },
  arch: { width: flat, top: (u) => 1 + 0.6 * (1 - u * u) },
  shield: { width: (v) => (v < 0.45 ? Math.sqrt(v / 0.45) : 1), top: flat },
  heart: {
    width: (v) => (v < 0.65 ? Math.pow(v / 0.65, 0.7) : 1 - 0.35 * ((v - 0.65) / 0.35) ** 2),
    top: (u) => 1 - 0.3 * Math.exp(-((u / 0.28) ** 2)),
  },
};

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** Marks shorter than this share of the cap height get one width instead of a height profile (spec 6, design 3). */
const FLAT_MARK = 0.25;
/** Narrowest width a symbol may be squeezed to. Diamond at full strength pinched the two dots of a colon to 23% of their ink. */
const SYMBOL_MIN_WIDTH = 0.3;

function envelopeGlyph(g: GlyphModel, p: Profile, strength: number, cap: number): GlyphModel {
  const pts = g.contours.flatMap((c) => flatten(c, 8));
  if (pts.length === 0) return g;
  const xmin = Math.min(...pts.map((q) => q.x));
  const xmax = Math.max(...pts.map((q) => q.x));
  const cx = (xmin + xmax) / 2;
  const half = Math.max(1, (xmax - xmin) / 2);
  const s = strength / 100;
  // Height span the profile runs over: capitals and digits use [0, cap] as before; lowercase
  // and symbols use their own ink extent (option C); flat marks use one width (v = 0.5).
  let lo = 0;
  let span = cap;
  let flatV: number | null = null;
  let minW = 0.06;
  if (!CAPITALS.includes(g.char) && !DIGITS.includes(g.char)) {
    lo = Math.min(...pts.map((q) => q.y));
    const hi = Math.max(...pts.map((q) => q.y));
    span = Math.max(1, hi - lo);
    if (groupOf(g.char) === 'symbols') minW = SYMBOL_MIN_WIDTH;
    if (hi - lo < FLAT_MARK * cap) flatV = 0.5;
  }
  const warp = (q: Point): Point => {
    const v = flatV ?? clamp((q.y - lo) / span, 0, 1);
    const u = clamp((q.x - cx) / half, -1, 1);
    const w = Math.max(minW, 1 - s * (1 - p.width(v)));
    const t = 1 - s * (1 - p.top(u));
    // The bottom of the span stays put; the top profile acts more the higher the point.
    return { x: cx + (q.x - cx) * w, y: lo + (q.y - lo) * (1 + (t - 1) * v) };
  };
  return { ...g, contours: g.contours.map((c) => warpContour(subdivide(c, cap / 16), warp)) };
}

// ---------- hole shapes ----------
const KAPPA = 0.5523;

function ellipse(cx: number, cy: number, rx: number, ry: number): Contour {
  const k = KAPPA;
  return {
    start: { x: cx + rx, y: cy },
    segments: [
      { kind: 'cubic', c1: { x: cx + rx, y: cy + k * ry }, c2: { x: cx + k * rx, y: cy + ry }, to: { x: cx, y: cy + ry } },
      { kind: 'cubic', c1: { x: cx - k * rx, y: cy + ry }, c2: { x: cx - rx, y: cy + k * ry }, to: { x: cx - rx, y: cy } },
      { kind: 'cubic', c1: { x: cx - rx, y: cy - k * ry }, c2: { x: cx - k * rx, y: cy - ry }, to: { x: cx, y: cy - ry } },
      { kind: 'cubic', c1: { x: cx + k * rx, y: cy - ry }, c2: { x: cx + rx, y: cy - k * ry }, to: { x: cx + rx, y: cy } },
    ],
  };
}

/** Unit polygons in -1..1, any direction (fixed afterwards). */
function unitPolygon(id: Exclude<HoleId, 'none' | 'circle'>): Point[] {
  switch (id) {
    case 'square':
      return [{ x: 1, y: 1 }, { x: -1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }];
    case 'diamond':
      return [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }];
    case 'triangle':
      return [{ x: 0, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }];
    case 'star':
      return Array.from({ length: 10 }, (_, i) => {
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 1 : 0.45;
        return { x: r * Math.cos(a), y: r * Math.sin(a) };
      });
    case 'heart': {
      // Classic heart curve, sampled and scaled to -1..1.
      const raw = Array.from({ length: 48 }, (_, i) => {
        const t = (i / 48) * 2 * Math.PI;
        return {
          x: 16 * Math.sin(t) ** 3,
          y: 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t),
        };
      });
      return raw.map((q) => ({ x: q.x / 16, y: (q.y + 2.5) / 14.5 }));
    }
  }
}

function makeHole(id: Exclude<HoleId, 'none'>, cx: number, cy: number, rx: number, ry: number): Contour {
  let c: Contour;
  if (id === 'circle') {
    c = ellipse(cx, cy, rx, ry);
  } else {
    const pts = unitPolygon(id).map((q) => ({ x: cx + q.x * rx, y: cy + q.y * ry }));
    const segments: Segment[] = pts.slice(1).map((to) => ({ kind: 'line', to }));
    c = { start: pts[0], segments };
  }
  // Holes run counter-clockwise (positive area) in the normalized model.
  return signedArea(flatten(c)) > 0 ? c : reverseContour(c);
}

/** True when any edge of closed polygon a properly crosses any edge of closed polygon b. */
function edgesCross(a: Point[], b: Point[]): boolean {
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

function replaceHoles(g: GlyphModel, id: Exclude<HoleId, 'none'>, size: number): GlyphModel {
  const polys = g.contours.map((c) => flatten(c, 16));
  const counters = g.contours.map((_, i) => signedArea(polys[i]) > 0);
  if (!counters.some(Boolean)) return g;
  // Current outline of every hole: the original until it is replaced, then the new one.
  const holePolys = polys.map((p, i) => (counters[i] ? p : null));
  const contours = g.contours.map((c, i) => {
    if (!counters[i]) return c;
    const poly = polys[i];
    // The outer contour this hole sits in.
    const parent = polys.findIndex((p, j) => j !== i && !counters[j] && pointInPolygon(poly[0], p));
    if (parent < 0) return c;
    const xs = poly.map((q) => q.x);
    const ys = poly.map((q) => q.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const rx0 = (Math.max(...xs) - Math.min(...xs)) / 2;
    const ry0 = (Math.max(...ys) - Math.min(...ys)) / 2;
    // The other holes of this letter, as they stand now (R2.6).
    const others = holePolys.filter((p, j): p is Point[] => p !== null && j !== i);
    // Shrink until the new hole, with a 10% margin, stays inside the letter
    // and does not touch the letter's other holes (original or already replaced).
    let k = size / 100;
    for (let tries = 0; tries < 12; tries++) {
      const hole = makeHole(id, cx, cy, rx0 * k, ry0 * k);
      const pts = flatten(hole, 16);
      const grown = pts.map((q) => ({ x: cx + (q.x - cx) * 1.1, y: cy + (q.y - cy) * 1.1 }));
      const fits =
        grown.every((m) => pointInPolygon(m, polys[parent]) && others.every((p) => !pointInPolygon(m, p))) &&
        // The new hole must not swallow or touch another hole either.
        others.every((p) => p.every((q) => !pointInPolygon(q, grown))) &&
        // Edges between inside points can still leave the letter or cut another hole (R2.5, R2.6).
        !edgesCross(grown, polys[parent]) &&
        others.every((p) => !edgesCross(grown, p));
      if (fits) {
        holePolys[i] = pts;
        return hole;
      }
      k *= 0.88;
    }
    return c; // could not fit: keep the original hole (R2.7)
  });
  return { ...g, contours };
}

/** Apply the base stage. Never cumulative: always starts from the given model. */
export function applyBase(model: FontModel, b: BaseValues, ctx: StageContext): FontModel {
  if (b.envelope === 'none' && b.hole === 'none') return model;
  const glyphs = model.glyphs.map((g) => {
    if (g.contours.length === 0) return g;
    let out = g;
    if (b.hole !== 'none') out = replaceHoles(out, b.hole, b.holeSize);
    if (b.envelope !== 'none' && b.strength > 0) out = envelopeGlyph(out, PROFILES[b.envelope], b.strength, ctx.cap);
    return out;
  });
  return { ...model, glyphs };
}
