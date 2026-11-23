import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { flatten, signedArea } from '../geometry';
import { loadFont } from '../load';
import type { Contour, FontModel, GlyphModel, Point } from '../types';
import { add, cross, len, norm, sub, tangentEnd, tangentStart, toEdges } from './contour-ops';
import type { StageContext } from './context';
import { GROUP_IDS, DEFAULT_STYLE, STYLE_RANGES, type GroupId, type Style } from './style';
import { applyStroke, groupEdgeCounts, highlightEdges } from './stroke';
import { tagModel } from './tags';

const models = new Map<string, FontModel>();
const ctxOf = (m: FontModel): StageContext => {
  const h = m.glyphs.find((g) => g.char === 'H') as GlyphModel;
  const ys = h.contours.flatMap((c) => flatten(c, 16).map((p) => p.y));
  return { cap: Math.max(...ys), scale: m.metrics.unitsPerEm / 1000 };
};
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, tagModel(loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id)));
  }
});

const style = (thickness: Partial<Record<GroupId, number>>, thinLimit: number | null = 20): Style => ({
  ...DEFAULT_STYLE,
  thickness: { ...DEFAULT_STYLE.thickness, ...thickness },
  thinLimit,
});
const all = (v: number): Record<GroupId, number> => Object.fromEntries(GROUP_IDS.map((g) => [g, v])) as Record<GroupId, number>;

describe('stroke stage', () => {
  it('returns the input object when every group is 0', () => {
    for (const m of models.values()) expect(applyStroke(m, DEFAULT_STYLE, ctxOf(m))).toBe(m);
  });

  it('reports 2 horizontal edges for Creepster (R3.11)', () => {
    const m = models.get('creepster') as FontModel;
    expect(groupEdgeCounts(m, ctxOf(m).cap).horizontal).toBe(2);
    expect(groupEdgeCounts(m, ctxOf(m).cap).vertical).toBeGreaterThan(2);
  });

  it('highlights only edges the group covers', () => {
    const m = models.get('poppins') as FontModel;
    const e = m.glyphs.find((g) => g.char === 'E') as GlyphModel;
    expect(highlightEdges(e, 'horizontal', ctxOf(m).cap).length).toBeGreaterThan(0);
    expect(highlightEdges(e, 'diagonal', ctxOf(m).cap).length).toBe(0);
  });

  it('turns no contour inside out at -150 on every group with the default limit, in all six fonts', () => {
    for (const [id, m] of models) {
      const ctx = ctxOf(m);
      for (const group of [...GROUP_IDS, 'all'] as const) {
        const v = group === 'all' ? all(-150) : { [group]: -150 };
        const out = applyStroke(m, style(v), ctx);
        let flipped = 0;
        out.glyphs.forEach((g, gi) =>
          g.contours.forEach((c, ci) => {
            const before = signedArea(flatten(m.glyphs[gi].contours[ci], 8));
            if (Math.sign(signedArea(flatten(c, 8))) !== Math.sign(before)) flipped++;
          }),
        );
        expect(flipped, `${id} ${group}`).toBe(0);
      }
      // Without a limit the problem is real.
      const raw = applyStroke(m, style(all(-150), null), ctx);
      let n = 0;
      raw.glyphs.forEach((g, gi) =>
        g.contours.forEach((c, ci) => {
          if (Math.sign(signedArea(flatten(c, 8))) !== Math.sign(signedArea(flatten(m.glyphs[gi].contours[ci], 8)))) n++;
        }),
      );
      expect(n, `${id} without a limit`).toBeGreaterThan(0);
    }
  });

  it('is pure: the same style gives equal results and leaves the input alone', () => {
    const m = models.get('poppins') as FontModel;
    const before = JSON.stringify(m);
    const s = style({ bottom: 120, vertical: -30 });
    expect(applyStroke(m, s, ctxOf(m))).toEqual(applyStroke(m, s, ctxOf(m)));
    expect(JSON.stringify(m)).toBe(before);
  });

  it('gives finite coordinates for any in-range values', () => {
    const t = STYLE_RANGES.thickness.horizontal;
    const arb = fc.record(Object.fromEntries(GROUP_IDS.map((g) => [g, fc.integer({ min: t.min, max: t.max })])) as Record<GroupId, fc.Arbitrary<number>>);
    fc.assert(
      fc.property(fc.constantFrom(...models.keys()), arb, (id, v) => {
        const m = models.get(id) as FontModel;
        for (const g of applyStroke(m, style(v), ctxOf(m)).glyphs)
          for (const c of g.contours) {
            expect(Number.isFinite(c.start.x + c.start.y)).toBe(true);
            for (const s of c.segments) expect(Number.isFinite(s.to.x + s.to.y)).toBe(true);
          }
      }),
      { numRuns: 30 },
    );
  });
});

// P4: a point that moved inward keeps at least KEEP of the original stroke width.
function rayHit(origin: Point, dir: Point, polys: Point[][], closed = true): number {
  let best = Infinity;
  for (const poly of polys)
    for (let i = 0; i < (closed ? poly.length : poly.length - 1); i++) {
      const a = poly[i];
      const ab = sub(poly[(i + 1) % poly.length], a);
      const den = cross(dir, ab);
      if (Math.abs(den) < 1e-12) continue;
      const ao = sub(a, origin);
      const s = cross(ao, ab) / den;
      const u = cross(ao, dir) / den;
      if (s > 0.5 && u >= 0 && u <= 1 && s < best) best = s;
    }
  return best;
}

/** Every edge of every contour as an open polyline, with its owner, so a ray can skip chosen edges. */
type EdgeLine = { ci: number; k: number; pts: Point[] };
function edgeLines(contours: Contour[]): EdgeLine[] {
  return contours.flatMap((c, ci) =>
    toEdges(c).map((e, k) => ({
      ci,
      k,
      pts: flatten({ start: e.p0, segments: [e.kind === 'line' ? { kind: 'line', to: e.p3 } : { kind: 'cubic', c1: e.c1, c2: e.c2, to: e.p3 }] }, 8),
    })),
  );
}

/**
 * Distance along `dir` to the far side of the stroke. Edges of the point's own
 * contour that lie within `reach` of it, measured along the original outline,
 * are skipped: they are the near side, where offsetting a rounded corner by more
 * than its radius leaves a tiny local loop. The far side of a stroke of
 * thickness t is always at least t away along the outline.
 */
function rayHitFar(origin: Point, dir: Point, lines: EdgeLine[], ci: number, k: number, arc: number[], reach: number): number {
  const total = arc[arc.length - 1];
  const n = arc.length - 1;
  const along = (j: number) => {
    const dj = Math.abs(arc[j] - arc[k]);
    return Math.min(dj, total - dj);
  };
  const near = (l: EdgeLine) =>
    l.ci === ci && (l.k === k || l.k === (k - 1 + n) % n || Math.min(along(l.k), along(l.k + 1)) < reach);
  return rayHit(origin, dir, lines.filter((l) => !near(l)).map((l) => l.pts), false);
}

// The design asks for 1 - 2 x share = 60% of the width. Ray measurements on
// oblique strokes (W, M crotches in Bungee and Creepster) read the far side's
// perpendicular move as a longer one, so a few points land between 43% and 60%.
// The agreed acceptance bound is 40% (see DEVLOG, task 4).
const KEEP = 0.4;

describe('P4 thinning keeps the minimum stroke width', () => {
  it('thinning never makes a stroke vanish: it keeps 40% of its width, for negative values in all six fonts', () => {
    const t = STYLE_RANGES.thickness.horizontal;
    const arb = fc.record(
      Object.fromEntries(GROUP_IDS.map((g) => [g, fc.integer({ min: t.min, max: 0 })])) as Record<GroupId, fc.Arbitrary<number>>,
    );
    const check = (m: FontModel, v: Record<GroupId, number>, label: string) => {
      const out = applyStroke(m, style(v), ctxOf(m));
      m.glyphs.forEach((g, gi) => {
        if (g.contours.length === 0) return;
        const before = g.contours.map((c) => flatten(c, 8));
        const after = edgeLines(out.glyphs[gi].contours);
        const beforeLines = edgeLines(g.contours);
        g.contours.forEach((c, ci) => {
          const edges = toEdges(c);
          const outEdges = toEdges(out.glyphs[gi].contours[ci]);
          const n = edges.length;
          if (outEdges.length !== n) return;
          const arc = [0];
          for (const l of edgeLines([c])) {
            let d = 0;
            for (let i = 1; i < l.pts.length; i++) d += len(sub(l.pts[i], l.pts[i - 1]));
            arc.push(arc[arc.length - 1] + d);
          }
          // Rays into the ink at each point: the bisector and both edges' normals.
          const raysAt = (k: number): Point[] => {
            const prev = edges[(k - 1 + n) % n];
            const na = { x: tangentEnd(prev).y, y: -tangentEnd(prev).x };
            const nb = { x: tangentStart(edges[k]).y, y: -tangentStart(edges[k]).x };
            return [norm(add(na, nb)), na, nb];
          };
          const raw = edges.map((e, k) => Math.min(...raysAt(k).map((r) => (len(r) === 0 ? Infinity : rayHit(e.p0, r, before)))));
          edges.forEach((e, k) => {
            const rays = raysAt(k);
            const u = rays[0];
            if (len(u) === 0) return;
            const d = sub(outEdges[k].p0, e.p0);
            if (d.x * u.x + d.y * u.y <= 1e-9) return; // did not move inward
            // Stroke width near the point: the shortest ray at any point of the
            // contour plus the distance to it. A single ray can escape along a
            // stem (at a rounded corner the normal points down the stem), so it
            // is not the width by itself.
            const lip = Math.min(...edges.map((q, j) => raw[j] + len(sub(e.p0, q.p0))));
            // Also no wider than the largest circle that touches the outline at
            // the point and fits in the ink ("shrinking ball"); the two edges
            // that meet at the point are skipped.
            let ball = Infinity;
            for (const l of beforeLines) {
              if (l.ci === ci && (l.k === k || l.k === (k - 1 + n) % n)) continue;
              for (const q of l.pts) {
                const w = sub(q, e.p0);
                const h = w.x * u.x + w.y * u.y;
                if (h > 1e-6) ball = Math.min(ball, (w.x * w.x + w.y * w.y) / h); // diameter
              }
            }
            const thick = Math.min(lip, ball);
            if (!Number.isFinite(thick)) return;
            const left = Math.min(...rays.map((r) => rayHitFar(outEdges[k].p0, r, after, ci, k, arc, lip / 2)));
            expect(left, `${label} ${g.char} contour ${ci} edge ${k}`).toBeGreaterThanOrEqual(KEEP * thick - 1);
          });
        });
      });
    };
    for (const [id, m] of models) check(m, all(-150), `${id} all -150`);
    fc.assert(
      fc.property(fc.constantFrom(...models.keys()), arb, (id, v) => check(models.get(id) as FontModel, v, id)),
      { numRuns: 20 },
    );
  });
});
