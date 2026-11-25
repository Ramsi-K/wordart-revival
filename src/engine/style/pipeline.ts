// The style pipeline (spec 3, R1): Base, Stroke, Warp, Finish, Placement, then metrics.
import type { FontModel } from '../types';
import { applyBase } from './base';
import type { StageContext } from './context';
import { capHeight, fitMetrics, measureZones } from './metrics';
import { applyPlacement } from './placement';
import { applyFinish } from './finish';
import { applyStroke, applyStrokeEffects } from './stroke';
import { isDefaultStyle, type Style } from './style';
import { tagModel } from './tags';
import { applyWarp, applyWarpEffects } from './warp';

/**
 * Apply a style to a starter font. Always starts from the starter (R1.4).
 * The default style returns the starter object itself (R1.3).
 */
export function applyStyle(starter: FontModel, style: Style): FontModel {
  if (isDefaultStyle(style)) return starter;
  const ctx: StageContext = { cap: capHeight(starter), zones: measureZones(starter), scale: starter.metrics.unitsPerEm / 1000 };
  const tagged = tagModel(starter);
  const based = applyBase(tagged, style.base, ctx);
  // As in the prototype, Bottom and Top tapers measure the body (cap height, x-height for
  // lowercase) on the Base output (an Arch envelope makes H taller). Golden Cathedral depends on it.
  const stroked = applyStroke(based, style, { ...ctx, cap: capHeight(based), zones: measureZones(based) });
  const strokeFx = applyStrokeEffects(stroked, style.effects, ctx);
  const warped = applyWarpEffects(applyWarp(strokeFx, style.shape, ctx), style.effects, ctx);
  const finished = applyFinish(warped, style.effects, ctx);
  const placed = applyPlacement(finished, style.shape, ctx);
  return fitMetrics(placed, starter.metrics);
}
