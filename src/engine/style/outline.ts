// Outline (spec 4, R6): hollow letters. The inner shape (every contour moved
// into the ink by the wall) is added reversed, so under the nonzero fill rule
// its inside is cut out and a band of the wall's width follows every edge.
// Where a stroke is thinner than two walls the inner shape has no width and
// the stroke stays solid. Nothing may call normalizeWinding after this.
import type { FontModel, GlyphModel } from '../types';
import type { StageContext } from './context';
import { subdivide } from './contour-ops';
import { reverseTagged } from './flip';
import { offsetGlyph } from './stroke';
import type { Effects } from './style';

export function applyOutline(model: FontModel, e: Effects['outline'], ctx: StageContext): FontModel {
  if (!e.on) return model;
  const wall = e.wall * ctx.scale;
  const glyphs = model.glyphs.map((g): GlyphModel => {
    if (g.contours.length === 0) return g;
    // Stroke thickness is measured at on-curve points. A starter O can have a
    // single curve from a hairline to a thick stem, which would give the stem
    // the hairline's thickness, so the inner shape is cut into short pieces first.
    const cut: GlyphModel = { ...g, contours: g.contours.map((c) => subdivide(c, ctx.cap / 16)) };
    const inner = offsetGlyph(cut, (t) => Math.min(wall, t / 2), ctx);
    return { ...g, contours: [...g.contours, ...inner.contours.map(reverseTagged)] };
  });
  return { ...model, glyphs };
}
