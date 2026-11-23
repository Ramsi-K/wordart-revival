// Rough (spec 4, R3): a wobbly, hand-drawn edge. Periodic value noise along
// each contour moves every point away from the ink; handles move with their
// end points, so tangents are kept and the edge stays smooth.
import type { Contour, FontModel, GlyphModel, Point, Segment } from '../types';
import type { StageContext } from './context';
import { dist, norm, subdivide } from './contour-ops';
import { rng, smoothstep } from './effects-util';
import type { Effects } from './style';
/** Periodic value noise over [0, length]: the value at 0 equals the value at `length`, so there is no seam. */
export function periodicNoise(seed: number, unicode: number, contourIndex: number, length: number, cap: number): (s: number) => number {
  const k = Math.max(4, Math.round(length / (0.12 * cap)));
  const r = rng(seed, unicode, contourIndex);
  const values = Array.from({ length: k }, () => r() * 2 - 1);
  return (s) => {
    const u = ((s / length) % 1 + 1) % 1 * k;
    const i = Math.floor(u);
    const t = smoothstep(u - i);
    return values[i % k] * (1 - t) + values[(i + 1) % k] * t;
  };
}
const startTangent = (p0: Point, s: Segment): Point => {
  if (s.kind === 'line') return norm({ x: s.to.x - p0.x, y: s.to.y - p0.y });
  for (const q of [s.c1, s.c2, s.to]) if (dist(p0, q) > 1e-9) return norm({ x: q.x - p0.x, y: q.y - p0.y });
  return { x: 0, y: 0 };
};
const endTangent = (p0: Point, s: Segment): Point => {
  if (s.kind === 'line') return norm({ x: s.to.x - p0.x, y: s.to.y - p0.y });
  for (const q of [s.c2, s.c1, p0]) if (dist(q, s.to) > 1e-9) return norm({ x: s.to.x - q.x, y: s.to.y - q.y });
  return { x: 0, y: 0 };
};
/** Displacement of every node (node 0 is the start; the last segment ends on the start). */
export function roughDisplacements(c: Contour, noise: (s: number) => number, amount: number): { d: Point[]; length: number } | null {
  const segs = c.segments;
  const n = segs.length;
  if (n < 2) return null;
  const nodes: Point[] = [c.start, ...segs.slice(0, -1).map((s) => s.to)];
  const arc: number[] = [0];
  for (let i = 0; i < n; i++) arc.push(arc[i] + dist(nodes[i], segs[i].to));
  const length = arc[n];
  if (!(length > 0)) return null;
  const f = noise;
  const d = nodes.map((p, i) => {
    const prev = (i + n - 1) % n;
    const tin = endTangent(nodes[prev], segs[prev]);
    const tout = startTangent(p, segs[i]);
    let t = norm({ x: tin.x + tout.x, y: tin.y + tout.y });
    if (t.x === 0 && t.y === 0) t = tout;
    // Ink is on the right of travel, so the left normal points away from the ink.
    const m = amount * f(arc[i]);
    return { x: -t.y * m, y: t.x * m };
  });
  return { d, length };
}
function roughContour(c: Contour, g: GlyphModel, ci: number, e: Effects['rough'], ctx: StageContext): Contour {
  const cut = subdivide(c, ctx.cap / 40);
  const segs = cut.segments;
  const n = segs.length;
  if (n < 2) return cut;
  let length = 0;
  let cur = cut.start;
  for (const s of segs) { length += dist(cur, s.to); cur = s.to; }
  if (!(length > 0)) return cut;
  const amount = e.amount * ctx.scale;
  const noise = periodicNoise(e.seed, g.unicode, ci, length, ctx.cap);
  const r = roughDisplacements(cut, noise, amount);
  if (!r) return cut;
  const { d } = r;
  const mv = (p: Point, o: Point): Point => ({ x: p.x + o.x, y: p.y + o.y });
  const segments: Segment[] = segs.map((s, i) => {
    const dEnd = d[(i + 1) % n];
    return s.kind === 'line'
      ? { ...s, to: mv(s.to, dEnd) }
      : { ...s, c1: mv(s.c1, d[i]), c2: mv(s.c2, dEnd), to: mv(s.to, dEnd) };
  });
  return { start: mv(cut.start, d[0]), segments };
}
export function applyRough(model: FontModel, e: Effects['rough'], ctx: StageContext): FontModel {
  if (e.amount === 0) return model;
  const glyphs = model.glyphs.map((g): GlyphModel =>
    g.contours.length === 0 ? g : { ...g, contours: g.contours.map((c, ci) => roughContour(c, g, ci, e, ctx)) });
  return { ...model, glyphs };
}
