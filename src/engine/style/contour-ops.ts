// Contour operations shared by the style stages: cutting edges into short
// pieces, warping every point, and the edge view used by the stroke stage.
// Ported from the playground prototype (shape.ts, thicken.ts).
import type { Contour, Point, Segment } from '../types';
import { dirOfSegment, geometricDir, type Dir, type TaggedSegment } from './tags';

// ---------- vectors ----------
export const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
export const mul = (a: Point, k: number): Point => ({ x: a.x * k, y: a.y * k });
export const len = (a: Point): number => Math.hypot(a.x, a.y);
export const norm = (a: Point): Point => {
  const l = len(a);
  return l < 1e-12 ? { x: 0, y: 0 } : mul(a, 1 / l);
};
export const cross = (a: Point, b: Point): number => a.x * b.y - a.y * b.x;
export const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y;
export const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const dist = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);

// ---------- cutting and warping ----------
export type Cubic = { p0: Point; c1: Point; c2: Point; p3: Point };

export function splitCubic(c: Cubic, t: number): [Cubic, Cubic] {
  const a = lerp(c.p0, c.c1, t), b = lerp(c.c1, c.c2, t), d = lerp(c.c2, c.p3, t);
  const e = lerp(a, b, t), f = lerp(b, d, t), m = lerp(e, f, t);
  return [{ p0: c.p0, c1: a, c2: e, p3: m }, { p0: m, c1: f, c2: d, p3: c.p3 }];
}

/** Cut every edge (including the implied closing line) into pieces no longer than maxLen. */
export function subdivide(c: Contour, maxLen: number): Contour {
  const all: Segment[] = [...c.segments];
  const last = all[all.length - 1];
  if (last && (last.to.x !== c.start.x || last.to.y !== c.start.y)) all.push({ kind: 'line', to: c.start });
  const out: TaggedSegment[] = [];
  let cur = c.start;
  for (const s of all) {
    // Every piece keeps the direction group of the edge it was cut from (spec 3 R3.2).
    const tag = dirOfSegment(cur, s);
    if (s.kind === 'line') {
      const n = Math.ceil(dist(cur, s.to) / maxLen);
      if (n <= 1) out.push({ ...s, tag });
      else
        for (let i = 0; i < n; i++) {
          const a = lerp(cur, s.to, i / n), b = lerp(cur, s.to, (i + 1) / n);
          out.push({ kind: 'cubic', c1: lerp(a, b, 1 / 3), c2: lerp(a, b, 2 / 3), to: b, tag });
        }
    } else {
      const approx = (dist(cur, s.c1) + dist(s.c1, s.c2) + dist(s.c2, s.to) + dist(cur, s.to)) / 2;
      const n = Math.ceil(approx / maxLen);
      let rest: Cubic = { p0: cur, c1: s.c1, c2: s.c2, p3: s.to };
      for (let i = 0; i < n - 1; i++) {
        const [head, tail] = splitCubic(rest, 1 / (n - i));
        out.push({ kind: 'cubic', c1: head.c1, c2: head.c2, to: head.p3, tag });
        rest = tail;
      }
      out.push({ kind: 'cubic', c1: rest.c1, c2: rest.c2, to: rest.p3, tag });
    }
    cur = s.to;
  }
  return { start: c.start, segments: out };
}

export function warpContour(c: Contour, f: (p: Point) => Point): Contour {
  const start = f(c.start);
  // Warping keeps each segment's construction tag.
  let cur = c.start;
  const segments: TaggedSegment[] = c.segments.map((s) => {
    const tag = dirOfSegment(cur, s);
    cur = s.to;
    return s.kind === 'line'
      ? { kind: 'line', to: f(s.to), tag }
      : { kind: 'cubic', c1: f(s.c1), c2: f(s.c2), to: f(s.to), tag };
  });
  // Keep the model rule: no final line back to the start.
  const end = segments[segments.length - 1];
  if (end && end.kind === 'line' && end.to.x === start.x && end.to.y === start.y) segments.pop();
  return { start, segments };
}

// ---------- edges ----------
export type Edge = { kind: 'line' | 'cubic'; p0: Point; c1: Point; c2: Point; p3: Point; closing: boolean; tag: Dir };

export function toEdges(c: Contour): Edge[] {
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

export function fromEdges(edges: Edge[]): Contour {
  const segments: TaggedSegment[] = edges
    .filter((e) => !e.closing)
    .map((e) =>
      e.kind === 'line'
        ? { kind: 'line', to: e.p3, tag: e.tag }
        : { kind: 'cubic', c1: e.c1, c2: e.c2, to: e.p3, tag: e.tag },
    );
  return { start: edges[0].p0, segments };
}

export function tangentStart(e: Edge): Point {
  if (e.kind === 'line') return norm(sub(e.p3, e.p0));
  for (const q of [e.c1, e.c2, e.p3]) {
    const v = sub(q, e.p0);
    if (len(v) > 1e-9) return norm(v);
  }
  return { x: 1, y: 0 };
}

export function tangentEnd(e: Edge): Point {
  if (e.kind === 'line') return norm(sub(e.p3, e.p0));
  for (const q of [e.c2, e.c1, e.p0]) {
    const v = sub(e.p3, q);
    if (len(v) > 1e-9) return norm(v);
  }
  return { x: 1, y: 0 };
}

/** The edge's construction tag (spec 3 R3.2): its group in the original letter. */
export function dirOf(e: Edge): Dir {
  return e.tag;
}
