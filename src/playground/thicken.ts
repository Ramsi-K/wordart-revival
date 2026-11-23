// PROTOTYPE for the playground, not the spec 2 implementation.
// Moves every point of an outline by its own amount (thin-to-thick), so a
// group can fade in and out along a stroke instead of jumping at an edge.
import { flatten, signedArea } from '../engine/geometry';
import type { Contour, FontModel, GlyphModel, Point } from '../engine/types';
import { dirOfSegment, geometricDir, type Dir, type TaggedSegment } from './tags';

export const GROUPS = [
  { id: 'horizontal', label: 'Horizontal strokes' },
  { id: 'vertical', label: 'Vertical stems' },
  { id: 'diagonal', label: 'Diagonals' },
  { id: 'curves', label: 'Curves' },
  { id: 'bottom', label: 'Bottom (fades upward)' },
  { id: 'top', label: 'Top (fades downward)' },
  { id: 'inner', label: 'Inner shapes (holes)' },
] as const;

export type GroupId = (typeof GROUPS)[number]['id'];
export type GroupValues = Record<GroupId, number>;

export const MIN_VALUE = -150;
export const MAX_VALUE = 200;
export const ZERO_VALUES: GroupValues = {
  horizontal: 0, vertical: 0, diagonal: 0, curves: 0, bottom: 0, top: 0, inner: 0,
};

type Edge = { kind: 'line' | 'cubic'; p0: Point; c1: Point; c2: Point; p3: Point; closing: boolean; tag: Dir };

// ---------- vectors ----------
const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const mul = (a: Point, k: number): Point => ({ x: a.x * k, y: a.y * k });
const len = (a: Point): number => Math.hypot(a.x, a.y);
const norm = (a: Point): Point => {
  const l = len(a);
  return l < 1e-12 ? { x: 0, y: 0 } : mul(a, 1 / l);
};
const cross = (a: Point, b: Point): number => a.x * b.y - a.y * b.x;
const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y;
// After normalization the ink is on the right of the walking direction (Y up).
const awayFromInk = (t: Point): Point => ({ x: -t.y, y: t.x });

const SIN3 = Math.sin((3 * Math.PI) / 180);

function intersect(p: Point, d: Point, q: Point, e: Point): Point | null {
  const den = cross(d, e);
  if (Math.abs(den) < 1e-9) return null;
  return add(p, mul(d, cross(sub(q, p), e) / den));
}

// ---------- edges ----------
function toEdges(c: Contour): Edge[] {
  const edges: Edge[] = [];
  let cur = c.start;
  for (const s of c.segments) {
    const tag = dirOfSegment(cur, s);
    edges.push(
      s.kind === 'line'
        ? { kind: 'line', p0: cur, c1: cur, c2: s.to, p3: s.to, closing: false, tag }
        : { kind: 'cubic', p0: cur, c1: s.c1, c2: s.c2, p3: s.to, closing: false, tag },
    );
    cur = s.to;
  }
  if (cur.x !== c.start.x || cur.y !== c.start.y) {
    const tag = geometricDir(cur, { kind: 'line', to: c.start });
    edges.push({ kind: 'line', p0: cur, c1: cur, c2: c.start, p3: c.start, closing: true, tag });
  }
  return edges;
}

function fromEdges(edges: Edge[]): Contour {
  const segments: TaggedSegment[] = edges
    .filter((e) => !e.closing)
    .map((e) =>
      e.kind === 'line'
        ? { kind: 'line', to: e.p3, tag: e.tag }
        : { kind: 'cubic', c1: e.c1, c2: e.c2, to: e.p3, tag: e.tag },
    );
  return { start: edges[0].p0, segments };
}

function tangentStart(e: Edge): Point {
  if (e.kind === 'line') return norm(sub(e.p3, e.p0));
  for (const q of [e.c1, e.c2, e.p3]) {
    const v = sub(q, e.p0);
    if (len(v) > 1e-9) return norm(v);
  }
  return { x: 1, y: 0 };
}

function tangentEnd(e: Edge): Point {
  if (e.kind === 'line') return norm(sub(e.p3, e.p0));
  for (const q of [e.c2, e.c1, e.p0]) {
    const v = sub(e.p3, q);
    if (len(v) > 1e-9) return norm(v);
  }
  return { x: 1, y: 0 };
}

/** The edge's construction tag (spec 3 R3.2): its group in the original letter. */
function dirOf(e: Edge): Dir {
  return e.tag;
}

// ---------- weights ----------
const smooth = (t: number): number => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};
const clampValue = (v: number): number => Math.max(MIN_VALUE, Math.min(MAX_VALUE, v));

/** How strongly group `g` affects point `p` of an edge, from 0 to 1. */
export function groupWeight(g: GroupId, p: Point, dir: Dir, counter: boolean, cap: number): number {
  switch (g) {
    case 'horizontal':
    case 'vertical':
    case 'diagonal':
    case 'curves':
      return dir === g ? 1 : 0;
    case 'inner':
      return counter ? 1 : 0;
    case 'bottom': // full at the baseline, fading to nothing at 60% of cap height
      return smooth((cap * 0.6 - p.y) / (cap * 0.6));
    case 'top': // full at cap height, fading to nothing at 40% of cap height
      return smooth((p.y - cap * 0.4) / (cap * 0.6));
  }
}

function amountAt(p: Point, dir: Dir, counter: boolean, v: GroupValues, cap: number, scale: number): number {
  let sum = 0;
  for (const { id } of GROUPS) if (v[id] !== 0) sum += v[id] * groupWeight(id, p, dir, counter, cap);
  return clampValue(sum) * scale; // signed sum, clamped once
}

export function capHeight(model: FontModel): number {
  const h = model.glyphs.find((g) => g.char === 'H');
  if (!h) return model.metrics.ascender * 0.7;
  return Math.max(...h.contours.flatMap((c) => flatten(c).map((p) => p.y)));
}

const isCounter = (c: Contour): boolean => signedArea(flatten(c)) > 0; // counters are CCW

// ---------- apply ----------
// ---------- stroke thickness (for the thinning limit) ----------
function rayHit(origin: Point, dir: Point, polys: Point[][]): number {
  let best = Infinity;
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const ab = sub(b, a);
      const den = cross(dir, ab);
      if (Math.abs(den) < 1e-12) continue;
      const ao = sub(a, origin);
      const s = cross(ao, ab) / den;
      const u = cross(ao, dir) / den;
      if (s > 0.5 && u >= 0 && u <= 1 && s < best) best = s;
    }
  }
  return best;
}

/** Stroke thickness at the start point of every edge, measured straight into the ink. */
function nodeThickness(c: Contour, polys: Point[][]): number[] {
  const edges = toEdges(c);
  const n = edges.length;
  return edges.map((e, k) => {
    const prev = edges[(k - 1 + n) % n];
    const inward = mul(norm(add(awayFromInk(tangentEnd(prev)), awayFromInk(tangentStart(e)))), -1);
    return len(inward) === 0 ? Infinity : rayHit(e.p0, inward, polys);
  });
}

// Thickness depends only on the input outline, so cache it per contour object.
const thicknessCache = new WeakMap<Contour, number[]>();

function applyContour(
  c: Contour, v: GroupValues, cap: number, scale: number, thinShare: number, polys: Point[][],
): Contour {
  const edges = toEdges(c);
  const n = edges.length;
  if (n === 0) return c;
  const counter = isCounter(c);
  const dirs = edges.map(dirOf);
  const a0 = edges.map((e, i) => amountAt(e.p0, dirs[i], counter, v, cap, scale));
  const a1 = edges.map((e, i) => amountAt(e.p3, dirs[i], counter, v, cap, scale));
  // Thinning limit: a point may move into the ink by at most `thinShare` of
  // the stroke thickness there, so thinned strokes never vanish.
  if (thinShare < 1 && (a0.some((x) => x < 0) || a1.some((x) => x < 0))) {
    let t = thicknessCache.get(c);
    if (!t) {
      t = nodeThickness(c, polys);
      thicknessCache.set(c, t);
    }
    for (let k = 0; k < n; k++) {
      a0[k] = Math.max(a0[k], -thinShare * t[k]);
      a1[k] = Math.max(a1[k], -thinShare * t[(k + 1) % n]);
    }
  }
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
    return { ...e, p0: q0, c1: sane(c1, naive1), c2: sane(c2, naive2), p3: q3 };
  });
  return fromEdges(moved);
}

/** Apply group values to the original model. Never cumulative. */
/** Default thinning limit share (spec 3 R3.9). 1 means no limit. */
export const DEFAULT_THIN_LIMIT = 0.2;

export function applyGroups(model: FontModel, v: GroupValues, thinShare = DEFAULT_THIN_LIMIT): FontModel {
  if (GROUPS.every(({ id }) => v[id] === 0)) return model;
  const cap = capHeight(model);
  const scale = model.metrics.unitsPerEm / 1000;
  const glyphs: GlyphModel[] = model.glyphs.map((g) =>
    g.contours.length === 0
      ? g
      : (() => {
          const polys = g.contours.map((c) => flatten(c, 8));
          return { ...g, contours: g.contours.map((c) => applyContour(c, v, cap, scale, thinShare, polys)) };
        })(),
  );
  return { ...model, glyphs };
}

/** Edge pieces of the original outline with the group's weight, for highlighting. */
export function highlightEdges(g: GlyphModel, group: GroupId, cap: number): { d: string; w: number }[] {
  const out: { d: string; w: number }[] = [];
  for (const c of g.contours) {
    const counter = isCounter(c);
    for (const e of toEdges(c)) {
      const dir = dirOf(e);
      const w = Math.max(groupWeight(group, e.p0, dir, counter, cap), groupWeight(group, e.p3, dir, counter, cap));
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

export function glyphPath(g: GlyphModel): string {
  let d = '';
  for (const c of g.contours) {
    d += `M${c.start.x} ${c.start.y}`;
    for (const s of c.segments) {
      d += s.kind === 'line' ? `L${s.to.x} ${s.to.y}` : `C${s.c1.x} ${s.c1.y} ${s.c2.x} ${s.c2.y} ${s.to.x} ${s.to.y}`;
    }
    d += 'Z';
  }
  return d;
}
