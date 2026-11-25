// The style pipeline (spec 3, R1): Base, Stroke, Warp, Finish, Placement, then metrics.
import type { FontModel, GlyphModel } from '../types';
import { applyBase } from './base';
import { CHARSET } from '../charset';
import type { StageContext } from './context';
import { capHeight, fitMetrics, measureZones } from './metrics';
import type { Zones } from './metrics';
import { applyPlacement } from './placement';
import { applyFinish } from './finish';
import { applyStroke, applyStrokeEffects } from './stroke';
import { isDefaultStyle, type Style } from './style';
import { tagModel } from './tags';
import { applyWarp, applyWarpEffects } from './warp';

/** The letters Top and Bottom measure: H and x (cap, x-height), b d h k l (ascender), g j p q y (descender). */
const ZONE_CHARS = 'Hxbdhklgjpqy';
const zoneCache = new WeakMap<FontModel, Map<string, Zones>>();
/**
 * Zones of the Base output (spec 6, design 5), computed from the 12 measuring glyphs only and
 * cached per starter and Base values. Equal to measureZones of the full Base output.
 */
export function zonesFor(starter: FontModel, base: Style['base']): Zones {
  const key = JSON.stringify(base);
  let byBase = zoneCache.get(starter);
  if (!byBase) zoneCache.set(starter, (byBase = new Map()));
  const hit = byBase.get(key);
  if (hit) return hit;
  const few: FontModel = { ...starter, glyphs: starter.glyphs.filter((g) => ZONE_CHARS.includes(g.char)) };
  const ctx: StageContext = { cap: capHeight(starter), zones: measureZones(few), scale: starter.metrics.unitsPerEm / 1000 };
  const zones = measureZones(applyBase(tagModel(few), base, ctx));
  byBase.set(key, zones);
  return zones;
}
export type ApplyOptions = {
  /** Build only these characters (and space). Their glyphs equal the same glyphs of a full build. */
  chars?: string;
  /** Zones of the full starter's Base output (`zonesFor`). Looked up when `chars` is given without them. */
  zones?: Zones;
};
/**
 * Apply a style to a starter font. Always starts from the starter (R1.4).
 * The default style returns the starter object itself (R1.3).
 * With `chars` only those glyphs go through the stages; the zones still come from the full
 * starter, so a subset never changes how a glyph looks (spec 6 R6).
 */
export function applyStyle(starter: FontModel, style: Style, opts: ApplyOptions = {}): FontModel {
  if (isDefaultStyle(style)) return starter;
  const ctx: StageContext = { cap: capHeight(starter), zones: measureZones(starter), scale: starter.metrics.unitsPerEm / 1000 };
  const { chars } = opts;
  const source = chars === undefined ? starter : { ...starter, glyphs: starter.glyphs.filter((g) => g.char === ' ' || chars.includes(g.char)) };
  const tagged = tagModel(source);
  const based = applyBase(tagged, style.base, ctx);
  // As in the prototype, Bottom and Top tapers measure the body (cap height, x-height for
  // lowercase) on the Base output (an Arch envelope makes H taller). Golden Cathedral depends on it.
  const zones = opts.zones ?? (chars === undefined ? measureZones(based) : zonesFor(starter, style.base));
  const stroked = applyStroke(based, style, { ...ctx, cap: zones.cap, zones });
  const strokeFx = applyStrokeEffects(stroked, style.effects, ctx);
  const warped = applyWarpEffects(applyWarp(strokeFx, style.shape, ctx), style.effects, ctx);
  const finished = applyFinish(warped, style.effects, ctx);
  const placed = applyPlacement(finished, style.shape, ctx);
  return fitMetrics(placed, starter.metrics);
}
export type ChunkOptions = {
  /** Characters per chunk. Default 10. */
  size?: number;
  /** Awaited between chunks, so the caller can hand control back to the browser. */
  yieldTo?: () => Promise<void>;
  /** Called after each chunk with the characters built so far and the total. */
  onProgress?: (done: number, total: number) => void;
};
/**
 * The full character set built in chunks. The result equals `applyStyle(starter, style)`:
 * stages work glyph by glyph and the zones come from the full starter.
 */
export async function applyStyleChunked(starter: FontModel, style: Style, opts: ChunkOptions = {}): Promise<FontModel> {
  if (isDefaultStyle(style)) return starter;
  const size = opts.size ?? 10;
  const zones = zonesFor(starter, style.base);
  const byChar = new Map<string, GlyphModel>();
  for (let i = 0; i < CHARSET.length; i += size) {
    const part = applyStyle(starter, style, { chars: CHARSET.slice(i, i + size), zones });
    for (const g of part.glyphs) if (!byChar.has(g.char)) byChar.set(g.char, g);
    opts.onProgress?.(Math.min(i + size, CHARSET.length), CHARSET.length);
    if (opts.yieldTo && i + size < CHARSET.length) await opts.yieldTo();
  }
  const glyphs = starter.glyphs.map((g) => byChar.get(g.char) ?? g);
  return fitMetrics({ ...starter, glyphs }, starter.metrics);
}
