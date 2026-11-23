// Finish stage (spec 4): effects applied after Warp and before Placement (melt, rough, pixel).
import type { FontModel } from '../types';
import type { StageContext } from './context';
import type { Effects } from './style';

/** Empty until the effect tasks fill it in. Returns its input object while every Finish effect is off. */
export function applyFinish(model: FontModel, _effects: Effects, _ctx: StageContext): FontModel {
  return model;
}
