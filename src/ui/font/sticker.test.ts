import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { loadFont } from '../../engine/load';
import { applyStyle } from '../../engine/style';
import { DEFAULT_STYLE } from '../../engine/style/style';
import type { FontModel } from '../../engine/types';
import { STARTER_FONTS } from '../../fonts/catalog';
import { DEFAULT_DOC } from '../state/studio';
import { encodePng, layoutSticker, letterAt, renderSticker, STICKER_SCALE } from './sticker';

function starter(id: string): FontModel {
  const f = STARTER_FONTS.find((s) => s.id === id)!;
  const b = readFileSync(join(process.cwd(), 'public', 'fonts', id, f.file));
  return loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, id);
}

/** Minimal PNG reader for RGBA, filter 0 (what encodePng writes). */
function readPng(bytes: Uint8Array) {
  expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 8;
  let width = 0, height = 0, colorType = -1;
  const idat: Uint8Array[] = [];
  while (at < bytes.length) {
    const len = v.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const data = bytes.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') {
      width = v.getUint32(at + 8);
      height = v.getUint32(at + 12);
      colorType = data[9];
    } else if (type === 'IDAT') idat.push(data);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const px = (x: number, y: number) => {
    const i = y * (1 + width * 4) + 1 + x * 4;
    return [raw[i], raw[i + 1], raw[i + 2], raw[i + 3]];
  };
  return { width, height, colorType, px, raw };
}

describe('sticker export (R12.2)', () => {
  const bungee = starter('bungee');
  const box = { w: 600, h: 200 };

  it('produces a PNG blob, 2x the box, with a transparent background, letters in the text colour and no extra border, like the canvas (R8.4, Ramsi Day 4)', async () => {
    const pixels = renderSticker(bungee, 'MAKE SOME MISCHIEF', box, { ...DEFAULT_DOC.colors, text: '#7a1fa2' });
    const blob = await encodePng(pixels);
    expect(blob.type).toBe('image/png');
    const png = readPng(new Uint8Array(await blob.arrayBuffer()));
    expect(png.colorType).toBe(6); // RGBA
    expect(png.width).toBeGreaterThanOrEqual(box.w * STICKER_SCALE);
    expect(png.height).toBeGreaterThanOrEqual(box.h * STICKER_SCALE);
    for (const [x, y] of [[0, 0], [png.width - 1, 0], [0, png.height - 1], [png.width - 1, png.height - 1]]) {
      expect(png.px(x, y)[3], `corner ${x},${y}`).toBe(0);
    }
    let primary = 0, border = 0, clear = 0;
    for (let y = 0; y < png.height; y++) {
      for (let x = 0; x < png.width; x++) {
        const [r, g, b, a] = png.px(x, y);
        if (a === 0) clear++;
        else if (a === 255 && r === 0x7a && g === 0x1f && b === 0xa2) primary++;
        else if (a === 255 && r === 255 && g === 255 && b === 255) border++;
      }
    }
    expect(primary).toBeGreaterThan(1000);
    expect(border).toBe(0);
    expect(clear).toBeGreaterThan(png.width * png.height * 0.2);
  });

  it('a poured background colour fills the whole image (R8.4)', () => {
    const p = renderSticker(bungee, 'MAKE SOME MISCHIEF', box, { ...DEFAULT_DOC.colors, text: '#000000', background: '#ffff00' });
    for (const i of [0, p.width - 1, (p.height - 1) * p.width, p.width * p.height - 1]) {
      expect([...p.rgba.subarray(i * 4, i * 4 + 4)]).toEqual([255, 255, 0, 255]);
    }
    let text = 0;
    for (let i = 0; i < p.width * p.height; i++) {
      expect(p.rgba[i * 4 + 3]).toBe(255);
      if (p.rgba[i * 4] === 0 && p.rgba[i * 4 + 1] === 0 && p.rgba[i * 4 + 2] === 0) text++;
    }
    expect(text).toBeGreaterThan(1000);
  });
  it('letterAt finds the ink of the laid-out letters and not the gaps or counters (R8.3)', () => {
    const b = { w: 400, h: 200 };
    // Centre of the only letter's outline box, in box units.
    const centre = (ch: string) => {
      const layout = layoutSticker(bungee, ch, b.w, b.h);
      const line = layout.lines[0];
      const g = line.glyphs[0];
      const pts = g.contours.flatMap((c) => [c.start, ...c.segments.map((s) => s.to)]);
      const k = layout.size / bungee.metrics.unitsPerEm;
      const cx = (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2;
      const cy = (Math.min(...pts.map((p) => p.y)) + Math.max(...pts.map((p) => p.y))) / 2;
      return { x: line.x + cx * k, y: line.baseline - cy * k };
    };
    const i = centre('I');
    expect(letterAt(bungee, 'I', b, i.x, i.y)).toBe(true);
    expect(letterAt(bungee, 'I', b, 2, 2)).toBe(false);
    expect(letterAt(bungee, 'I', b, b.w - 2, i.y)).toBe(false);
    const o = centre('O');
    expect(letterAt(bungee, 'O', b, o.x, o.y)).toBe(false);
  });
  it('grows the image instead of clipping letters that reach outside the box', () => {
    const slanted = applyStyle(starter('creepster'), { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, slant: 30 } });
    const p = renderSticker(slanted, 'WIDE', { w: 300, h: 100 }, DEFAULT_DOC.colors);
    // The outermost rows and columns stay transparent, so no ink touches the image edge.
    for (let x = 0; x < p.width; x++) {
      expect(p.rgba[x * 4 + 3]).toBe(0);
      expect(p.rgba[((p.height - 1) * p.width + x) * 4 + 3]).toBe(0);
    }
    for (let y = 0; y < p.height; y++) {
      expect(p.rgba[y * p.width * 4 + 3]).toBe(0);
      expect(p.rgba[(y * p.width + p.width - 1) * 4 + 3]).toBe(0);
    }
  });

  it('empty text gives a fully transparent image', async () => {
    const png = readPng(new Uint8Array(await (await encodePng(renderSticker(bungee, '', box, DEFAULT_DOC.colors))).arrayBuffer()));
    expect(png.width).toBe(box.w * 2);
    for (let y = 0; y < png.height; y += 37) for (let x = 0; x < png.width; x += 41) expect(png.px(x, y)[3]).toBe(0);
  });

  it('the sticker text fits its box like the canvas text box (every line fits, all lines fit)', () => {
    const word = fc.stringMatching(/^[A-Z]{1,8}$/);
    fc.assert(
      fc.property(fc.array(word, { minLength: 1, maxLength: 6 }), fc.integer({ min: 40, max: 1200 }), fc.integer({ min: 40, max: 700 }), (words, w, h) => {
        const l = layoutSticker(bungee, words.join(' '), w, h);
        const k = l.size / bungee.metrics.unitsPerEm;
        for (const line of l.lines) {
          const width = line.glyphs.reduce((n, g) => n + g.advanceWidth, 0) * k;
          expect(line.x).toBeGreaterThanOrEqual(-1e-6);
          expect(line.x + width).toBeLessThanOrEqual(w + 1e-6);
        }
        expect(l.lines.length * 1.1 * l.size).toBeLessThanOrEqual(h + 1e-6);
      }),
      { numRuns: 60 },
    );
  });
});
