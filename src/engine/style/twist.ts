// Twist (spec 4, R2): letters spiral, rotating more the higher the point.
import type { FontModel, GlyphModel, Point } from '../types';
import type { StageContext } from './context';
import { subdivide, warpContour } from './contour-ops';
import { inkBounds, smoothstep } from './effects-util';
import type { Effects } from './style';

export function applyTwist(model: FontModel, e: Effects['twist'], ctx: StageContext): FontModel {
  if (e.angle === 0) return model;
  const { cap } = ctx;
  const full = (e.angle * Math.PI) / 180;
  const glyphs = model.glyphs.map((g): GlyphModel => {
    const bounds = inkBounds(g);
    if (!bounds) return g;
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = cap / 2;
    const move = (p: Point): Point => {
      const a = full * smoothstep(p.y / cap); // 0 at the baseline, the full angle at cap height
      if (a === 0) return p;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const dx = p.x - cx;
      const dy = p.y - cy;
      return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
    };
    return { ...g, contours: g.contours.map((c) => warpContour(subdivide(c, cap / 16), move)) };
  });
  return { ...model, glyphs };
}
