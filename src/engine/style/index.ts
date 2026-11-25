// Public API of the style engine (spec 3).
export { applyStyle, applyStyleChunked, zonesFor } from './pipeline';
export type { ApplyOptions, ChunkOptions } from './pipeline';
export { bodyTop, capHeight, fitMetrics, measureZones } from './metrics';
export type { Zones } from './metrics';
export { applyBase } from './base';
export { applyStroke, groupEdgeCounts, highlightEdges } from './stroke';
export { applyFinish } from './finish';
export { applyWarp } from './warp';
export { applyPlacement } from './placement';
export { tagModel } from './tags';
export type { Dir, TaggedSegment } from './tags';
export type { StageContext } from './context';
export {
  DEFAULT_STYLE, ENVELOPE_IDS, GROUP_IDS, HOLE_IDS, STYLE_RANGES,
  isDefaultStyle, readStyle, writeStyle,
} from './style';
export { FLIP_IDS, areEffectsOff } from './style';
export type { Effects, EnvelopeId, FlipId, GroupId, HoleId, Range, Style, StyleResult } from './style';
export { surprise, SURPRISE_RANGES } from './surprise';
export type { Surprise } from './surprise';
export { PIXEL_MAX_BY_STARTER, PIXEL_MAX_DEFAULT, pixelMaxFor } from './pixel';
