// Melt (spec 4, R1): drips hang from the lowest parts of each letter.
// A displacement field: points move straight down by a smooth bump, so drips
// stay connected and keep the letter's outline.
import { flatten, signedArea } from '../geometry';
import type { FontModel, GlyphModel, Point } from '../types';
import type { StageContext } from './context';
import { subdivide, warpContour } from './contour-ops';
import { rng, smoothstep } from './effects-util';
import type { Effects } from './style';

type Foot = { x: number; width: number };
type Drip = { x0: number; w: number; length: number };

/** Lowest parts of a letter: local minima of y near the bottom of its outer contours, clustered by x. */
export function findFeet(g: GlyphModel, cap: number): Foot[] {
  const minima: Point[] = [];
  for (const c of g.contours) {
    const pts = flatten(c, 8);
    if (pts.length < 3 || signedArea(pts) >= 0) continue; // outer contours run clockwise
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length];
      const b = pts[(i + 1) % pts.length];
      if (pts[i].y <= a.y && pts[i].y <= b.y) minima.push(pts[i]);
    }
  }
  let low = minima.filter((p) => p.y < 0.15 * cap);
  if (low.length === 0 && minima.length > 0) {
    // The letter sits above the baseline (another effect lifted it): use its own lowest part.
    const lowest = Math.min(...minima.map((p) => p.y));
    low = minima.filter((p) => p.y < lowest + 0.15 * cap);
  }
  low.sort((p, q) => p.x - q.x);
  const feet: Foot[] = [];
  let start = 0;
  for (let i = 1; i <= low.length; i++) {
    if (i === low.length || low[i].x - low[i - 1].x > 0.08 * cap) {
      const x1 = low[start].x;
      const x2 = low[i - 1].x;
      feet.push({ x: (x1 + x2) / 2, width: Math.max(x2 - x1, 0.06 * cap) });
      start = i;
    }
  }
  return feet;
}

/** 1 to 3 seeded drips for a letter. */
export function pickDrips(g: GlyphModel, amount: number, seed: number, ctx: StageContext): Drip[] {
  const feet = findFeet(g, ctx.cap);
  if (feet.length === 0) return [];
  const r = rng(seed, g.unicode);
  const n = Math.min(1 + Math.floor(r() * 3), feet.length);
  const pool = [...feet];
  const drips: Drip[] = [];
  for (let i = 0; i < n; i++) {
    const foot = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const length = amount * ctx.scale * (0.4 + 0.6 * r());
    const w = foot.width * (0.5 + 0.4 * r());
    drips.push({ x0: foot.x, w, length });
  }
  return drips;
}

const bump = (u: number): number => (Math.abs(u) < 1 ? Math.cos((Math.PI * u) / 2) ** 2 : 0);

export function applyMelt(model: FontModel, e: Effects['melt'], ctx: StageContext): FontModel {
  if (e.amount === 0) return model;
  const { cap } = ctx;
  const glyphs = model.glyphs.map((g) => {
    if (g.contours.length === 0) return g;
    const cut: GlyphModel = { ...g, contours: g.contours.map((c) => subdivide(c, cap / 24)) };
    const drips = pickDrips(cut, e.amount, e.seed, ctx);
    if (drips.length === 0) return cut;
    const move = (p: Point): Point => {
      const fall = smoothstep((0.5 * cap - p.y) / (0.5 * cap));
      if (fall === 0) return p;
      let dy = 0;
      for (const d of drips) dy += d.length * bump((p.x - d.x0) / d.w) * fall;
      return { x: p.x, y: p.y - dy };
    };
    return { ...cut, contours: cut.contours.map((c) => warpContour(c, move)) };
  });
  return { ...model, glyphs };
}
