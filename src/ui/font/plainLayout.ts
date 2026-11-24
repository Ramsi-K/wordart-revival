// Plain text box layout (R6.3): words wrapped, the largest size that fits, centred. Shared by the
// canvas text box, the Fill tool hit test, the shaped sticker layout and the sticker image.
import type { FontModel, GlyphModel } from '../../engine/types';
import { fitFontSize } from '../panels/boxes';
/** Same line height as the text box on the canvas. */
export const LINE_HEIGHT = 1.1;
export type StickerLine = { glyphs: GlyphModel[]; x: number; baseline: number };
/** Text laid out like the canvas text box: words wrapped, the largest size that fits, centred. */
export type StickerLayout = { size: number; lines: StickerLine[] };

/** Lay out `text` in a box of `w` x `h` canvas units, the way the text box does (R6.3). */
export function layoutSticker(model: FontModel, text: string, w: number, h: number): StickerLayout {
  const upm = model.metrics.unitsPerEm;
  const byChar = new Map(model.glyphs.map((g) => [g.char, g]));
  const space = byChar.get(' ')?.advanceWidth ?? upm / 4;
  // Characters the font does not have (digits, punctuation) are left out of the sticker.
  const words = text
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => [...word].map((ch) => byChar.get(ch)).filter((g): g is GlyphModel => !!g && g.char !== ' '));
  const units = (gs: GlyphModel[]) => gs.reduce((n, g) => n + g.advanceWidth, 0);
  const wrap = (size: number): { glyphs: GlyphModel[]; width: number }[] => {
    const k = size / upm;
    const lines: { glyphs: GlyphModel[]; width: number }[] = [];
    for (const word of words) {
      const ww = units(word) * k;
      const last = lines[lines.length - 1];
      if (last && last.width + space * k + ww <= w) {
        last.glyphs.push(byChar.get(' ') ?? { char: ' ', unicode: 32, advanceWidth: space, contours: [] }, ...word);
        last.width += space * k + ww;
      } else {
        lines.push({ glyphs: [...word], width: ww });
      }
    }
    return lines;
  };
  const fits = (size: number) => {
    const lines = wrap(size);
    return lines.every((l) => l.width <= w) && lines.length * LINE_HEIGHT * size <= h;
  };
  const size = fitFontSize(fits);
  const lines = wrap(size);
  const k = size / upm;
  const lineBox = LINE_HEIGHT * size;
  const content = (model.metrics.ascender - model.metrics.descender) * k;
  const top = (h - lines.length * lineBox) / 2;
  return {
    size,
    lines: lines.map((l, i) => ({
      glyphs: l.glyphs,
      x: (w - l.width) / 2,
      baseline: top + i * lineBox + (lineBox - content) / 2 + model.metrics.ascender * k,
    })),
  };
}

