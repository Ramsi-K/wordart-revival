import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadFont } from '../../engine/load';
import type { FontModel } from '../../engine/types';
import { STARTER_FONTS } from '../../fonts/catalog';
import { DEFAULT_DOC } from '../state/studio';
import { renderSticker } from './sticker';
import { DEFAULT_STICKER, STICKER_SHAPES } from './stickerStyle';
import type { StickerStyle } from './stickerStyle';
function starter(id: string): FontModel {
  const f = STARTER_FONTS.find((s) => s.id === id)!;
  const b = readFileSync(join(process.cwd(), 'public', 'fonts', id, f.file));
  return loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, id);
}
const bungee = starter('bungee');
const box = { w: 300, h: 100 };
const colors = { ...DEFAULT_DOC.colors, text: '#ff0000' };
const draw = (sticker: StickerStyle, c = colors) => renderSticker(bungee, 'WAVE', box, c, 1, sticker);
const count = (p: ReturnType<typeof draw>, f: (r: number, g: number, b: number, a: number) => boolean) => {
  let n = 0;
  for (let i = 0; i < p.width * p.height; i++) if (f(p.rgba[i * 4], p.rgba[i * 4 + 1], p.rgba[i * 4 + 2], p.rgba[i * 4 + 3])) n++;
  return n;
};
describe('sticker image with a sticker style (R9a, R12.2)', () => {
  it('the default sticker style is the plain sticker', () => {
    const a = renderSticker(bungee, 'WAVE', box, colors, 1);
    const b = draw(DEFAULT_STICKER);
    expect(b.width).toBe(a.width);
    expect(Buffer.from(b.rgba).equals(Buffer.from(a.rgba))).toBe(true);
  });
  it('every shape renders inside a finite image with ink in it', () => {
    for (const shape of STICKER_SHAPES) {
      const p = draw({ ...DEFAULT_STICKER, shape });
      expect(p.width).toBeGreaterThan(0);
      expect(count(p, (r, g, b, a) => a === 255 && r === 255 && g === 0 && b === 0), shape).toBeGreaterThan(200);
    }
  });
  it('a gradient fill changes colour across the box, top to bottom', () => {
    const p = draw({ ...DEFAULT_STICKER, fill: { kind: 'gradient', from: '#00ff00', to: '#0000ff', direction: 'down' } });
    let topG = 0, bottomB = 0, redLeft = 0;
    for (let y = 0; y < p.height; y++) {
      for (let x = 0; x < p.width; x++) {
        const i = (y * p.width + x) * 4;
        if (p.rgba[i + 3] !== 255) continue;
        if (p.rgba[i] === 255 && p.rgba[i + 1] === 255) continue; // white pixels
        if (p.rgba[i] > 200 && p.rgba[i + 1] < 100 && p.rgba[i + 2] < 100) redLeft++;
        if (y < p.height * 0.35 && p.rgba[i + 1] > p.rgba[i + 2]) topG++;
        if (y > p.height * 0.65 && p.rgba[i + 2] > p.rgba[i + 1]) bottomB++;
      }
    }
    expect(redLeft).toBe(0);
    expect(topG).toBeGreaterThan(100);
    expect(bottomB).toBeGreaterThan(100);
  });
  it('an outline paints the outline colour', () => {
    const p = draw({ ...DEFAULT_STICKER, outline: { on: true, color: '#00ff00', width: 8 } });
    expect(count(p, (r, g, b, a) => a === 255 && g === 255 && r === 0 && b === 0)).toBeGreaterThan(300);
  });
  it('the image is cropped to include the 3D depth and the shadow (R12.2)', () => {
    const plain = draw(DEFAULT_STICKER);
    const deep = draw({ ...DEFAULT_STICKER, depth: { on: true, angle: 45, length: 40, color: '#00ff00', shade: false } });
    expect(count(deep, (r, g, b, a) => a === 255 && g === 255 && r === 0 && b === 0)).toBeGreaterThan(300);
    const shadowed = draw({ ...DEFAULT_STICKER, shape: 'straight', shadow: { on: true, dx: 30, dy: 30, blur: 0, color: '#0000ff' } });
    expect(count(shadowed, (r, g, b, a) => a === 255 && b === 255 && r === 0 && g === 0)).toBeGreaterThan(300);
    // Pushing the 3D side and the shadow far down and right grows the image beyond the plain one.
    const far = draw({
      ...DEFAULT_STICKER,
      depth: { on: true, angle: 45, length: 60, color: '#808080', shade: true },
      shadow: { on: true, dx: 30, dy: 30, blur: 10, color: '#000000' },
    });
    expect(far.width).toBeGreaterThanOrEqual(plain.width);
    expect(far.height).toBeGreaterThan(plain.height - 1);
    // Nothing reaches the image edge: the crop leaves the last rows and columns empty.
    for (const p of [deep, far, shadowed]) {
      for (let x = 0; x < p.width; x++) {
        expect(p.rgba[x * 4 + 3]).toBe(0);
        expect(p.rgba[((p.height - 1) * p.width + x) * 4 + 3]).toBe(0);
      }
      for (let y = 0; y < p.height; y++) {
        expect(p.rgba[y * p.width * 4 + 3]).toBe(0);
        expect(p.rgba[(y * p.width + p.width - 1) * 4 + 3]).toBe(0);
      }
    }
  });
  it('a blurred shadow is softer than a hard one', () => {
    const hard = draw({ ...DEFAULT_STICKER, shadow: { on: true, dx: 20, dy: 20, blur: 0, color: '#0000ff' } });
    const soft = draw({ ...DEFAULT_STICKER, shadow: { on: true, dx: 20, dy: 20, blur: 20, color: '#0000ff' } });
    const partial = (p: typeof hard) => count(p, (r, _g, b, a) => a > 10 && a < 245 && b > r);
    expect(partial(soft)).toBeGreaterThan(partial(hard));
  });
});
