// Warp stage (spec 3, R4): stretch, curve, wave, slant.
// Ported from the playground prototype (shape.ts, applyShape); the order of
// operations is unchanged. Bounce and gap moved to placement.ts.
import type { FontModel, GlyphModel, Point } from '../types';
import type { StageContext } from './context';
import { subdivide, warpContour } from './contour-ops';
import type { Effects, Style } from './style';
import { applyFlip } from './flip';
import { applyTwist } from './twist';

export type WarpValues = Pick<Style['shape'], 'width' | 'height' | 'slant' | 'wave' | 'waveLength' | 'curve'>;

const isDefaultWarp = (s: WarpValues): boolean =>
  s.width === 100 && s.height === 100 && s.slant === 0 && s.wave === 0 && s.curve === 0; // waveLength alone changes nothing

export function applyWarp(model: FontModel, s: WarpValues, ctx: StageContext): FontModel {
  if (isDefaultWarp(s)) return model;
  const k = ctx.scale;
  const sx = s.width / 100;
  const sy = s.height / 100;
  const capS = ctx.cap * sy;
  const tan = Math.tan((s.slant * Math.PI) / 180);
  const wavelength = capS / s.waveLength;
  const bend = s.wave !== 0 || s.curve !== 0;
  const glyphs: GlyphModel[] = model.glyphs.map((g) => {
    const adv = g.advanceWidth * sx;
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
      return { x, y };
    };
    const contours = g.contours.map((c) => warpContour(bend ? subdivide(c, capS / 16) : c, warp));
    return { ...g, advanceWidth: Math.max(0, Math.round(adv)), contours };
  });
  return { ...model, glyphs };
}

/** Warp stage effects, applied after the spec 3 warp: twist, then flip. */
export function applyWarpEffects(model: FontModel, effects: Effects, ctx: StageContext): FontModel {
  return applyFlip(applyTwist(model, effects.twist, ctx), effects.flip, ctx);
}
