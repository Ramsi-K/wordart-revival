// Stroke stage (spec 3, R3): thickness by group, with the thinning limit.
// Ported from the playground prototype (thicken.ts); behavior unchanged.
// Moves every point of an outline by its own amount (thin-to-thick), so a
// group can fade in and out along a stroke instead of jumping at an edge.
import { CAPITALS } from '../charset';
import { flatten, signedArea } from '../geometry';
import type { Contour, FontModel, GlyphModel, Point } from '../types';
import type { StageContext } from './context';
import {
  add, cross, dirOf, dot, fromEdges, len, mul, norm, sub, tangentEnd, tangentStart, toEdges,
  type Edge,
} from './contour-ops';
import { applyCorners } from './corners';
import { applyInline } from './inline';
import { bodyTop, type Zones } from './metrics';
import { applyOutline } from './outline';
import { smoothstep } from './effects-util';
import { GROUP_IDS, STYLE_RANGES, type Effects, type GroupId, type Style } from './style';
import type { Dir } from './tags';

export type GroupValues = Style['thickness'];

const MIN_VALUE = STYLE_RANGES.thickness.horizontal.min;
const MAX_VALUE = STYLE_RANGES.thickness.horizontal.max;

// After normalization the ink is on the right of the walking direction (Y up).
const awayFromInk = (t: Point): Point => ({ x: -t.y, y: t.x });

const SIN3 = Math.sin((3 * Math.PI) / 180);

function intersect(p: Point, d: Point, q: Point, e: Point): Point | null {
  const den = cross(d, e);
  if (Math.abs(den) < 1e-9) return null;
  return add(p, mul(d, cross(sub(q, p), e) / den));
}

// ---------- weights ----------
const smooth = smoothstep;
const clampValue = (v: number): number => Math.max(MIN_VALUE, Math.min(MAX_VALUE, v));

/**
 * How strongly group `g` affects point `p` of an edge, from 0 to 1. `body` is the body top of
 * the glyph (bodyTop): x-height for lowercase, cap height for the rest. Ascenders and
 * descenders land beyond the ramp, so they get the full Top or Bottom.
 */
export function groupWeight(g: GroupId, p: Point, dir: Dir, counter: boolean, body: number): number {
  switch (g) {
    case 'horizontal':
    case 'vertical':
    case 'diagonal':
    case 'curves':
      return dir === g ? 1 : 0;
    case 'inner':
      return counter ? 1 : 0;
    case 'bottom': // full at the baseline, fading to nothing at 60% of the body top (rule B)
      return smooth((body * 0.6 - p.y) / (body * 0.6));
    case 'top': // full at the body top, fading to nothing at 40% of it (rule B)
      return smooth((p.y - body * 0.4) / (body * 0.6));
  }
}

function amountAt(p: Point, dir: Dir, counter: boolean, v: GroupValues, body: number, scale: number): number {
  let sum = 0;
  for (const id of GROUP_IDS) if (v[id] !== 0) sum += v[id] * groupWeight(id, p, dir, counter, body);
  return clampValue(sum) * scale; // signed sum, clamped once
}

const isCounter = (c: Contour): boolean => signedArea(flatten(c)) > 0; // counters are CCW

// ---------- stroke thickness (for the thinning limit) ----------
// A flattened contour, with the edge each polygon side belongs to.
type Outline = { pts: Point[]; edgeOf: number[] };
type Hit = { dist: number; contour: number; edge: number };

function outlineOf(c: Contour): Outline {
  const pts = flatten(c, 8);
  const edgeOf: number[] = [];
  c.segments.forEach((s, i) => {
    for (let j = 0; j < (s.kind === 'line' ? 1 : 8); j++) edgeOf.push(i);
  });
  edgeOf.push(c.segments.length); // side from the last point back to the start: the closing edge
  return { pts, edgeOf };
}

function rayHit(origin: Point, dir: Point, outlines: Outline[]): Hit {
  let best: Hit = { dist: Infinity, contour: -1, edge: -1 };
  outlines.forEach(({ pts, edgeOf }, ci) => {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const ab = sub(pts[(i + 1) % pts.length], a);
      const den = cross(dir, ab);
      if (Math.abs(den) < 1e-12) continue;
      const ao = sub(a, origin);
      const s = cross(ao, ab) / den;
      const u = cross(ao, dir) / den;
      if (s > 0.5 && u >= 0 && u <= 1 && s < best.dist) best = { dist: s, contour: ci, edge: edgeOf[i] };
    }
  });
  return best;
}

/** Inward bisector normal at the start point of edge k. */
function inwardAt(edges: Edge[], k: number): Point {
  const prev = edges[(k - 1 + edges.length) % edges.length];
  return mul(norm(add(awayFromInk(tangentEnd(prev)), awayFromInk(tangentStart(edges[k])))), -1);
}

/**
 * Neighbouring points belong to the same stroke, so a point's thickness may
 * exceed its neighbour's by at most the distance between them. This stops a
 * ray that escapes along a stem (at a rounded corner the normal can point down
 * the whole stem) from counting as the stroke width.
 */
function smoothAlong(t: number[], edges: Edge[]): void {
  const n = t.length;
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < 2 * n; i++) {
      const k = i % n;
      const j = (k - 1 + n) % n;
      t[k] = Math.min(t[k], t[j] + len(sub(edges[k].p0, edges[j].p0)));
      const m = (n - 1 - k + n) % n;
      const q = (m + 1) % n;
      t[m] = Math.min(t[m], t[q] + len(sub(edges[m].p0, edges[q].p0)));
    }
}

/**
 * Stroke thickness at the start point of every edge of every contour of a glyph.
 * 1. The shortest of three rays into the ink: the bisector and both edges'
 *    inward normals.
 * 2. Smoothed along the contour (`smoothAlong`).
 * 3. Shared with the far side: the edge a ray lands on is on the other side of
 *    the same stroke, so its end points get at most that ray's length. Both
 *    sides of a stroke then thin by a share of the same width, and the stroke
 *    keeps at least `1 - 2 × share` of it.
 */
function glyphThickness(contours: Contour[]): number[][] {
  const outlines = contours.map(outlineOf);
  const allEdges = contours.map(toEdges);
  const hits: Hit[][] = allEdges.map((edges) =>
    edges.map((e, k) => {
      const prev = edges[(k - 1 + edges.length) % edges.length];
      const rays = [inwardAt(edges, k), mul(awayFromInk(tangentEnd(prev)), -1), mul(awayFromInk(tangentStart(e)), -1)];
      let best: Hit = { dist: Infinity, contour: -1, edge: -1 };
      for (const r of rays) {
        if (len(r) === 0) continue;
        const h = rayHit(e.p0, r, outlines);
        if (h.dist < best.dist) best = h;
      }
      return best;
    }),
  );
  const t = hits.map((hs) => hs.map((h) => h.dist));
  t.forEach((tc, ci) => smoothAlong(tc, allEdges[ci]));
  hits.forEach((hs, ci) =>
    hs.forEach((h, k) => {
      if (h.contour < 0) return;
      const far = t[h.contour];
      const w = t[ci][k];
      const e = h.edge % far.length;
      far[e] = Math.min(far[e], w);
      far[(e + 1) % far.length] = Math.min(far[(e + 1) % far.length], w);
    }),
  );
  t.forEach((tc, ci) => smoothAlong(tc, allEdges[ci]));
  return t;
}

/**
 * Caps each point's thickness at the diameter of the largest circle that
 * touches the outline there and fits in the ink (a "shrinking ball"); the two
 * edges that meet at the point are skipped. The three rays of
 * `glyphThickness` can miss the near side of a slanted teardrop counter
 * (Creepster b, between its counters: rays read 146 units, the stroke is 76)
 * and let thinning take too much (spec 6 task 6, P4).
 */
function ballThickness(contours: Contour[], t: number[][]): number[][] {
  const outlines = contours.map(outlineOf);
  return contours.map((c, ci) => {
    const edges = toEdges(c);
    const n = edges.length;
    return edges.map((e, k) => {
      const u = inwardAt(edges, k);
      if (len(u) === 0) return t[ci][k];
      let ball = t[ci][k];
      outlines.forEach(({ pts, edgeOf }, cj) =>
        pts.forEach((q, i) => {
          if (cj === ci) {
            const ed = edgeOf[i] % n;
            const before = edgeOf[(i - 1 + pts.length) % pts.length] % n;
            if (ed === k || ed === (k - 1 + n) % n || before === (k - 1 + n) % n) return;
          }
          const w = sub(q, e.p0);
          const h = dot(w, u);
          if (h > 1e-6) ball = Math.min(ball, dot(w, w) / h);
        }),
      );
      return ball;
    });
  });
}

// Thickness depends only on the input outline, so cache it per contour object.
const thicknessCache = new WeakMap<Contour, number[]>();
const thinCache = new WeakMap<Contour, number[]>();

/**
 * Thickness for the thinning limit. Lowercase, digits and symbols also get the
 * shrinking-ball cap (`ballThickness`). Capitals keep the three-ray measure:
 * the ball would change A-Z slightly in most styles, and that would alter the
 * golden references, which needs Ramsi's approval (spec 6 design section 8).
 */
function thinThicknessOf(g: GlyphModel, ci: number): number[] {
  if (CAPITALS.includes(g.char)) return thicknessOf(g, ci);
  const c = g.contours[ci];
  let t = thinCache.get(c);
  if (!t) {
    const all = ballThickness(g.contours, g.contours.map((_, i) => thicknessOf(g, i)));
    g.contours.forEach((cc, i) => thinCache.set(cc, all[i]));
    t = all[ci];
  }
  return t;
}

function thicknessOf(g: GlyphModel, ci: number): number[] {
  const c = g.contours[ci];
  let t = thicknessCache.get(c);
  if (!t) {
    const all = glyphThickness(g.contours);
    g.contours.forEach((cc, i) => thicknessCache.set(cc, all[i]));
    t = all[ci];
  }
  return t;
}

function applyContour(
  c: Contour, v: GroupValues, body: number, scale: number, thinShare: number, thickness: () => number[],
): Contour {
  const edges = toEdges(c);
  const n = edges.length;
  if (n === 0) return c;
  const counter = isCounter(c);
  const dirs = edges.map(dirOf);
  const a0 = edges.map((e, i) => amountAt(e.p0, dirs[i], counter, v, body, scale));
  const a1 = edges.map((e, i) => amountAt(e.p3, dirs[i], counter, v, body, scale));
  // Thinning limit: a point may move into the ink by at most `thinShare` of
  // the stroke thickness there, so thinned strokes never vanish.
  let t: number[] | undefined;
  if (thinShare < 1 && (a0.some((x) => x < 0) || a1.some((x) => x < 0))) {
    t = thickness();
    for (let k = 0; k < n; k++) {
      a0[k] = Math.max(a0[k], -thinShare * t[k]);
      a1[k] = Math.max(a1[k], -thinShare * t[(k + 1) % n]);
    }
  }
  return moveContour(c, edges, a0, a1, thinShare, t);
}
/**
 * Moves every point of a contour by its own signed amount (positive = away
 * from the ink): a0[k] at the start of edge k, a1[k] at its end. `t` (stroke
 * thickness per edge start) caps inward moves at `thinShare` of the thickness.
 */
function moveContour(
  c: Contour, edges: Edge[], a0: number[], a1: number[], thinShare: number, t: number[] | undefined,
): Contour {
  const n = edges.length;
  if (a0.every((x) => x === 0) && a1.every((x) => x === 0)) return c;

  // Move each on-curve point. deltas[k] is the point where edge k starts.
  const deltas: Point[] = [];
  for (let k = 0; k < n; k++) {
    const prev = (k - 1 + n) % n;
    const a = edges[prev];
    const b = edges[k];
    const da = a1[prev];
    const db = a0[k];
    if (da === 0 && db === 0) {
      deltas.push({ x: 0, y: 0 });
      continue;
    }
    const ta = tangentEnd(a);
    const tb = tangentStart(b);
    const na = awayFromInk(ta);
    const nb = awayFromInk(tb);
    let delta: Point;
    if (Math.abs(cross(ta, tb)) < SIN3 && dot(ta, tb) > 0) {
      // Smooth point: move along the shared normal. Different amounts on the
      // two sides average out, which tapers the change instead of kinking it.
      delta = mul(norm(add(na, nb)), (da + db) / 2);
    } else {
      // Corner: meet where the two offset edges cross (a mitered corner).
      const P = b.p0;
      const hit = intersect(add(P, mul(na, da)), ta, add(P, mul(nb, db)), tb);
      delta = hit ? sub(hit, P) : mul(add(mul(na, da), mul(nb, db)), 0.5);
      let limit = 3 * Math.max(Math.abs(da), Math.abs(db));
      if (da === 0) limit = Math.min(limit, 0.9 * len(sub(a.p3, a.p0)));
      if (db === 0) limit = Math.min(limit, 0.9 * len(sub(b.p3, b.p0)));
      if (len(delta) > limit) delta = mul(norm(delta), limit);
    }
    // Thinning limit on the final move (R3.9): miters and averaging can move a
    // point further than its amount, so cap the actual inward displacement.
    const cap = t ? thinShare * t[k] : Infinity;
    if (len(delta) > cap && dot(delta, inwardAt(edges, k)) > 0) delta = mul(norm(delta), cap);
    deltas.push(delta);
  }

  const moved = edges.map((e, k): Edge => {
    const d0 = deltas[k];
    const d1 = deltas[(k + 1) % n];
    const q0 = add(e.p0, d0);
    const q3 = add(e.p3, d1);
    if (e.kind === 'line') return { ...e, p0: q0, c1: q0, c2: q3, p3: q3 };
    // Handles travel with their points by default, which keeps the curve's
    // direction at both ends.
    const naive1 = add(e.c1, d0);
    const naive2 = add(e.c2, d1);
    const amt = Math.max(Math.abs(a0[k]), Math.abs(a1[k]));
    if (amt === 0) return { ...e, p0: q0, c1: naive1, c2: naive2, p3: q3 };
    // Offset the middle leg of the control polygon by the average amount and
    // meet it with the end tangents (a variable-width Tiller-Hanson offset).
    const leg = sub(e.c2, e.c1);
    if (len(leg) < 1e-6) return { ...e, p0: q0, c1: naive1, c2: naive2, p3: q3 };
    const t1 = norm(leg);
    const mid = add(e.c1, mul(awayFromInk(t1), (a0[k] + a1[k]) / 2));
    const c1 = intersect(q0, tangentStart(e), mid, t1);
    const c2 = intersect(mid, t1, q3, tangentEnd(e));
    const sane = (c: Point | null, fallback: Point): Point =>
      c && len(sub(c, fallback)) <= 3 * amt + 1 ? c : fallback;
    let h1 = sane(c1, naive1);
    let h2 = sane(c2, naive2);
    if (t) {
      // Handles obey the thinning limit too, so the curve between the points
      // cannot sag deeper into the ink than the points themselves.
      const hcap = thinShare * Math.min(t[k], t[(k + 1) % n]);
      const inward = mul(awayFromInk(t1), -1);
      const limitHandle = (h: Point, orig: Point): Point => {
        const d = sub(h, orig);
        return len(d) > hcap && dot(d, inward) > 0 ? add(orig, mul(norm(d), hcap)) : h;
      };
      h1 = limitHandle(h1, e.c1);
      h2 = limitHandle(h2, e.c2);
    }
    return { ...e, p0: q0, c1: h1, c2: h2, p3: q3 };
  });
  return fromEdges(moved);
}

/**
 * Moves every point of every contour inward (into the ink) by `amount(t)`,
 * where t is the stroke thickness at that point, with the same corner and
 * curve rules as thickness. No point moves further than half the thickness, so
 * opposite sides of a stroke never cross. Used by Outline and Inline.
 */
export function offsetGlyph(g: GlyphModel, amount: (thickness: number) => number, _ctx: StageContext): GlyphModel {
  if (g.contours.length === 0) return g;
  return {
    ...g,
    contours: g.contours.map((c, ci) => {
      const edges = toEdges(c);
      const n = edges.length;
      if (n === 0) return c;
      const t = thicknessOf(g, ci);
      const a = t.map((x) => -Math.max(0, amount(x)));
      return moveContour(c, edges, a, a.map((_, k) => a[(k + 1) % n]), 1, t);
    }),
  };
}
/**
 * Stroke stage. Returns the input object when every group is 0 (R1.3).
 * The thinning limit is `style.thinLimit` percent of the stroke thickness;
 * null means no limit (tuning only).
 */
export function applyStroke(model: FontModel, style: Pick<Style, 'thickness' | 'thinLimit'>, ctx: StageContext): FontModel {
  const v = style.thickness;
  if (GROUP_IDS.every((id) => v[id] === 0)) return model;
  const thinShare = style.thinLimit === null ? 1 : style.thinLimit / 100;
  const glyphs: GlyphModel[] = model.glyphs.map((g) => {
    if (g.contours.length === 0) return g;
    return {
      ...g,
      contours: g.contours.map((c, ci) => applyContour(c, v, bodyTop(g.char, ctx.zones), ctx.scale, thinShare, () => thinThicknessOf(g, ci))),
    };
  });
  return { ...model, glyphs };
}

/** Number of edges each group affects in a model, for marking near-empty groups (R3.11). */
export function groupEdgeCounts(model: FontModel, zones: Zones): Record<GroupId, number> {
  const counts = Object.fromEntries(GROUP_IDS.map((id) => [id, 0])) as Record<GroupId, number>;
  for (const g of model.glyphs) for (const id of GROUP_IDS) counts[id] += highlightEdges(g, id, zones).length;
  return counts;
}

/** Edge pieces of the original outline with the group's weight, for highlighting. */
export function highlightEdges(g: GlyphModel, group: GroupId, zones: Zones): { d: string; w: number }[] {
  const body = bodyTop(g.char, zones);
  const out: { d: string; w: number }[] = [];
  for (const c of g.contours) {
    const counter = isCounter(c);
    for (const e of toEdges(c)) {
      const dir = dirOf(e);
      const w = Math.max(groupWeight(group, e.p0, dir, counter, body), groupWeight(group, e.p3, dir, counter, body));
      if (w <= 0.02) continue;
      const d =
        e.kind === 'line'
          ? `M${e.p0.x} ${e.p0.y}L${e.p3.x} ${e.p3.y}`
          : `M${e.p0.x} ${e.p0.y}C${e.c1.x} ${e.c1.y} ${e.c2.x} ${e.c2.y} ${e.p3.x} ${e.p3.y}`;
      out.push({ d, w });
    }
  }
  return out;
}


/** Stroke stage effects: corner rounding first, so Outline and Inline (later tasks) follow the rounded shape. */
export function applyStrokeEffects(model: FontModel, effects: Effects, ctx: StageContext): FontModel {
  const rounded = applyCorners(model, effects.corners, ctx);
  // Outline and Inline are mutually exclusive (R7.4); Outline wins if both arrive on.
  return effects.outline.on ? applyOutline(rounded, effects.outline, ctx) : applyInline(rounded, effects.inline, ctx);
}
