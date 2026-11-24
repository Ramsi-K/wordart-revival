// Sticker image (R12.2, R8.4): the canvas text drawn from the edited glyph outlines, letters in the
// text colour with a rounded border in the secondary colour, on a transparent background (or the
// poured background colour), at 2x the canvas size. Pure TypeScript (no <canvas>), so it runs and is tested in Node.
import type { Contour, FontModel, GlyphModel } from '../../engine/types';
import { fitFontSize } from '../panels/boxes';

export const STICKER_SCALE = 2;
/** Border width (both sides of the outline together) as a share of the font size, as in the design. */
export const BORDER_RATIO = 0.12;
/** Same line height as the text box on the canvas. */
const LINE_HEIGHT = 1.1;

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

type Edge = { x0: number; y0: number; x1: number; y1: number };
/** Flattened outlines of the laid-out text, in box units times `scale` (y down). */
function layoutEdges(model: FontModel, layout: StickerLayout, scale: number): Edge[] {
  const k = (layout.size / model.metrics.unitsPerEm) * scale;
  const edges: Edge[] = [];
  for (const line of layout.lines) {
    let pen = line.x * scale;
    const base = line.baseline * scale;
    for (const g of line.glyphs) {
      const ox = pen;
      for (const c of g.contours) flatten(c, (x, y) => [ox + x * k, base - y * k], edges);
      pen += g.advanceWidth * k;
    }
  }
  return edges;
}
/**
 * Fill tool hit test (R8.3): is the point (box units, from the box's top left) inside the ink of
 * the letters, laid out as on the canvas? Nonzero rule, like the font itself.
 */
export function letterAt(model: FontModel, text: string, box: { w: number; h: number }, x: number, y: number): boolean {
  const edges = layoutEdges(model, layoutSticker(model, text, box.w, box.h), 1);
  let wind = 0;
  for (const e of edges) {
    if ((e.y0 <= y) === (e.y1 <= y)) continue;
    const xc = e.x0 + ((y - e.y0) * (e.x1 - e.x0)) / (e.y1 - e.y0);
    if (xc > x) wind += e.y1 > e.y0 ? 1 : -1;
  }
  return wind !== 0;
}

function flatten(c: Contour, map: (x: number, y: number) => [number, number], out: Edge[]): void {
  let [px, py] = map(c.start.x, c.start.y);
  const [sx, sy] = [px, py];
  const lineTo = (x: number, y: number) => {
    if (x !== px || y !== py) out.push({ x0: px, y0: py, x1: x, y1: y });
    px = x;
    py = y;
  };
  for (const s of c.segments) {
    if (s.kind === 'line') {
      lineTo(...map(s.to.x, s.to.y));
      continue;
    }
    const p0 = [px, py];
    const p1 = map(s.c1.x, s.c1.y);
    const p2 = map(s.c2.x, s.c2.y);
    const p3 = map(s.to.x, s.to.y);
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
    const n = Math.min(64, Math.max(1, Math.ceil(len / 3)));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const a = u * u * u, b = 3 * u * u * t, cc = 3 * u * t * t, d = t * t * t;
      lineTo(a * p0[0] + b * p1[0] + cc * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + cc * p2[1] + d * p3[1]);
    }
  }
  lineTo(sx, sy);
}

const hex = (c: string): [number, number, number] => [
  parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16),
];

export type StickerPixels = { width: number; height: number; rgba: Uint8Array };

/**
 * Rasterize the sticker. The image covers the text box at 2x, grown where letters or the border
 * reach outside it, so nothing is clipped. Letters fill with the nonzero rule (like fonts); the
 * border is every point within half the border width of an outline, which gives round joins.
 */
export function renderSticker(
  model: FontModel,
  text: string,
  box: { w: number; h: number },
  colors: { text: string; secondary: string; background: string | null },
  scale = STICKER_SCALE,
): StickerPixels {
  const layout = layoutSticker(model, text, box.w, box.h);
  const r = (BORDER_RATIO * layout.size * scale) / 2;
  const edges = layoutEdges(model, layout, scale);
  // Image bounds: the box at 2x, plus any ink and border outside it.
  let minX = 0, minY = 0, maxX = box.w * scale, maxY = box.h * scale;
  for (const e of edges) {
    minX = Math.min(minX, e.x0 - r - 2, e.x1 - r - 2);
    minY = Math.min(minY, e.y0 - r - 2, e.y1 - r - 2);
    maxX = Math.max(maxX, e.x0 + r + 2, e.x1 + r + 2);
    maxY = Math.max(maxY, e.y0 + r + 2, e.y1 + r + 2);
  }
  const offX = Math.floor(minX), offY = Math.floor(minY);
  const W = Math.max(1, Math.ceil(maxX) - offX), H = Math.max(1, Math.ceil(maxY) - offY);
  for (const e of edges) {
    e.x0 -= offX; e.x1 -= offX; e.y0 -= offY; e.y1 -= offY;
  }

  // Inside test at pixel centres, nonzero winding, one scanline per row.
  const rows: number[][] = Array.from({ length: H }, () => []);
  for (const e of edges) {
    if (e.y0 === e.y1) continue;
    const dir = e.y1 > e.y0 ? 1 : -1;
    const ya = Math.min(e.y0, e.y1), yb = Math.max(e.y0, e.y1);
    for (let row = Math.max(0, Math.ceil(ya - 0.5)); row < H && row + 0.5 < yb; row++) {
      const yc = row + 0.5;
      rows[row].push(e.x0 + ((yc - e.y0) * (e.x1 - e.x0)) / (e.y1 - e.y0), dir);
    }
  }
  const inside = new Uint8Array(W * H);
  for (let row = 0; row < H; row++) {
    const xs = rows[row];
    const order = Array.from({ length: xs.length / 2 }, (_, i) => i).sort((a, b) => xs[2 * a] - xs[2 * b]);
    let wind = 0;
    for (let j = 0; j < order.length; j++) {
      const i = order[j];
      const was = wind;
      wind += xs[2 * i + 1];
      if (was === 0 && wind !== 0) {
        const from = xs[2 * i];
        let to = from;
        let w2 = wind;
        for (let m = j + 1; m < order.length; m++) {
          w2 += xs[2 * order[m] + 1];
          if (w2 === 0) {
            to = xs[2 * order[m]];
            break;
          }
        }
        for (let x = Math.max(0, Math.ceil(from - 0.5)); x < W && x + 0.5 < to; x++) inside[row * W + x] = 1;
      }
    }
  }

  // Distance from each pixel centre to the nearest outline, only near the outlines.
  const reach = r + 1.5;
  const dist = new Float32Array(W * H).fill(Infinity);
  for (const e of edges) {
    const dx = e.x1 - e.x0, dy = e.y1 - e.y0;
    const len2 = dx * dx + dy * dy;
    const x0 = Math.max(0, Math.floor(Math.min(e.x0, e.x1) - reach));
    const x1 = Math.min(W - 1, Math.ceil(Math.max(e.x0, e.x1) + reach));
    const y0 = Math.max(0, Math.floor(Math.min(e.y0, e.y1) - reach));
    const y1 = Math.min(H - 1, Math.ceil(Math.max(e.y0, e.y1) + reach));
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5 - e.y0;
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - e.x0;
        const t = len2 > 0 ? Math.min(1, Math.max(0, (px * dx + py * dy) / len2)) : 0;
        const d = Math.hypot(px - t * dx, py - t * dy);
        const i = y * W + x;
        if (d < dist[i]) dist[i] = d;
      }
    }
  }

  // Letters over the border over the background, anti-aliased by distance. Straight (not
  // premultiplied) alpha for PNG. No background colour poured: transparent (R8.4).
  const P = hex(colors.text), S = hex(colors.secondary);
  const B = colors.background === null ? null : hex(colors.background);
  const rgba = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const d = dist[i];
    const fa = inside[i] ? Math.min(1, 0.5 + d) : Math.max(0, 0.5 - d);
    const ba = inside[i] ? 1 : Math.min(1, Math.max(0, r + 0.5 - d));
    const sb = ba * (1 - fa);
    const bg = B ? 1 - fa - sb : 0;
    const a = fa + sb + bg;
    if (a <= 0) continue;
    for (let c = 0; c < 3; c++) rgba[i * 4 + c] = Math.round((P[c] * fa + S[c] * sb + (B ? B[c] * bg : 0)) / a);
    rgba[i * 4 + 3] = Math.round(a * 255);
  }
  return { width: W, height: H, rgba };
}

// ---- PNG encoding (RGBA, 8 bits, zlib through the built-in CompressionStream) ----

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

async function deflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Response(data).body!.pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function encodePng({ width, height, rgba }: StickerPixels): Promise<Blob> {
  const raw = new Uint8Array(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0; // filter: none
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (1 + width * 4) + 1);
  }
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8 bits, RGBA, deflate, adaptive filter, no interlace
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [signature, chunk('IHDR', ihdr), chunk('IDAT', await deflate(raw)), chunk('IEND', new Uint8Array(0))];
  return new Blob(parts as Uint8Array<ArrayBuffer>[], { type: 'image/png' });
}
