// Surprise WordArt (Ramsi, Day 4): a random sticker style for the same font. Pure and seeded, so the
// same seed always gives the same look. It never touches the font style; Surprise font does that.
import { PALETTE } from '../panels/Palette';
import { FILL_DIRECTIONS, STICKER_RANGES, STICKER_SHAPES } from './stickerStyle';
import type { StickerStyle } from './stickerStyle';
/** Small seeded generator (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const BRIGHT = PALETTE.map((c) => c.hex).filter((h) => h !== '#000000' && h !== '#808080' && h !== '#c0c0c0');
const DARK = ['#000000', '#000080', '#400040', '#202020', '#004040', '#800000'];
/** A random sticker style and letter colour. Every shape except Straight can come up. */
export function surpriseSticker(seed: number): { sticker: StickerStyle; textColor: string } {
  const r = rng(seed);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length];
  const int = (min: number, max: number) => Math.round(min + r() * (max - min));
  const shapes = STICKER_SHAPES.filter((s) => s !== 'straight');
  const textColor = pick(BRIGHT);
  let to = pick(BRIGHT);
  if (to === textColor) to = pick(DARK);
  const R = STICKER_RANGES;
  const sticker: StickerStyle = {
    shape: pick(shapes),
    fill: { kind: r() < 0.6 ? 'gradient' : 'solid', from: textColor, to, direction: pick(FILL_DIRECTIONS) },
    outline: { on: r() < 0.5, color: pick([...DARK, '#ffffff']), width: int(R.outline.width.min + 2, 10) },
    depth: { on: r() < 0.45, angle: pick([45, 90, 135, -45]), length: int(8, 24), color: pick(DARK), shade: r() < 0.7 },
    shadow: { on: r() < 0.5, dx: int(-12, 12), dy: int(4, 14), blur: int(0, 14), color: pick(DARK) },
  };
  return { sticker, textColor };
}
