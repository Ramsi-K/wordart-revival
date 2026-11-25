// Plain, serializable glyph model. No references to the parsing library (R2.2).
// Coordinates are font units, Y up, baseline at y=0.

export type Point = { x: number; y: number };

export type Segment =
  | { kind: 'line'; to: Point }
  | { kind: 'cubic'; c1: Point; c2: Point; to: Point };

/**
 * A closed contour. Closing is implicit: the last segment's `to` may differ
 * from `start`, and closing adds an implied line. A final line whose `to`
 * equals `start` is never stored.
 */
export type Contour = { start: Point; segments: Segment[] };

export type GlyphModel = {
  /** "A".."Z", or " " for space. */
  char: string;
  unicode: number;
  advanceWidth: number;
  /** Normalized: outer contours clockwise, counters counter-clockwise (Y up). */
  contours: Contour[];
};

export type FontMetrics = {
  unitsPerEm: number;
  ascender: number;
  descender: number;
};

export type FontModel = {
  /** Catalog id, e.g. "poppins". */
  starterId: string;
  metrics: FontMetrics;
  /** The character set in CHARSET order, then space. */
  glyphs: GlyphModel[];
};
