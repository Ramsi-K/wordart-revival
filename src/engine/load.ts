import { quadToCubic } from './geometry';
import type { PathCommand } from './path-commands';
import type { Contour, Point, Segment } from './types';

function same(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

/**
 * Path commands to contours, with cleanup (R2.3, R2.5, R2.6):
 * - quadratic curves become cubic (exact),
 * - zero-length segments are dropped (all points equal the current point),
 * - a final line back to the start is dropped, since closing implies it,
 * - contours left with no segments are dropped.
 * A contour ends at `Z` or at the next `M`. Drawing commands before the first
 * `M` are ignored.
 */
export function commandsToContours(commands: PathCommand[]): Contour[] {
  const contours: Contour[] = [];
  let start: Point | null = null;
  let cur: Point = { x: 0, y: 0 };
  let segments: Segment[] = [];

  const finish = (): void => {
    if (start !== null) {
      const last = segments[segments.length - 1];
      if (last !== undefined && last.kind === 'line' && same(last.to, start)) {
        segments.pop();
      }
      if (segments.length > 0) contours.push({ start, segments });
    }
    start = null;
    segments = [];
  };

  for (const cmd of commands) {
    switch (cmd.type) {
      case 'M':
        finish();
        start = { x: cmd.x, y: cmd.y };
        cur = { x: cmd.x, y: cmd.y };
        break;
      case 'L': {
        if (start === null) break;
        const to = { x: cmd.x, y: cmd.y };
        if (!same(to, cur)) segments.push({ kind: 'line', to });
        cur = to;
        break;
      }
      case 'Q': {
        if (start === null) break;
        const q = { x: cmd.x1, y: cmd.y1 };
        const to = { x: cmd.x, y: cmd.y };
        if (!(same(q, cur) && same(to, cur))) segments.push(quadToCubic(cur, q, to));
        cur = to;
        break;
      }
      case 'C': {
        if (start === null) break;
        const c1 = { x: cmd.x1, y: cmd.y1 };
        const c2 = { x: cmd.x2, y: cmd.y2 };
        const to = { x: cmd.x, y: cmd.y };
        if (!(same(c1, cur) && same(c2, cur) && same(to, cur))) {
          segments.push({ kind: 'cubic', c1, c2, to });
        }
        cur = to;
        break;
      }
      case 'Z':
        finish();
        break;
    }
  }
  finish();
  return contours;
}
