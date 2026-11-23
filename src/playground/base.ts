// PROTOTYPE for the playground: base shapes, applied before every slider.
// 1. Hole shapes: each counter (hole) is replaced by a chosen shape that fits
//    where the old hole was, shrunk until it stays inside the letter.
// 2. Envelope: each letter is squeezed and bulged to fill a chosen outline
//    (circle, triangle, heart...), like the original WordArt shape presets.
import { flatten, pointInPolygon, reverseContour, signedArea } from '../engine/geometry';
import type { Contour, FontModel, GlyphModel, Point, Segment } from '../engine/types';
import { subdivide, warpContour } from './shape';

export const ENVELOPES = [
  { id: 'none', label: 'None' },
  { id: 'circle', label: 'Circle' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'funnel', label: 'Upside-down triangle' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'hourglass', label: 'Hourglass' },
  { id: 'arch', label: 'Arch' },
  { id: 'shield', label: 'Shield' },
  { id: 'heart', label: 'Heart' },
] as const;

export const HOLES = [
  { id: 'none', label: 'Original' },
  { id: 'circle', label: 'Circle' },
  { id: 'square', label: 'Square' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
] as const;

export type EnvelopeId = (typeof ENVELOPES)[number]['id'];
export type HoleId = (typeof HOLES)[number]['id'];

export type BaseValues = {
  envelope: EnvelopeId;
  strength: number; // 0-100 percent
  hole: HoleId;
  holeSize: number; // percent of the original hole
};

export const BASE_DEFAULTS: BaseValues = { envelope: 'none', strength: 100, hole: 'none', holeSize: 100 };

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

function envelopeGlyph(g: GlyphModel, p: Profile, strength: number, cap: number): GlyphModel {
  const pts = g.contours.flatMap((c) => flatten(c, 8));
  if (pts.length === 0) return g;
  const xmin = Math.min(...pts.map((q) => q.x));
  const xmax = Math.max(...pts.map((q) => q.x));
  const cx = (xmin + xmax) / 2;
  const half = Math.max(1, (xmax - xmin) / 2);
  const s = strength / 100;
  const warp = (q: Point): Point => {
    const v = clamp(q.y / cap, 0, 1);
    const u = clamp((q.x - cx) / half, -1, 1);
    const w = Math.max(0.06, 1 - s * (1 - p.width(v)));
    const t = 1 - s * (1 - p.top(u));
    // The baseline stays put; the top profile acts more the higher the point.
    return { x: cx + (q.x - cx) * w, y: q.y * (1 + (t - 1) * v) };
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

function replaceHoles(g: GlyphModel, id: Exclude<HoleId, 'none'>, size: number): GlyphModel {
  const polys = g.contours.map((c) => flatten(c, 16));
  const counters = g.contours.map((_, i) => signedArea(polys[i]) > 0);
  if (!counters.some(Boolean)) return g;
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
    // Shrink until the new hole, with a 10% margin, stays inside the letter
    // and does not touch the letter's other holes.
    let k = size / 100;
    for (let tries = 0; tries < 12; tries++) {
      const hole = makeHole(id, cx, cy, rx0 * k, ry0 * k);
      const fits = flatten(hole, 16).every((q) => {
        const m = { x: cx + (q.x - cx) * 1.1, y: cy + (q.y - cy) * 1.1 };
        return (
          pointInPolygon(m, polys[parent]) &&
          polys.every((p, j) => j === i || j === parent || !counters[j] || !pointInPolygon(m, p))
        );
      });
      if (fits) return hole;
      k *= 0.88;
    }
    return c; // could not fit: keep the original hole
  });
  return { ...g, contours };
}

/** Apply the base stage. Never cumulative: always starts from the given model. */
export function applyBase(model: FontModel, b: BaseValues, cap: number): FontModel {
  if (b.envelope === 'none' && b.hole === 'none') return model;
  const glyphs = model.glyphs.map((g) => {
    if (g.contours.length === 0) return g;
    let out = g;
    if (b.hole !== 'none') out = replaceHoles(out, b.hole, b.holeSize);
    if (b.envelope !== 'none' && b.strength > 0) out = envelopeGlyph(out, PROFILES[b.envelope], b.strength, cap);
    return out;
  });
  return { ...model, glyphs };
}
