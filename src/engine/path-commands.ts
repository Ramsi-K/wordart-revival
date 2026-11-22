// Plain path command type, shaped like opentype.js path commands but with no
// import from the library. Used by load (commands to model) and by tests
// (model to commands) so the model never depends on parser objects.
import type { Contour } from './types';

export type PathCommand =
  | { type: 'M'; x: number; y: number }
  | { type: 'L'; x: number; y: number }
  | { type: 'Q'; x1: number; y1: number; x: number; y: number }
  | { type: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { type: 'Z' };

/**
 * Model to path commands. Each contour becomes M, its segments, then Z.
 * Closing stays implicit, as in the model.
 */
export function contoursToCommands(contours: Contour[]): PathCommand[] {
  const out: PathCommand[] = [];
  for (const contour of contours) {
    out.push({ type: 'M', x: contour.start.x, y: contour.start.y });
    for (const seg of contour.segments) {
      if (seg.kind === 'line') {
        out.push({ type: 'L', x: seg.to.x, y: seg.to.y });
      } else {
        out.push({
          type: 'C',
          x1: seg.c1.x,
          y1: seg.c1.y,
          x2: seg.c2.x,
          y2: seg.c2.y,
          x: seg.to.x,
          y: seg.to.y,
        });
      }
    }
    out.push({ type: 'Z' });
  }
  return out;
}
