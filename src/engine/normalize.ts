import { flatten, pointInPolygon, reverseContour, signedArea } from './geometry';
import type { Contour } from './types';

/**
 * Normalize winding by containment depth (R2.1). A contour's depth is the
 * number of other contours that contain its first point. Even depth is an
 * outer contour (clockwise, negative area). Odd depth is a counter
 * (counter-clockwise, positive area). Contours that disagree are reversed.
 * Returns a new array; the input is not modified. Order is preserved.
 *
 * Limitation: overlapping contours have no well-defined depth.
 */
export function normalizeWinding(contours: Contour[]): Contour[] {
  const polygons = contours.map((c) => flatten(c));
  return contours.map((contour, i) => {
    const probe = polygons[i][0];
    let depth = 0;
    for (let j = 0; j < polygons.length; j++) {
      if (j !== i && pointInPolygon(probe, polygons[j])) depth++;
    }
    const wantCcw = depth % 2 === 1;
    const isCcw = signedArea(polygons[i]) > 0;
    return isCcw === wantCcw ? contour : reverseContour(contour);
  });
}
