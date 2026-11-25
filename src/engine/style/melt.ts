// Melt (spec 4, R1): drips hang from the lowest parts of each letter.
// A displacement field: points move down (and the tip swells sideways into a
// drop), so drips stay connected and keep the letter's outline.
import { flatten, signedArea } from '../geometry';
import type { FontModel, GlyphModel, Point } from '../types';
import type { StageContext } from './context';
import { subdivide, warpContour } from './contour-ops';
import { rng, smoothstep } from './effects-util';
import type { Effects } from './style';

type Foot = { x: number; width: number };
type Drip = { x0: number; w: number; length: number };

/**
 * Lowercase feet (spec 6, Day 5, approved by Ramsi): one foot per continuous run
 * of the outline below 0.15 cap, so feet never merge across a counter. Clustering
 * by x merged Abril Fatface's close lowercase serifs, so all of m became one foot
 * 873 units wide and its middle stem slid down as a block.
 */
function feetByRuns(g: GlyphModel, cap: number): Foot[] {
  const feet: Foot[] = [];
  for (const c of g.contours) {
    const pts = flatten(c, 8);
    if (pts.length < 3 || signedArea(pts) >= 0) continue; // outer contours run clockwise
    const n = pts.length;
    const start = pts.findIndex((p) => p.y >= 0.15 * cap);
    if (start < 0) continue;
    let run: Point[] = [];
    for (let k = 1; k <= n; k++) {
      const i = (start + k) % n;
      if (pts[i].y < 0.15 * cap) {
        const a = pts[(i + n - 1) % n];
        const b = pts[(i + 1) % n];
        if (pts[i].y <= a.y && pts[i].y <= b.y) run.push(pts[i]);
      } else if (run.length > 0) {
        const x1 = Math.min(...run.map((p) => p.x));
        const x2 = Math.max(...run.map((p) => p.x));
        feet.push({ x: (x1 + x2) / 2, width: Math.max(x2 - x1, 0.06 * cap) });
        run = [];
      }
    }
  }
  return feet.sort((p, q) => p.x - q.x);
}
/**
 * Lowest parts of a letter: local minima of y near the bottom of its outer contours,
 * clustered by x. Lowercase uses one foot per low run instead (feetByRuns); capitals,
 * digits and symbols keep the clustering, so they are unchanged.
 */
export function findFeet(g: GlyphModel, cap: number): Foot[] {
  if (g.char >= 'a' && g.char <= 'z') {
    const runs = feetByRuns(g, cap);
    if (runs.length > 0) return runs;
  }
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

/**
 * 1 to 3 seeded drips for a letter. `widthPct` scales every drip's width
 * (100 = about the width of the foot it hangs from).
 */
export function pickDrips(g: GlyphModel, amount: number, seed: number, ctx: StageContext, widthPct = 100): Drip[] {
  const feet = findFeet(g, ctx.cap);
  if (feet.length === 0) return [];
  const r = rng(seed, g.unicode);
  const n = Math.min(1 + Math.floor(r() * 3), feet.length);
  const pool = [...feet];
  const drips: Drip[] = [];
  for (let i = 0; i < n; i++) {
    const foot = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const length = amount * ctx.scale * (0.7 + 0.3 * r());
    // Half-width: about half the foot, so the drip hangs from the letter
    // instead of stretching the whole stem; never thinner than a small drop.
    const half = Math.max(foot.width * 0.28, 0.045 * ctx.cap) * (0.8 + 0.4 * r()) * (widthPct / 100);
    drips.push({ x0: foot.x, w: half, length });
  }
  return drips;
}

/**
 * Drip profile across its width, u in -1..1. A flat plateau over the middle
 * 45% moves the whole bottom of the stem down together (a fat column, not a
 * spike), then a smooth shoulder rounds it off, so the tip is a soft U.
 * Before Day 3 this was cos^2, a bell curve that pulled every stem into a
 * thin V-shaped spike.
 */
const PLATEAU = 0.45;
/**
 * How much the tip swells sideways. Kept at 0.5 with a linear weight: the
 * x mapping u -> u * (1 + BULGE * profile(u)) then stays increasing, so the
 * outline can never fold over itself (0.6 with a cubed weight did, leaving
 * white slivers in Abril Fatface's serifs).
 */
export const BULGE = 0.5;
export const dripProfile = (u: number): number => {
  const a = Math.abs(u);
  if (a >= 1) return 0;
  if (a <= PLATEAU) return 1;
  const t = (a - PLATEAU) / (1 - PLATEAU);
  return Math.cos((Math.PI * t) / 2) ** 2;
};

export function applyMelt(model: FontModel, e: Effects['melt'], ctx: StageContext): FontModel {
  if (e.amount === 0) return model;
  const { cap } = ctx;
  const glyphs = model.glyphs.map((g) => {
    if (g.contours.length === 0) return g;
    const cut: GlyphModel = { ...g, contours: g.contours.map((c) => subdivide(c, cap / 24)) };
    const drips = pickDrips(cut, e.amount, e.seed, ctx, e.width ?? 100);
    if (drips.length === 0) return cut;
    const move = (p: Point): Point => {
      const fall = smoothstep((0.5 * cap - p.y) / (0.5 * cap));
      if (fall === 0) return p;
      // Overlapping drips do not add up past the longest one, so a drip never
      // grows beyond its own length.
      let dy = 0;
      let dx = 0;
      for (const d of drips) {
        const here = d.length * dripProfile((p.x - d.x0) / d.w) * fall;
        if (here > dy) {
          dy = here;
          // Teardrop: the further a point has dripped, the more it swells
          // sideways, so the tip is a round drop on a thinner neck.
          dx = (p.x - d.x0) * BULGE * (here / d.length);
        }
      }
      return { x: p.x + dx, y: p.y - dy };
    };
    return { ...cut, contours: cut.contours.map((c) => warpContour(c, move)) };
  });
  return { ...model, glyphs };
}
