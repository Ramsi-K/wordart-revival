// Inline (spec 4, R7): a thin gap running inside every stroke. Two inner
// shapes, a at the inset and b at inset + line width, are added: a reversed
// (cuts the ink out) and b as it is (puts the ink back), so under the nonzero
// fill rule only the band between them is empty. Where a stroke is thinner than
// 2 * inset + width both shapes collapse to the middle and no gap appears.
// Nothing may call normalizeWinding after this.
import type { FontModel, GlyphModel } from '../types';
import type { StageContext } from './context';
import { subdivide } from './contour-ops';
import { reverseTagged } from './flip';
import { offsetGlyph } from './stroke';
import type { Effects } from './style';
export function applyInline(model: FontModel, e: Effects['inline'], ctx: StageContext): FontModel {
  if (!e.on) return model;
  const d = e.inset * ctx.scale;
  const w = e.width * ctx.scale;
  const glyphs = model.glyphs.map((g): GlyphModel => {
    if (g.contours.length === 0) return g;
    // Cut into short pieces first, as Outline does, so thickness is measured often enough.
    const cut: GlyphModel = { ...g, contours: g.contours.map((c) => subdivide(c, ctx.cap / 16)) };
    const a = offsetGlyph(cut, (t) => (t < 2 * d + w ? t / 2 : d), ctx);
    const b = offsetGlyph(cut, (t) => (t < 2 * d + w ? t / 2 : d + w), ctx);
    return { ...g, contours: [...g.contours, ...a.contours.map(reverseTagged), ...b.contours] };
  });
  return { ...model, glyphs };
}
