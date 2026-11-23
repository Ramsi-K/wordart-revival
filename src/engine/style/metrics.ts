// Vertical metrics (spec 3, R5): cap height and metrics that contain all ink.
import { flatten } from '../geometry';
import type { Contour, FontMetrics, FontModel } from '../types';

/** Top of the capital H in the starter font (from the prototype's thicken.ts). */
export function capHeight(model: FontModel): number {
  const h = model.glyphs.find((g) => g.char === 'H');
  if (!h) return model.metrics.ascender * 0.7;
  return Math.max(...h.contours.flatMap((c) => flatten(c).map((p) => p.y)));
}

/** Values of t in (0, 1) where the cubic's y has a turning point. */
function cubicYExtrema(y0: number, y1: number, y2: number, y3: number): number[] {
  // Derivative / 3: a t^2 + b t + c.
  const a = -y0 + 3 * y1 - 3 * y2 + y3;
  const b = 2 * (y0 - 2 * y1 + y2);
  const c = y1 - y0;
  const ts: number[] = [];
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) > 1e-12) ts.push(-c / b);
  } else {
    const d = b * b - 4 * a * c;
    if (d >= 0) {
      const s = Math.sqrt(d);
      ts.push((-b + s) / (2 * a), (-b - s) / (2 * a));
    }
  }
  return ts.filter((t) => t > 0 && t < 1);
}

const r = Math.round;

/**
 * Exact lowest and highest y of a contour as the exporter writes it: every
 * coordinate rounded to a whole unit (export.ts), curve bulges included.
 */
function yRange(c: Contour): [number, number] {
  let lo = r(c.start.y);
  let hi = lo;
  let y0 = lo;
  for (const seg of c.segments) {
    const y3 = r(seg.to.y);
    const ys = [y3];
    if (seg.kind === 'cubic') {
      const y1 = r(seg.c1.y);
      const y2 = r(seg.c2.y);
      for (const t of cubicYExtrema(y0, y1, y2, y3)) {
        const u = 1 - t;
        ys.push(u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
      }
    }
    for (const y of ys) {
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
    y0 = y3;
  }
  return [lo, hi];
}

/**
 * Grow ascender and descender so every letter fits (R5.1). Never goes inside
 * the starter's values. Returns the input when nothing changes.
 *
 * Uses exact curve extrema of the rounded outline rather than the design's
 * 16-step flattening, so the metrics contain the exported outline exactly (P7).
 */
export function fitMetrics(model: FontModel, starter: FontMetrics): FontModel {
  let top = starter.ascender;
  let bottom = starter.descender;
  for (const g of model.glyphs) {
    for (const c of g.contours) {
      const [lo, hi] = yRange(c);
      if (hi > top) top = hi;
      if (lo < bottom) bottom = lo;
    }
  }
  const ascender = Math.ceil(top);
  const descender = Math.floor(bottom);
  if (ascender === model.metrics.ascender && descender === model.metrics.descender) return model;
  return { ...model, metrics: { ...model.metrics, ascender, descender } };
}
