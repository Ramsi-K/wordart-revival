// PROTOTYPE for the playground: whole-letter shape effects, applied after the
// group thickness. Every point (including curve handles) goes through one warp
// function. Wave and Curve bend straight edges, so edges are cut into short
// pieces first, or a long straight stem would stay straight.
import type { Contour, FontModel, GlyphModel, Point, Segment } from '../engine/types';
import { dirOfSegment, type TaggedSegment } from './tags';

export type ShapeValues = {
  width: number; // percent
  height: number; // percent
  slant: number; // degrees, positive leans right
  wave: number; // per 1000 em
  waveLength: number; // waves per cap height
  curve: number; // per 1000 em, positive arches up
  bounce: number; // per 1000 em
  gap: number; // per 1000 em, added between letters
};

export const SHAPE_DEFAULTS: ShapeValues = {
  width: 100, height: 100, slant: 0, wave: 0, waveLength: 1.5, curve: 0, bounce: 0, gap: 0,
};

export const SHAPE_CONTROLS: { id: keyof ShapeValues; label: string; min: number; max: number; step: number; unit: string }[] = [
  { id: 'width', label: 'Stretch width', min: 50, max: 200, step: 1, unit: '%' },
  { id: 'height', label: 'Stretch height', min: 60, max: 140, step: 1, unit: '%' },
  { id: 'gap', label: 'Gap between letters', min: -150, max: 400, step: 1, unit: '' },
  { id: 'slant', label: 'Angled (slant)', min: -25, max: 35, step: 1, unit: '°' },
  { id: 'wave', label: 'Wavy', min: 0, max: 120, step: 1, unit: '' },
  { id: 'waveLength', label: 'Waves per letter', min: 0.5, max: 4, step: 0.1, unit: '' },
  { id: 'curve', label: 'Curved (arch / sag)', min: -250, max: 250, step: 1, unit: '' },
  { id: 'bounce', label: 'Bounce', min: 0, max: 200, step: 1, unit: '' },
];

const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const dist = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);

type Cubic = { p0: Point; c1: Point; c2: Point; p3: Point };

function splitCubic(c: Cubic, t: number): [Cubic, Cubic] {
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

const isDefault = (s: ShapeValues): boolean =>
  (Object.keys(SHAPE_DEFAULTS) as (keyof ShapeValues)[]).every((k) => k === 'waveLength' || s[k] === SHAPE_DEFAULTS[k]);

/** A fixed pseudo-random height per letter in -1..1, so Bounce is the same every time. */
const bounceOf = (code: number): number => Math.sin(code * 2.399963) * 0.5 + Math.sin(code * 7.1) * 0.5;

export function applyShape(model: FontModel, s: ShapeValues, cap: number): FontModel {
  if (isDefault(s)) return model;
  const k = model.metrics.unitsPerEm / 1000;
  const sx = s.width / 100;
  const sy = s.height / 100;
  const capS = cap * sy;
  const tan = Math.tan((s.slant * Math.PI) / 180);
  const wavelength = capS / s.waveLength;
  const bend = s.wave !== 0 || s.curve !== 0;

  const glyphs: GlyphModel[] = model.glyphs.map((g) => {
    const adv = g.advanceWidth * sx;
    const dy = s.bounce * k * bounceOf(g.unicode);
    const warp = (p: Point): Point => {
      let x = p.x * sx;
      let y = p.y * sy;
      if (s.curve !== 0 && adv > 0) {
        const u = (x - adv / 2) / (adv / 2);
        y += s.curve * k * Math.max(0, 1 - u * u) * (y / capS);
      }
      if (s.wave !== 0) {
        const a = s.wave * k;
        y += a * Math.sin((2 * Math.PI * x) / wavelength);
        x += a * 0.5 * Math.sin((2 * Math.PI * y) / wavelength);
      }
      x += y * tan;
      y += dy;
      x += (s.gap * k) / 2;
      return { x, y };
    };
    const contours = g.contours.map((c) => warpContour(bend ? subdivide(c, capS / 16) : c, warp));
    return { ...g, advanceWidth: Math.max(0, Math.round(adv + s.gap * k)), contours };
  });
  return { ...model, glyphs };
}
