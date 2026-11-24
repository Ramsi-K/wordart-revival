// Finish stage (spec 4): effects applied after Warp and before Placement (melt, rough, pixel).
import type { FontModel } from '../types';
import type { StageContext } from './context';
import { applyMelt } from './melt';
import { applyPixel } from './pixel';
import { applyRough } from './rough';
import type { Effects } from './style';
/** Melt, then rough, then pixel. Returns its input object while every Finish effect is off. */
export function applyFinish(model: FontModel, effects: Effects, ctx: StageContext): FontModel {
  return applyPixel(applyRough(applyMelt(model, effects.melt, ctx), effects.rough, ctx), effects.pixel, ctx);
}
