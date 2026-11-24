// Live effect icons: the letter "A" rendered by the engine with only one effect on (R3.3).
import { DEFAULT_STYLE, applyStyle, capHeight } from '../../engine/style';
import type { FontModel } from '../../engine/types';
import { EFFECT_GROUPS } from '../controls/effectGroups';
import type { EffectGroup } from '../controls/effectGroups';
export type IconArt = {
  /** SVG path data in font units, Y up. Draw it inside `<g transform="scale(1 -1)">`. */
  d: string;
  /** SVG viewBox for the 24 x 24 icon, with Y already negated for the flip. */
  viewBox: string;
};
const num = (n: number): string => String(Math.round(n * 10) / 10);
/** The glyph "A" of `model` as an icon. A fixed frame around the cap height keeps size effects visible. */
export function iconArt(model: FontModel): IconArt | null {
  const g = model.glyphs.find((x) => x.char === 'A');
  if (!g || g.contours.length === 0) return null;
  const cap = capHeight(model);
  const side = cap * 1.5;
  const x0 = g.advanceWidth / 2 - side / 2;
  const top = cap * 1.2;
  let d = '';
  for (const c of g.contours) {
    d += `M${num(c.start.x)} ${num(c.start.y)}`;
    for (const s of c.segments) {
      d += s.kind === 'line'
        ? `L${num(s.to.x)} ${num(s.to.y)}`
        : `C${num(s.c1.x)} ${num(s.c1.y)} ${num(s.c2.x)} ${num(s.c2.y)} ${num(s.to.x)} ${num(s.to.y)}`;
    }
    d += 'Z';
  }
  return { d, viewBox: `${num(x0)} ${num(-top)} ${num(side)} ${num(side)}` };
}
const cache = new Map<string, IconArt | null>();
const key = (starterId: string, groupId: string) => `${starterId}/${groupId}`;
/** Cached icon, or undefined when it has not been computed yet. */
export function cachedIcon(starterId: string, groupId: string): IconArt | null | undefined {
  return cache.get(key(starterId, groupId));
}
/** Computes one icon (cached). The demo style is applied to the default style, never to the current one. */
export function computeIcon(model: FontModel, group: EffectGroup): IconArt | null {
  const k = key(model.starterId, group.id);
  if (cache.has(k)) return cache.get(k) ?? null;
  let art: IconArt | null = null;
  try {
    art = iconArt(applyStyle(model, group.demo(DEFAULT_STYLE)));
  } catch {
    art = null; // the icon stays a plain "A"
  }
  cache.set(k, art);
  return art;
}
type Idle = (cb: () => void) => () => void;
/** One callback per browser idle period, so opening the app never stalls (R15.2). */
export const whenIdle: Idle = (cb) => {
  const w = globalThis as unknown as {
    requestIdleCallback?: (f: () => void) => number;
    cancelIdleCallback?: (h: number) => void;
  };
  if (typeof w.requestIdleCallback === 'function') {
    const h = w.requestIdleCallback(cb);
    return () => w.cancelIdleCallback?.(h);
  }
  const t = setTimeout(cb, 0);
  return () => clearTimeout(t);
};
/**
 * Computes the icons of every group for `model`, one per idle period. `onIcon` runs after each.
 * Returns a cancel function.
 */
export function computeIconsLazily(model: FontModel, onIcon: () => void, idle: Idle = whenIdle): () => void {
  let i = 0;
  let cancel: (() => void) | null = null;
  let stopped = false;
  const step = () => {
    if (stopped) return;
    if (i >= EFFECT_GROUPS.length) return;
    computeIcon(model, EFFECT_GROUPS[i++]);
    onIcon();
    cancel = idle(step);
  };
  cancel = idle(step);
  return () => {
    stopped = true;
    cancel?.();
  };
}
