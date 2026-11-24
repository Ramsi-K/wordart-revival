// Flip (spec 4, R5): mirrored or upside-down letters.
import type { Contour, FontModel, GlyphModel, Point } from '../types';
import type { StageContext } from './context';
import { warpContour } from './contour-ops';
import { geometricDir, type TaggedSegment } from './tags';
import type { Effects } from './style';

const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

/**
 * Reverse a contour's direction and keep each edge's construction tag.
 * (`reverseContour` in geometry.ts drops tags, so Flip has its own.)
 */
export function reverseTagged(c: Contour): Contour {
  if (c.segments.length === 0) return c;
  const forward: TaggedSegment[] = [...(c.segments as TaggedSegment[])];
  if (!same(forward[forward.length - 1].to, c.start)) forward.push({ kind: 'line', to: c.start });
  const nodes: Point[] = [c.start, ...forward.map((s) => s.to)];
  const out: TaggedSegment[] = [];
  for (let i = forward.length - 1; i >= 0; i--) {
    const s = forward[i];
    const to = nodes[i];
    const tag = s.tag ?? geometricDir(nodes[i], s);
    out.push(s.kind === 'line' ? { kind: 'line', to, tag } : { kind: 'cubic', c1: s.c2, c2: s.c1, to, tag });
  }
  const end = out[out.length - 1];
  if (end.kind === 'line' && same(end.to, c.start)) out.pop();
  return { start: c.start, segments: out };
}

/**
 * Mirror: x' = advanceWidth - x. Upside down: y' = cap - y. A reflection
 * reverses every contour's direction, so every contour is reversed again to
 * keep the ink on the right. Not `normalizeWinding`: Outline and Inline rely on
 * their reversed contours (design, "Winding after Outline and Inline").
 */
export function applyFlip(model: FontModel, e: Effects['flip'], ctx: StageContext): FontModel {
  if (e === 'none') return model;
  const glyphs = model.glyphs.map((g): GlyphModel => {
    const f = e === 'mirror'
      ? (p: Point): Point => ({ x: g.advanceWidth - p.x, y: p.y })
      : (p: Point): Point => ({ x: p.x, y: ctx.cap - p.y });
    return { ...g, contours: g.contours.map((c) => reverseTagged(warpContour(c, f))) };
  });
  return { ...model, glyphs };
}
