// Construction tags (spec 3 R3.2): an edge remembers which direction group it
// belonged to in the starter font, so bending it later (envelope, wave)
// does not move it into "Curves".
import type { FontModel, Point, Segment } from '../types';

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
/**
 * Set `tag` on every segment from its geometry in the starter font. Runs once
 * at the start of the pipeline. The implied closing line has no segment; its
 * tag is computed from geometry wherever it becomes an edge. Returns a new model.
 */
export function tagModel(model: FontModel): FontModel {
  return {
    ...model,
    glyphs: model.glyphs.map((g) => ({
      ...g,
      contours: g.contours.map((c) => {
        let cur = c.start;
        const segments: TaggedSegment[] = c.segments.map((s) => {
          const tagged: TaggedSegment = { ...s, tag: geometricDir(cur, s) };
          cur = s.to;
          return tagged;
        });
        return { start: c.start, segments };
      }),
    })),
  };
}
