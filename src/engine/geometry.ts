import type { Contour, Point, Segment } from './types';

/** Exact quadratic to cubic conversion. */
export function quadToCubic(p0: Point, q: Point, p: Point): Segment {
  return {
    kind: 'cubic',
    c1: { x: p0.x + (2 / 3) * (q.x - p0.x), y: p0.y + (2 / 3) * (q.y - p0.y) },
    c2: { x: p.x + (2 / 3) * (q.x - p.x), y: p.y + (2 / 3) * (q.y - p.y) },
    to: { x: p.x, y: p.y },
  };
}

function cubicAt(p0: Point, c1: Point, c2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * p0.x + b * c1.x + c * c2.x + d * p3.x,
    y: a * p0.y + b * c1.y + c * c2.y + d * p3.y,
  };
}

function lineAt(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

/**
 * Polyline for area and containment tests. Starts at the contour start, lines
 * add their end point, cubics add `stepsPerCurve` samples (t = 1/n .. 1).
 */
export function flatten(contour: Contour, stepsPerCurve = 16): Point[] {
  const points: Point[] = [{ ...contour.start }];
  let cur = contour.start;
  for (const seg of contour.segments) {
    if (seg.kind === 'line') {
      points.push({ ...seg.to });
    } else {
      for (let i = 1; i <= stepsPerCurve; i++) {
        points.push(cubicAt(cur, seg.c1, seg.c2, seg.to, i / stepsPerCurve));
      }
    }
    cur = seg.to;
  }
  return points;
}

/** Shoelace formula. Positive = counter-clockwise (Y up). */
export function signedArea(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

/** Even-odd ray casting. */
export function pointInPolygon(p: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Reverse the direction of a contour, keeping the same start point.
 * The implied closing line is made explicit, segments are walked backwards
 * (cubics swap c1/c2), and a final line back to `start` is dropped again.
 * Reversing twice returns the original contour.
 */
export function reverseContour(contour: Contour): Contour {
  const { start, segments } = contour;
  if (segments.length === 0) return { start: { ...start }, segments: [] };

  const forward: Segment[] = segments.map((s) => s);
  const last = segments[segments.length - 1];
  if (!samePoint(last.to, start)) {
    forward.push({ kind: 'line', to: { ...start } });
  }

  // nodes[i] is where forward[i] begins; nodes[forward.length] is `start`.
  const nodes: Point[] = [start, ...forward.map((s) => s.to)];
  const reversed: Segment[] = [];
  for (let i = forward.length - 1; i >= 0; i--) {
    const seg = forward[i];
    const to = { ...nodes[i] };
    reversed.push(
      seg.kind === 'line'
        ? { kind: 'line', to }
        : { kind: 'cubic', c1: { ...seg.c2 }, c2: { ...seg.c1 }, to },
    );
  }

  const end = reversed[reversed.length - 1];
  if (end.kind === 'line' && samePoint(end.to, start)) reversed.pop();
  return { start: { ...start }, segments: reversed };
}

/**
 * Points at t = 0, 0.25, 0.5, 0.75, 1 on every segment, including the implied
 * closing line, for tolerance comparisons.
 */
export function samplePoints(contour: Contour): Point[] {
  const ts = [0, 0.25, 0.5, 0.75, 1];
  const out: Point[] = [];
  let cur = contour.start;
  const all: Segment[] = [...contour.segments];
  const last = all[all.length - 1];
  if (last && !samePoint(last.to, contour.start)) {
    all.push({ kind: 'line', to: contour.start });
  }
  for (const seg of all) {
    for (const t of ts) {
      out.push(
        seg.kind === 'line'
          ? lineAt(cur, seg.to, t)
          : cubicAt(cur, seg.c1, seg.c2, seg.to, t),
      );
    }
    cur = seg.to;
  }
  return out;
}
