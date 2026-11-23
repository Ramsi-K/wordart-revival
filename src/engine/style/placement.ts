// Placement stage (spec 3, R4): bounce and gap between letters.
// Ported from the playground prototype (shape.ts, applyShape), after the warp.
import type { FontModel, GlyphModel } from '../types';
import type { StageContext } from './context';
import { warpContour } from './contour-ops';
import type { Style } from './style';

export type PlacementValues = Pick<Style['shape'], 'bounce' | 'gap'>;

/** A fixed pseudo-random height per letter in -1..1, so Bounce is the same every time. */
const bounceOf = (code: number): number => Math.sin(code * 2.399963) * 0.5 + Math.sin(code * 7.1) * 0.5;

export function applyPlacement(model: FontModel, s: PlacementValues, ctx: StageContext): FontModel {
  if (s.bounce === 0 && s.gap === 0) return model;
  const k = ctx.scale;
  const shift = (s.gap * k) / 2;
  const glyphs: GlyphModel[] = model.glyphs.map((g) => {
    const dy = s.bounce * k * bounceOf(g.unicode);
    const contours = g.contours.map((c) => warpContour(c, (p) => ({ x: p.x + shift, y: p.y + dy })));
    return { ...g, advanceWidth: Math.max(0, Math.round(g.advanceWidth + s.gap * k)), contours };
  });
  return { ...model, glyphs };
}
