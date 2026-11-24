import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CANVAS_SIZE } from '../state/studio';
import { HANDLES, MIN_BOX, ZOOM_STEPS, clampZoom, fitFontSize, fitZoom, moveBox, resizeBox, stepZoom, zoomPan } from './boxes';
import type { Box } from './boxes';
const boxArb: fc.Arbitrary<Box> = fc
  .record({ w: fc.integer({ min: MIN_BOX, max: 1200 }), h: fc.integer({ min: MIN_BOX, max: 700 }) })
  .chain(({ w, h }) =>
    fc.record({ x: fc.integer({ min: 0, max: 1200 - w }), y: fc.integer({ min: 0, max: 700 - h }), w: fc.constant(w), h: fc.constant(h) }),
  );
const delta = fc.double({ min: -3000, max: 3000, noNaN: true });
const inside = (b: Box) =>
  b.x >= 0 && b.y >= 0 && b.x + b.w <= CANVAS_SIZE.w + 1e-9 && b.y + b.h <= CANVAS_SIZE.h + 1e-9;
describe('text box geometry (R6.3, R6.4)', () => {
  it('property: a moved box keeps its size and stays inside the canvas', () => {
    fc.assert(
      fc.property(boxArb, delta, delta, (b, dx, dy) => {
        const m = moveBox(b, dx, dy);
        return inside(m) && m.w === b.w && m.h === b.h;
      }),
    );
  });
  it('property: a resized box stays inside the canvas and at least the minimum size', () => {
    fc.assert(
      fc.property(boxArb, fc.constantFrom(...HANDLES), delta, delta, (b, h, dx, dy) => {
        const r = resizeBox(b, h, dx, dy);
        return inside(r) && r.w >= MIN_BOX - 1e-9 && r.h >= MIN_BOX - 1e-9;
      }),
    );
  });
  it('resizing by the east handle moves only the right edge', () => {
    expect(resizeBox({ x: 100, y: 100, w: 200, h: 100 }, 'e', 50, 999)).toEqual({ x: 100, y: 100, w: 250, h: 100 });
  });
  it('resizing by the north-west handle moves the top-left corner', () => {
    expect(resizeBox({ x: 100, y: 100, w: 200, h: 100 }, 'nw', -30, -20)).toEqual({ x: 70, y: 80, w: 230, h: 120 });
  });
  it('a box dragged past the canvas edge is held at the edge', () => {
    expect(moveBox({ x: 100, y: 200, w: 1000, h: 300 }, 5000, -5000)).toEqual({ x: 200, y: 0, w: 1000, h: 300 });
  });
  it('dragging a handle across the opposite edge stops at the minimum size', () => {
    const r = resizeBox({ x: 100, y: 100, w: 200, h: 100 }, 'w', 900, 0);
    expect(r.w).toBe(MIN_BOX);
    expect(r.x + r.w).toBe(300);
  });
});
describe('fitFontSize', () => {
  it('property: returns the largest size that fits, within half a unit', () => {
    fc.assert(
      fc.property(fc.double({ min: 5, max: 600, noNaN: true }), (limit) => {
        const s = fitFontSize((x) => x <= limit);
        return s <= limit && limit - s <= 0.5 + 1e-9;
      }),
    );
  });
  it('returns the minimum when nothing fits and the maximum when everything fits', () => {
    expect(fitFontSize(() => false)).toBeLessThan(4.6);
    expect(fitFontSize(() => true, 4, 700)).toBe(700);
  });
});
describe('zoom (R6.6)', () => {
  it('steps through 25 to 400% and stops at both ends', () => {
    expect(stepZoom(1, 1)).toBe(1.5);
    expect(stepZoom(1, -1)).toBe(0.75);
    expect(stepZoom(4, 1)).toBe(4);
    expect(stepZoom(0.25, -1)).toBe(0.25);
    expect(ZOOM_STEPS[0]).toBe(0.25);
    expect(ZOOM_STEPS[ZOOM_STEPS.length - 1]).toBe(4);
  });
  it('property: fit zoom and clamped zoom stay within 25% to 400%', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 5000, noNaN: true }), fc.double({ min: 0, max: 5000, noNaN: true }), (w, h) => {
        const z = fitZoom(w, h);
        return z >= 0.25 && z <= 4 && clampZoom(z * 100) <= 4;
      }),
    );
  });
  it('fit makes the whole canvas visible', () => {
    const z = fitZoom(600, 400);
    expect(CANVAS_SIZE.w * z).toBeLessThanOrEqual(600);
    expect(CANVAS_SIZE.h * z).toBeLessThanOrEqual(400);
  });
  it('zooming keeps the point under the pointer fixed', () => {
    const pan = { x: 100, y: 50 };
    const p = { x: 200, y: 120 };
    const next = zoomPan(pan, p, 1, 2);
    expect((next.x + p.x) / 2).toBeCloseTo(pan.x + p.x, 6);
    expect((next.y + p.y) / 2).toBeCloseTo(pan.y + p.y, 6);
  });
});
