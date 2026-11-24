// Pure text box and zoom geometry (R6). Canvas units, Y down.
import { CANVAS_SIZE } from '../state/studio';
import type { Doc } from '../state/studio';
export type Box = Doc['box'];
export type Handle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
export const HANDLES: readonly Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
export const MIN_BOX = 40;
export const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4] as const;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Move the box by (dx, dy), keeping it inside the canvas (R6.4). */
export function moveBox(b: Box, dx: number, dy: number, c = CANVAS_SIZE): Box {
  return { ...b, x: clamp(b.x + dx, 0, c.w - b.w), y: clamp(b.y + dy, 0, c.h - b.h) };
}
/** Drag `handle` by (dx, dy). The box stays inside the canvas and at least MIN_BOX in size. */
export function resizeBox(b: Box, handle: Handle, dx: number, dy: number, c = CANVAS_SIZE): Box {
  let left = b.x;
  let top = b.y;
  let right = b.x + b.w;
  let bottom = b.y + b.h;
  if (handle.includes('w')) left = clamp(left + dx, 0, right - MIN_BOX);
  if (handle.includes('e')) right = clamp(right + dx, left + MIN_BOX, c.w);
  if (handle.includes('n')) top = clamp(top + dy, 0, bottom - MIN_BOX);
  if (handle.includes('s')) bottom = clamp(bottom + dy, top + MIN_BOX, c.h);
  return { x: left, y: top, w: right - left, h: bottom - top };
}
/** Largest font size in [min, max] (0.5 steps) for which `fits(size)` holds. Assumes fits is monotonic. */
export function fitFontSize(fits: (size: number) => boolean, min = 4, max = 700): number {
  let lo = min;
  let hi = max;
  if (fits(hi)) return hi;
  while (hi - lo > 0.5) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}
/** Next zoom step above (or below) `zoom`; stays at the end of the range. */
export function stepZoom(zoom: number, dir: 1 | -1): number {
  if (dir === 1) return ZOOM_STEPS.find((z) => z > zoom + 1e-9) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
  return [...ZOOM_STEPS].reverse().find((z) => z < zoom - 1e-9) ?? ZOOM_STEPS[0];
}
export function clampZoom(z: number): number {
  return clamp(z, ZOOM_STEPS[0], ZOOM_STEPS[ZOOM_STEPS.length - 1]);
}
/** Zoom that fits the whole canvas into a viewport, within 25% to 400%. */
export function fitZoom(viewW: number, viewH: number, c = CANVAS_SIZE): number {
  if (!(viewW > 0) || !(viewH > 0)) return 1;
  return clampZoom(Math.floor(Math.min(viewW / c.w, viewH / c.h) * 100) / 100);
}
/** Scroll offset that keeps canvas point under the pointer fixed when zoom changes. */
export function zoomPan(
  pan: { x: number; y: number },
  pointer: { x: number; y: number },
  from: number,
  to: number,
): { x: number; y: number } {
  const k = to / from;
  return { x: Math.max(0, (pan.x + pointer.x) * k - pointer.x), y: Math.max(0, (pan.y + pointer.y) * k - pointer.y) };
}
