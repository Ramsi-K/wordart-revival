import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadFont } from '../../engine/load';
import type { FontModel } from '../../engine/types';
import { STARTER_FONTS } from '../../fonts/catalog';
import { DEFAULT_DOC } from '../state/studio';
import { layoutSticker, renderSticker } from './sticker';
import { canvasChars } from './useEditedFont';
function starter(id: string): FontModel {
  const f = STARTER_FONTS.find((s) => s.id === id)!;
  const b = readFileSync(join(process.cwd(), 'public', 'fonts', id, f.file));
  return loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, id);
}
const bungee = starter('poppins');
const box = { w: 400, h: 120 };
const colors = { ...DEFAULT_DOC.colors, text: '#ff0000' };
const chars = (text: string) => layoutSticker(bungee, text, box.w, box.h).lines.flatMap((l) => l.glyphs.map((g) => g.char)).join('');
const ink = (text: string) => {
  const p = renderSticker(bungee, text, box, colors, 1);
  let n = 0;
  for (let i = 0; i < p.width * p.height; i++) if (p.rgba[i * 4 + 3] === 255 && p.rgba[i * 4] === 255 && p.rgba[i * 4 + 1] === 0) n++;
  return n;
};
describe('mixed-case text (spec 6 R7.1, R7.4)', () => {
  it('the layout keeps the typed case and leaves out characters outside the set', () => {
    expect(chars('Hello')).toBe('Hello');
    expect(chars('a1 b%')).toBe('a1 b');
  });
  it('capitals lay out as before', () => {
    expect(chars('MAKE')).toBe('MAKE');
  });
  it('the sticker has ink for lowercase, different from the same word in capitals', () => {
    expect(ink('hello')).toBeGreaterThan(200);
    expect(ink('hello')).not.toBe(ink('HELLO'));
  });
  it('the live font is built for the case typed', () => {
    expect(canvasChars('Ab', false)).toBe('Ab');
  });
});
