// Sticker shape layout (R9a.1, R9a.9): a pure function from text metrics, box size and shape to a
// position, angle and scale for every letter. The shape applies to the whole text box: each line
// follows its own copy of the shape, the lines are stacked so they never overlap, and the whole block
// is then scaled and centred to fill the box. No React, no DOM, no font file; it only needs advances.
import type { FontModel, GlyphModel } from '../../engine/types';
import { LINE_HEIGHT, layoutSticker } from './plainLayout';
import type { StickerShape } from './stickerStyle';
/** Space between two shaped lines, as a share of the font size. */
const LINE_GAP = 0.06;
export type Rect = { x0: number; y0: number; x1: number; y1: number };
/** A letter placement. The anchor (x, y) is the middle of the letter's baseline, in box units, Y down. */
export type LetterPlacement = {
  /** Anchor of the letter. */
  x: number;
  y: number;
  /** Rotation in radians, clockwise on screen. */
  angle: number;
  /** Scale across and along the letter, as multiples of the straight layout size. */
  sx: number;
  sy: number;
  /** Position along the path, 0 to 1, in reading order. */
  t: number;
};
export type PlacedLetter = LetterPlacement & {
  glyph: GlyphModel;
  line: number;
  /** Horizontal scale from font units to box units (includes sx and the block fit). */
  kx: number;
  /** Vertical scale from font units to box units (includes sy and the block fit). */
  ky: number;
};
export type ShapedLayout = {
  /** Font size of the straight layout, before the shape and fit scale. */
  size: number;
  /** Even scale applied to the shaped block to fill the box (1 for Straight). The size drawn is `size * fit`. */
  fit: number;
  letters: PlacedLetter[];
  /** Bounds of each line's letter cells, and of the whole block, in box units. */
  lineBounds: Rect[];
  bounds: Rect;
};
/** Vertical metrics, in the same units as the advances. `mid` is the cell's vertical centre, Y down from the baseline. */
export type LineMetrics = { size: number; mid: number };
const TAU = Math.PI * 2;
/**
 * Placements of one line in a local frame: x runs from 0 along the line, the baseline of the straight
 * line is y = 0. `advances` are the letter widths in box units, `m` the vertical metrics.
 * `span` is the length of the shape's path (the longest line of the block, default this line):
 * a shorter line sits centred on the same path, so all lines of a block follow parallel copies of
 * one shape instead of each line being bent on its own (Ramsi, Day 4: scattered Wave tiles).
 */
export function shapeLine(
  shape: StickerShape, advances: readonly number[], m: LineMetrics, span?: number, aspect = 1,
): LetterPlacement[] {
  const n = advances.length;
  const own = advances.reduce((a, b) => a + b, 0) || 1;
  const total = Math.max(span ?? own, own);
  const offset = (total - own) / 2;
  const h = m.size * LINE_HEIGHT;
  const out: LetterPlacement[] = [];
  let cum = offset;
  // Positions along the unscaled path.
  const us = advances.map((a) => {
    const u = (cum + a / 2) / total;
    cum += a;
    return u;
  });
  // Shapes that scale letters step along the line by the scaled advances.
  const scaled = (k: (u: number) => number, kyOf: (u: number) => number = k): { x: number; sx: number; sy: number }[] => {
    let pen = 0;
    return advances.map((a, i) => {
      const sx = k(us[i]);
      const x = pen + (a * sx) / 2;
      pen += a * sx;
      return { x, sx, sy: kyOf(us[i]) };
    });
  };
  const centred = (sy: number) => sy * -m.mid; // anchor y that keeps the cell's centre on y = 0
  for (let i = 0; i < n; i++) {
    const u = us[i];
    const x = us[i] * total;
    let p: Omit<LetterPlacement, 't'> = { x, y: 0, angle: 0, sx: 1, sy: 1 };
    switch (shape) {
      case 'straight':
        break;
      case 'archUp':
      case 'archDown': {
        const theta = (u - 0.5) * 1.4;
        const r = total / 1.4;
        const down = shape === 'archUp';
        p = {
          x: r * Math.sin(theta), y: (down ? 1 : -1) * r * (1 - Math.cos(theta)),
          angle: down ? theta : -theta, sx: 1, sy: 1,
        };
        break;
      }
      case 'circle': {
        // An oval as wide as `aspect` times its height (1 = a circle), letters evenly spaced along it.
        // The text covers CIRCLE_SWEEP of the ring with its middle at the top, so it reads left to right
        // over the top and leaves a gap at the bottom instead of upside-down letters (Ramsi, Day 4).
        const v = (((u - 0.5) * CIRCLE_SWEEP) % 1 + 1) % 1;
        const e = ellipseAt(v, aspect, total / CIRCLE_SWEEP);
        p = { x: e.x, y: e.y, angle: e.angle, sx: 1, sy: 1 };
        break;
      }
      case 'wave':
      case 'doubleWave': {
        const periods = shape === 'wave' ? 1 : 2;
        // The wave height follows the path length, so short lines get a gentle wave, not a zigzag.
        const amp = Math.min((shape === 'wave' ? 0.5 : 0.35) * h, (shape === 'wave' ? 0.12 : 0.07) * total);
        const w = TAU * periods;
        // Letters stay upright and ride the wave, as in WordArt's Wave shapes. Rotating them to the
        // slope made neighbours on short lines crash into each other (Ramsi, Day 4).
        p = { x, y: -amp * Math.sin(w * u), angle: 0, sx: 1, sy: 1 };
        break;
      }
      case 'slantUp': {
        const slope = 0.3;
        p = { x, y: -slope * (x - total / 2), angle: -Math.atan(slope), sx: 1, sy: 1 };
        break;
      }
      case 'chevronUp': {
        const slope = 0.25;
        p = {
          x, y: -slope * (total / 2 - Math.abs(x - total / 2)),
          angle: x < total / 2 ? -Math.atan(slope) : Math.atan(slope), sx: 1, sy: 1,
        };
        break;
      }
      case 'canUp': {
        const amp = 0.3 * h;
        p = { x, y: -amp * Math.sin(Math.PI * u), angle: Math.atan((-amp * Math.PI * Math.cos(Math.PI * u)) / total), sx: 1, sy: 1.5 };
        break;
      }
      case 'cascadeUp':
      case 'inflate':
      case 'deflate':
      case 'fadeRight':
        break;
    }
    out.push({ ...p, t: u });
  }
  // The four shapes that change the step between letters.
  const stepped =
    shape === 'cascadeUp' ? scaled((u) => 0.65 + 0.6 * u)
    : shape === 'inflate' ? scaled((u) => 0.5 + 0.6 * Math.sin(Math.PI * u))
    : shape === 'deflate' ? scaled((u) => 1.05 - 0.4 * Math.sin(Math.PI * u))
    : shape === 'fadeRight' ? scaled((u) => 1 - 0.3 * u, (u) => 1 - 0.6 * u)
    : null;
  if (stepped) {
    stepped.forEach((s, i) => {
      const slope = shape === 'cascadeUp' ? 0.18 : 0.3;
      out[i] =
        shape === 'cascadeUp'
          ? { x: s.x, y: -slope * s.x, angle: -Math.atan(slope), sx: s.sx, sy: s.sy, t: us[i] }
          : { x: s.x, y: centred(s.sy), angle: 0, sx: s.sx, sy: s.sy, t: us[i] };
    });
  }
  return out;
}
const ELLIPSE_STEPS = 720;
/** Share of the ring the Circle text covers (300 degrees). */
const CIRCLE_SWEEP = 300 / 360;
/** Point and tangent angle at share `u` of the way round an oval whose perimeter is `perimeter`, starting at the top, clockwise. */
function ellipseAt(u: number, aspect: number, perimeter: number): { x: number; y: number; angle: number } {
  const a = Math.max(1, aspect);
  const pt = (phi: number) => [a * Math.sin(phi), -Math.cos(phi)] as const;
  const cum: number[] = [0];
  let [px, py] = pt(0);
  for (let i = 1; i <= ELLIPSE_STEPS; i++) {
    const [x, y] = pt((i / ELLIPSE_STEPS) * TAU);
    cum.push(cum[i - 1] + Math.hypot(x - px, y - py));
    px = x; py = y;
  }
  const len = cum[ELLIPSE_STEPS];
  const target = Math.min(Math.max(u, 0), 1) * len;
  let i = 1;
  while (i < ELLIPSE_STEPS && cum[i] < target) i++;
  const f = (target - cum[i - 1]) / Math.max(cum[i] - cum[i - 1], 1e-12);
  const phi = ((i - 1 + f) / ELLIPSE_STEPS) * TAU;
  const ry = perimeter / len;
  const [x, y] = pt(phi);
  return { x: x * ry, y: y * ry, angle: Math.atan2(Math.sin(phi), a * Math.cos(phi)) };
}
/** The four corners of a letter's cell after its placement, in box units. */
function cellCorners(p: LetterPlacement, advance: number, m: LineMetrics): [number, number][] {
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
  const half = (advance * p.sx) / 2;
  const top = (m.mid - (LINE_HEIGHT * m.size) / 2) * p.sy;
  const bottom = (m.mid + (LINE_HEIGHT * m.size) / 2) * p.sy;
  return ([[-half, top], [half, top], [half, bottom], [-half, bottom]] as const).map(([px, py]) => [
    p.x + cos * px - sin * py,
    p.y + sin * px + cos * py,
  ]);
}
const emptyRect = (): Rect => ({ x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
function grow(r: Rect, x: number, y: number): void {
  r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x);
  r.y0 = Math.min(r.y0, y); r.y1 = Math.max(r.y1, y);
}
/**
 * Lay out `text` in a box of `w` x `h` in the given sticker shape. Straight is exactly the plain
 * text box layout. The other shapes fill the box: lines are stacked without overlap, then the block
 * is scaled evenly (up or down) and centred.
 */
export function layoutShaped(model: FontModel, text: string, box: { w: number; h: number }, shape: StickerShape): ShapedLayout {
  if (shape === 'straight') return layoutShapedWrapped(model, text, box, shape, box);
  // A shape changes the block's proportions, so the text box's own line breaks are often not the
  // best ones (two slanted lines end up tiny). Try a few wrap widths and keep the layout that draws
  // the letters biggest (Ramsi, Day 4: tiny gallery tiles).
  let best: ShapedLayout | null = null;
  for (const k of WRAP_TRIES) {
    const l = layoutShapedWrapped(model, text, box, shape, { w: box.w * k, h: box.h });
    if (!best || l.size * l.fit > best.size * best.fit + EPS_SIZE) best = l;
  }
  return best!;
}
/** Wrap widths tried for shaped text, as multiples of the box width. 1 comes first so it wins ties. */
const WRAP_TRIES = [1, 0.6, 0.8, 1.3, 1.7, 2.2, 3] as const;
const EPS_SIZE = 1e-6;
function layoutShapedWrapped(
  model: FontModel, text: string, box: { w: number; h: number }, shape: StickerShape, wrapBox: { w: number; h: number },
): ShapedLayout {
  const plain = layoutSticker(model, text, wrapBox.w, wrapBox.h);
  const upm = model.metrics.unitsPerEm;
  const k0 = plain.size / upm;
  const mid = (-(model.metrics.ascender + model.metrics.descender) / 2) * k0;
  const m: LineMetrics = { size: plain.size, mid };
  type Local = { glyph: GlyphModel; p: LetterPlacement }[];
  // Circle puts the whole text on one ring, like WordArt; wrapped lines are joined with a space.
  const space: GlyphModel = model.glyphs.find((g) => g.char === ' ') ?? { char: ' ', unicode: 32, advanceWidth: upm / 4, contours: [] };
  const sourceLines =
    shape === 'circle' && plain.lines.length > 1
      ? [{ ...plain.lines[0], glyphs: plain.lines.flatMap((l, i) => (i === 0 ? l.glyphs : [space, ...l.glyphs])) }]
      : plain.lines;
  const widths = sourceLines.map((l) => l.glyphs.reduce((n, g) => n + g.advanceWidth * k0, 0));
  const span = Math.max(1e-6, ...widths);
  const lines: Local[] = sourceLines.map((line) => {
    if (shape === 'straight') {
      let pen = line.x;
      return line.glyphs.map((glyph) => {
        const adv = glyph.advanceWidth * k0;
        const p: LetterPlacement = { x: pen + adv / 2, y: line.baseline, angle: 0, sx: 1, sy: 1, t: 0 };
        pen += adv;
        return { glyph, p };
      });
    }
    // Waves read best when every line makes its own whole wave; the other shapes share one path.
    const wavy = shape === 'wave' || shape === 'doubleWave';
    const aspect = shape === 'circle' ? Math.min(Math.max(box.w / Math.max(box.h, 1e-6), 1), 2) : 1;
    const placed = shapeLine(shape, line.glyphs.map((g) => g.advanceWidth * k0), m, wavy ? undefined : span, aspect);
    return line.glyphs.map((glyph, i) => ({ glyph, p: placed[i] }));
  });
  let fit = 1;
  const letters: PlacedLetter[] = [];
  const lineBounds: Rect[] = [];
  if (shape === 'straight') {
    lines.forEach((l, li) => {
      const r = emptyRect();
      l.forEach(({ glyph, p }) => {
        for (const [x, y] of cellCorners(p, glyph.advanceWidth * k0, m)) grow(r, x, y);
        letters.push({ ...p, glyph, line: li, kx: k0, ky: k0 });
      });
      lineBounds.push(r);
    });
  } else {
    // Local bounds of each line, then stack them top to bottom, centred on the same vertical axis.
    const local = lines.map((l) => {
      const r = emptyRect();
      for (const { glyph, p } of l) for (const [x, y] of cellCorners(p, glyph.advanceWidth * k0, m)) grow(r, x, y);
      return r;
    });
    let top = 0;
    const shifts = local.map((r) => {
      const dx = -(r.x0 + r.x1) / 2;
      const dy = top - r.y0;
      top += r.y1 - r.y0 + LINE_GAP * plain.size;
      return { dx, dy };
    });
    const block = emptyRect();
    local.forEach((r, i) => {
      grow(block, r.x0 + shifts[i].dx, r.y0 + shifts[i].dy);
      grow(block, r.x1 + shifts[i].dx, r.y1 + shifts[i].dy);
    });
    const bw = Math.max(block.x1 - block.x0, 1e-6), bh = Math.max(block.y1 - block.y0, 1e-6);
    const f = Math.min(box.w / bw, box.h / bh);
    fit = f;
    const cx = (block.x0 + block.x1) / 2, cy = (block.y0 + block.y1) / 2;
    const place = (x: number, y: number): [number, number] => [box.w / 2 + (x - cx) * f, box.h / 2 + (y - cy) * f];
    lines.forEach((l, li) => {
      const r = emptyRect();
      for (const { glyph, p } of l) {
        const [x, y] = place(p.x + shifts[li].dx, p.y + shifts[li].dy);
        const q: LetterPlacement = { ...p, x, y, sx: p.sx * f, sy: p.sy * f };
        // Cell corners use the scale relative to the unscaled font size, so f is included in sx, sy.
        for (const [cx2, cy2] of cellCorners(q, glyph.advanceWidth * k0, m)) grow(r, cx2, cy2);
        letters.push({ ...q, glyph, line: li, kx: k0 * q.sx, ky: k0 * q.sy });
      }
      lineBounds.push(r);
    });
  }
  const bounds = emptyRect();
  for (const r of lineBounds) {
    grow(bounds, r.x0, r.y0);
    grow(bounds, r.x1, r.y1);
  }
  if (lineBounds.length === 0) return { size: plain.size, fit, letters, lineBounds, bounds: { x0: 0, y0: 0, x1: 0, y1: 0 } };
  return { size: plain.size, fit, letters, lineBounds, bounds };
}
/** Maps a point of a glyph (font units, Y up) to box units for a placed letter. */
export function letterMap(l: PlacedLetter): (gx: number, gy: number) => [number, number] {
  const cos = Math.cos(l.angle), sin = Math.sin(l.angle);
  const half = l.glyph.advanceWidth / 2;
  return (gx, gy) => {
    const px = (gx - half) * l.kx;
    const py = -gy * l.ky;
    return [l.x + cos * px - sin * py, l.y + sin * px + cos * py];
  };
}
