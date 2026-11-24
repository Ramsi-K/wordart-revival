// Sticker image (R12.2, R8.4, R9a): the canvas text drawn from the edited glyph outlines in the
// sticker style (shape, fill, outline, 3D depth, shadow), with a rounded border in the secondary
// colour, on a transparent background (or the poured background colour), at 2x the canvas size.
// Pure TypeScript (no <canvas>), so it runs and is tested in Node.
import type { Contour, FontModel } from '../../engine/types';
import { layoutShaped, letterMap } from './stickerLayout';
import type { ShapedLayout } from './stickerLayout';
import { DEFAULT_STICKER } from './stickerStyle';
import type { StickerStyle } from './stickerStyle';
export const STICKER_SCALE = 2;
/** Border width (both sides of the outline together) as a share of the font size, as in the design. */
export const BORDER_RATIO = 0.12;
export { layoutSticker } from './plainLayout';
export type { StickerLayout, StickerLine } from './plainLayout';
type Edge = { x0: number; y0: number; x1: number; y1: number };
/** Flattened outlines of the laid-out (and shaped) text, in box units times `scale` (y down). */
function shapedEdges(layout: ShapedLayout, scale: number): Edge[] {
  const edges: Edge[] = [];
  for (const l of layout.letters) {
    const to = letterMap(l);
    for (const c of l.glyph.contours) flatten(c, (x, y) => { const [px, py] = to(x, y); return [px * scale, py * scale]; }, edges);
  }
  return edges;
}
/**
 * Fill tool hit test (R8.3): is the point (box units, from the box's top left) inside the ink of
 * the letters, laid out as on the canvas? Nonzero rule, like the font itself.
 */
export function letterAt(
  model: FontModel, text: string, box: { w: number; h: number }, x: number, y: number,
  shape: StickerStyle['shape'] = 'straight',
): boolean {
  const edges = shapedEdges(layoutShaped(model, text, box, shape), 1);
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
/** Which pixel centres are inside the shape made by `edges` (nonzero rule). Edges must be in image pixels. */
function fillMask(edges: readonly Edge[], W: number, H: number): Uint8Array {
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
  return inside;
}
/**
 * Edges of everything the letters cover while sliding by up to (dx, dy): one parallelogram per
 * outline edge, all turning the same way so the nonzero rule gives their union. The letters
 * themselves are not included.
 */
function sweepEdges(edges: readonly Edge[], dx: number, dy: number): Edge[] {
  const out: Edge[] = [];
  for (const e of edges) {
    const cross = (e.x1 - e.x0) * dy - (e.y1 - e.y0) * dx;
    if (Math.abs(cross) < 1e-9) continue;
    const q = [
      [e.x0, e.y0], [e.x1, e.y1], [e.x1 + dx, e.y1 + dy], [e.x0 + dx, e.y0 + dy],
    ];
    if (cross < 0) q.reverse();
    for (let i = 0; i < 4; i++) {
      const [a, b] = [q[i], q[(i + 1) % 4]];
      out.push({ x0: a[0], y0: a[1], x1: b[0], y1: b[1] });
    }
  }
  return out;
}
/** Three box blur passes with the given radius, which approximate a Gaussian blur. */
function blur(src: Float32Array, W: number, H: number, radius: number): Float32Array {
  let a = src;
  const tmp = new Float32Array(W * H);
  for (let pass = 0; pass < 3; pass++) {
    const out = new Float32Array(W * H);
    const win = 2 * radius + 1;
    for (let y = 0; y < H; y++) {
      let sum = 0;
      for (let x = -radius; x <= radius; x++) sum += x >= 0 && x < W ? a[y * W + x] : 0;
      for (let x = 0; x < W; x++) {
        tmp[y * W + x] = sum / win;
        const add = x + radius + 1, sub = x - radius;
        sum += (add < W ? a[y * W + add] : 0) - (sub >= 0 ? a[y * W + sub] : 0);
      }
    }
    for (let x = 0; x < W; x++) {
      let sum = 0;
      for (let y = -radius; y <= radius; y++) sum += y >= 0 && y < H ? tmp[y * W + x] : 0;
      for (let y = 0; y < H; y++) {
        out[y * W + x] = sum / win;
        const add = y + radius + 1, sub = y - radius;
        sum += (add < H ? tmp[add * W + x] : 0) - (sub >= 0 ? tmp[sub * W + x] : 0);
      }
    }
    a = out;
  }
  return a;
}
/** Number of shading steps in a shaded 3D side. */
const DEPTH_BANDS = 6;
const mix = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/**
 * Rasterize the sticker. The image covers the text box at 2x, grown where letters, border, 3D side
 * or shadow reach outside it, so nothing is clipped. Letters fill with the nonzero rule (like
 * fonts); the border is every point within half the border width of an outline, which gives round
 * joins. Layers, back to front: background, shadow, border, 3D side, fill, outline.
 */
export function renderSticker(
  model: FontModel,
  text: string,
  box: { w: number; h: number },
  colors: { text: string; secondary: string; background: string | null },
  scale = STICKER_SCALE,
  sticker: StickerStyle = DEFAULT_STICKER,
): StickerPixels {
  const layout = layoutShaped(model, text, box, sticker.shape);
  const em = layout.size * layout.fit * scale; // font size in image pixels
  const outlineHalf = sticker.outline.on ? (sticker.outline.width / 100) * em / 2 : 0;
  const r = (BORDER_RATIO * em) / 2 + outlineHalf;
  const edges = shapedEdges(layout, scale);
  // Depth vector (image pixels) and shadow offset and blur radius.
  const ang = (sticker.depth.angle * Math.PI) / 180;
  const depthLen = sticker.depth.on ? (sticker.depth.length / 100) * em : 0;
  const ddx = Math.cos(ang) * depthLen, ddy = Math.sin(ang) * depthLen;
  const sdx = sticker.shadow.on ? (sticker.shadow.dx / 100) * em : 0;
  const sdy = sticker.shadow.on ? (sticker.shadow.dy / 100) * em : 0;
  const blurR = sticker.shadow.on ? Math.round(((sticker.shadow.blur / 100) * em) / 2) : 0;
  // Image bounds: the box at 2x, plus any ink, border, 3D side and shadow outside it.
  let minX = 0, minY = 0, maxX = box.w * scale, maxY = box.h * scale;
  let ex0 = Infinity, ey0 = Infinity, ex1 = -Infinity, ey1 = -Infinity;
  for (const e of edges) {
    ex0 = Math.min(ex0, e.x0, e.x1); ex1 = Math.max(ex1, e.x0, e.x1);
    ey0 = Math.min(ey0, e.y0, e.y1); ey1 = Math.max(ey1, e.y0, e.y1);
  }
  if (edges.length > 0) {
    minX = Math.min(minX, ex0 - r - 2); minY = Math.min(minY, ey0 - r - 2);
    maxX = Math.max(maxX, ex1 + r + 2); maxY = Math.max(maxY, ey1 + r + 2);
    const sx0 = ex0 + Math.min(0, ddx), sx1 = ex1 + Math.max(0, ddx);
    const sy0 = ey0 + Math.min(0, ddy), sy1 = ey1 + Math.max(0, ddy);
    minX = Math.min(minX, sx0 - 2); maxX = Math.max(maxX, sx1 + 2);
    minY = Math.min(minY, sy0 - 2); maxY = Math.max(maxY, sy1 + 2);
    if (sticker.shadow.on) {
      const pad = 3 * blurR + 2;
      minX = Math.min(minX, sx0 + sdx - pad); maxX = Math.max(maxX, sx1 + sdx + pad);
      minY = Math.min(minY, sy0 + sdy - pad); maxY = Math.max(maxY, sy1 + sdy + pad);
    }
  }
  const offX = Math.floor(minX), offY = Math.floor(minY);
  const W = Math.max(1, Math.ceil(maxX) - offX), H = Math.max(1, Math.ceil(maxY) - offY);
  for (const e of edges) {
    e.x0 -= offX; e.x1 -= offX; e.y0 -= offY; e.y1 -= offY;
  }
  const inside = fillMask(edges, W, H);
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
  // Layers composited in float, premultiplied, then written as straight (not premultiplied) alpha.
  const acc = new Float32Array(W * H * 4);
  const over = (i: number, c: [number, number, number], a: number) => {
    if (a <= 0) return;
    const k = 1 - a;
    acc[i * 4] = c[0] * a + acc[i * 4] * k;
    acc[i * 4 + 1] = c[1] * a + acc[i * 4 + 1] * k;
    acc[i * 4 + 2] = c[2] * a + acc[i * 4 + 2] * k;
    acc[i * 4 + 3] = a + acc[i * 4 + 3] * k;
  };
  const T = hex(colors.text), S = hex(colors.secondary);
  if (colors.background !== null) {
    const B = hex(colors.background);
    for (let i = 0; i < W * H; i++) over(i, B, 1);
  }
  // Depth masks: band j covers what the letters sweep over while sliding up to (j + 1) / bands of the way.
  const bands = sticker.depth.on && depthLen > 0 ? (sticker.depth.shade ? DEPTH_BANDS : 1) : 0;
  const depthMasks: Uint8Array[] = [];
  for (let j = 0; j < bands; j++) {
    const f = (j + 1) / bands;
    depthMasks.push(fillMask(sweepEdges(edges, ddx * f, ddy * f), W, H));
  }
  if (sticker.shadow.on) {
    const sil = new Float32Array(W * H);
    const full = bands > 0 ? depthMasks[bands - 1] : null;
    for (let i = 0; i < W * H; i++) sil[i] = inside[i] || (full && full[i]) ? 1 : 0;
    const shifted = new Float32Array(W * H);
    const ox = Math.round(sdx), oy = Math.round(sdy);
    for (let y = 0; y < H; y++) {
      const sy = y - oy;
      if (sy < 0 || sy >= H) continue;
      for (let x = 0; x < W; x++) {
        const sx = x - ox;
        if (sx >= 0 && sx < W) shifted[y * W + x] = sil[sy * W + sx];
      }
    }
    const soft = blurR > 0 ? blur(shifted, W, H, blurR) : shifted;
    const C = hex(sticker.shadow.color);
    for (let i = 0; i < W * H; i++) over(i, C, soft[i]);
  }
  for (let i = 0; i < W * H; i++) {
    const d = dist[i];
    over(i, S, inside[i] ? 1 : Math.min(1, Math.max(0, r + 0.5 - d)));
  }
  if (bands > 0) {
    const side = hex(sticker.depth.color);
    const dark: [number, number, number] = [side[0] * 0.35, side[1] * 0.35, side[2] * 0.35];
    // Back to front: the longest sweep first (darkest), the shortest last (the side colour).
    for (let j = bands - 1; j >= 0; j--) {
      const shade = bands === 1 ? side : mix(side, dark, j / (bands - 1));
      const m = depthMasks[j];
      for (let i = 0; i < W * H; i++) if (m[i]) over(i, shade, 1);
    }
  }
  // Fill: solid in the text colour, or a gradient across the whole text box.
  const bx = -offX, by = -offY, bw = box.w * scale, bh = box.h * scale;
  const gradient = sticker.fill.kind === 'gradient';
  const G0 = hex(sticker.fill.from), G1 = hex(sticker.fill.to);
  const O = hex(sticker.outline.color);
  for (let i = 0; i < W * H; i++) {
    const d = dist[i];
    const fa = inside[i] ? Math.min(1, 0.5 + d) : Math.max(0, 0.5 - d);
    if (fa > 0) {
      let c = T;
      if (gradient) {
        const x = ((i % W) + 0.5 - bx) / bw, y = (Math.floor(i / W) + 0.5 - by) / bh;
        const t = sticker.fill.direction === 'down' ? y : sticker.fill.direction === 'right' ? x : (x + y) / 2;
        c = mix(G0, G1, Math.min(1, Math.max(0, t)));
      }
      over(i, c, fa);
    }
    if (outlineHalf > 0) over(i, O, Math.min(1, Math.max(0, outlineHalf + 0.5 - d)));
  }
  const rgba = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const a = acc[i * 4 + 3];
    if (a <= 0) continue;
    for (let c = 0; c < 3; c++) rgba[i * 4 + c] = Math.max(0, Math.min(255, Math.round(acc[i * 4 + c] / a)));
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
