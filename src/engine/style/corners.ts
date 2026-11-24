// Corner rounding (spec 4, R8): replaces every sharp corner (a turn of more
// than 30 degrees) with a round arc. Smooth points are left alone.
import type { Contour, FontModel, GlyphModel, Point } from '../types';
import type { StageContext } from './context';
import {
  add, dist, fromEdges, lerp, mul, splitCubic, tangentEnd, tangentStart, toEdges,
  type Cubic, type Edge,
} from './contour-ops';
import type { Effects } from './style';
import { geometricDir, type Dir } from './tags';

const MIN_TURN = (30 * Math.PI) / 180;
const MAX_TURN = Math.PI - 1e-3; // a full reversal would need an infinite trim
const LIMIT = 0.45; // R8.3: at most 45% of the shorter neighbouring edge
const SAMPLES = 32;

const cubicOf = (e: Edge): Cubic => ({ p0: e.p0, c1: e.c1, c2: e.c2, p3: e.p3 });

function cubicPoint(c: Cubic, t: number): Point {
  const s = 1 - t;
  const a = s * s * s, b = 3 * s * s * t, d = 3 * s * t * t, f = t * t * t;
  return { x: a * c.p0.x + b * c.c1.x + d * c.c2.x + f * c.p3.x, y: a * c.p0.y + b * c.c1.y + d * c.c2.y + f * c.p3.y };
}

/** Cumulative arc length at SAMPLES + 1 evenly spaced parameters. */
function arcTable(e: Edge): number[] {
  if (e.kind === 'line') return [0, dist(e.p0, e.p3)];
  const c = cubicOf(e);
  const table = [0];
  let prev = c.p0;
  for (let i = 1; i <= SAMPLES; i++) {
    const p = cubicPoint(c, i / SAMPLES);
    table.push(table[i - 1] + dist(prev, p));
    prev = p;
  }
  return table;
}

/** Parameter (0..1) at arc length `s` along the edge, from the table. */
function paramAt(table: number[], s: number): number {
  const n = table.length - 1;
  const total = table[n];
  if (total <= 0) return 0;
  if (s <= 0) return 0;
  if (s >= total) return 1;
  let i = 1;
  while (table[i] < s) i++;
  const span = table[i] - table[i - 1];
  const f = span > 0 ? (s - table[i - 1]) / span : 0;
  return (i - 1 + f) / n;
}

/** The part of an edge between parameters u0 and u1. Keeps kind and tag. */
function piece(e: Edge, u0: number, u1: number): Edge {
  if (u0 <= 0 && u1 >= 1) return e;
  if (e.kind === 'line') {
    const p0 = lerp(e.p0, e.p3, u0);
    const p3 = lerp(e.p0, e.p3, u1);
    return { ...e, p0, c1: p0, c2: p3, p3, closing: false };
  }
  let c = cubicOf(e);
  if (u1 < 1) c = splitCubic(c, u1)[0];
  if (u0 > 0) c = splitCubic(c, u0 / u1)[1];
  return { ...e, p0: c.p0, c1: c.c1, c2: c.c2, p3: c.p3, closing: false };
}

function roundContour(c: Contour, r: number): Contour {
  const edges = toEdges(c).filter((e) => dist(e.p0, e.p3) > 1e-9 || e.kind === 'cubic');
  const n = edges.length;
  if (n < 2) return c;
  const tables = edges.map(arcTable);
  const totals = tables.map((t) => t[t.length - 1]);
  // Vertex i joins edge i-1 to edge i.
  const trim: number[] = new Array(n).fill(0);
  const turn: number[] = new Array(n).fill(0);
  let any = false;
  for (let i = 0; i < n; i++) {
    const prev = (i + n - 1) % n;
    const a = tangentEnd(edges[prev]);
    const b = tangentStart(edges[i]);
    const th = Math.min(MAX_TURN, Math.abs(Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y)));
    if (!(th > MIN_TURN)) continue;
    const t = Math.min(r * Math.tan(th / 2), LIMIT * Math.min(totals[prev], totals[i]));
    if (!(t > 1e-9)) continue;
    trim[i] = t;
    turn[i] = th;
    any = true;
  }
  if (!any) return c;
  const pieces = edges.map((e, i) => {
    const next = (i + 1) % n;
    const u0 = trim[i] > 0 ? paramAt(tables[i], trim[i]) : 0;
    const u1 = trim[next] > 0 ? paramAt(tables[i], totals[i] - trim[next]) : 1;
    return piece(e, u0, u1);
  });
  const out: Edge[] = [];
  for (let i = 0; i < n; i++) {
    if (trim[i] > 0) {
      const from = pieces[(i + n - 1) % n];
      const to = pieces[i];
      const rEff = trim[i] / Math.tan(turn[i] / 2);
      const h = (4 / 3) * Math.tan(turn[i] / 4) * rEff;
      out.push({
        kind: 'cubic', p0: from.p3, c1: add(from.p3, mul(tangentEnd(from), h)),
        c2: add(to.p0, mul(tangentStart(to), -h)), p3: to.p0, closing: false, tag: 'curves',
      });
    }
    out.push(pieces[i]);
  }
  // The last piece ends at the start. A plain closing line is implied, as elsewhere in the model.
  const last = out[out.length - 1];
  const tagOf = (e: Edge): Dir => geometricDir(e.p0, { kind: 'line', to: e.p3 });
  if (last.kind === 'line' && last.tag === tagOf(last)) out[out.length - 1] = { ...last, closing: true };
  return fromEdges(out);
}

export function applyCorners(model: FontModel, e: Effects['corners'], ctx: StageContext): FontModel {
  if (!(e.radius > 0)) return model;
  const r = e.radius * ctx.scale;
  const glyphs = model.glyphs.map((gl): GlyphModel => {
    if (gl.contours.length === 0) return gl;
    return { ...gl, contours: gl.contours.map((c) => roundContour(c, r)) };
  });
  return { ...model, glyphs };
}

