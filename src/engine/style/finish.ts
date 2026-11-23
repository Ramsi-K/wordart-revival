// Finish stage (spec 4): effects applied after Warp and before Placement (melt, rough, pixel).
import type { FontModel } from '../types';
import type { StageContext } from './context';
import { applyMelt } from './melt';
import type { Effects } from './style';
/** Melt, then (later tasks) rough and pixel. Returns its input object while every Finish effect is off. */
export function applyFinish(model: FontModel, effects: Effects, ctx: StageContext): FontModel {
  return applyMelt(model, effects.melt, ctx);
}
