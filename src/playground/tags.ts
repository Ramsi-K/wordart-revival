// Construction tags (spec 3 R3.2): an edge remembers which direction group it
// belonged to in the original letter, so bending it later (envelope, wave)
// does not move it into "Curves".
import type { Point, Segment } from '../engine/types';

export type Dir = 'horizontal' | 'vertical' | 'diagonal' | 'curves';
export type TaggedSegment = Segment & { tag?: Dir };

const SIN8 = Math.sin((8 * Math.PI) / 180);

/** Direction group from geometry alone: lines by angle (8° tolerance), cubics are curves. */
export function geometricDir(from: Point, seg: Segment): Dir {
  if (seg.kind === 'cubic') return 'curves';
  const dx = seg.to.x - from.x;
  const dy = seg.to.y - from.y;
  const l = Math.hypot(dx, dy);
  if (l < 1e-12) return 'diagonal';
  if (Math.abs(dy / l) < SIN8) return 'horizontal';
  if (Math.abs(dx / l) < SIN8) return 'vertical';
  return 'diagonal';
}

/** The tag a segment carries, or its geometric direction if it has none. */
export function dirOfSegment(from: Point, seg: Segment): Dir {
  return (seg as TaggedSegment).tag ?? geometricDir(from, seg);
}
