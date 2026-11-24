// Sticker style data (R9a): shape, fill, outline, 3D depth and shadow. Plain data, saved with the
// document, the style file and the share link. It affects only the canvas and the sticker image,
// never the downloaded font. Sizes are percentages of the font size, so a style looks the same on a
// small gallery tile and on the big canvas.
export const STICKER_SHAPES = [
  'straight', 'archUp', 'archDown', 'circle', 'wave', 'doubleWave', 'slantUp', 'chevronUp',
  'cascadeUp', 'inflate', 'deflate', 'fadeRight', 'canUp',
] as const;
export type StickerShape = (typeof STICKER_SHAPES)[number];
export const FILL_KINDS = ['solid', 'gradient'] as const;
export type FillKind = (typeof FILL_KINDS)[number];
export const FILL_DIRECTIONS = ['down', 'right', 'diagonal'] as const;
export type FillDirection = (typeof FILL_DIRECTIONS)[number];
export type StickerStyle = {
  shape: StickerShape;
  /** Solid fills use the text colour of the document (the paint can pours it); gradients use `from` and `to`. */
  fill: { kind: FillKind; from: string; to: string; direction: FillDirection };
  /** Letter outline. `width` is a percentage of the font size. */
  outline: { on: boolean; color: string; width: number };
  /** Extruded side behind the letters. `angle` in degrees (0 = right, 90 = down), `length` in % of the font size. */
  depth: { on: boolean; angle: number; length: number; color: string; shade: boolean };
  /** Shadow. `dx`, `dy` and `blur` are percentages of the font size. */
  shadow: { on: boolean; dx: number; dy: number; blur: number; color: string };
};
export const DEFAULT_STICKER: StickerStyle = {
  shape: 'straight',
  fill: { kind: 'solid', from: '#ffff00', to: '#ff0000', direction: 'down' },
  outline: { on: false, color: '#000000', width: 6 },
  depth: { on: false, angle: 45, length: 18, color: '#808080', shade: true },
  shadow: { on: false, dx: 8, dy: 8, blur: 6, color: '#404040' },
};
export const STICKER_RANGES = {
  outline: { width: { min: 1, max: 20 } },
  depth: { angle: { min: -180, max: 180 }, length: { min: 1, max: 60 } },
  shadow: { dx: { min: -30, max: 30 }, dy: { min: -30, max: 30 }, blur: { min: 0, max: 30 } },
} as const;
export const isDefaultSticker = (s: StickerStyle): boolean => JSON.stringify(s) === JSON.stringify(DEFAULT_STICKER);
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const HEX = /^#[0-9a-fA-F]{6}$/;
const FILL_NOTE = 'using the default';
function readId<T extends string>(v: unknown, ids: readonly T[], fallback: T, name: string, warnings: string[]): T {
  if (v === undefined) return fallback;
  if (typeof v === 'string' && (ids as readonly string[]).includes(v)) return v as T;
  warnings.push(`The sticker ${name} is not valid, ${FILL_NOTE}.`);
  return fallback;
}
function readColour(v: unknown, fallback: string, name: string, warnings: string[]): string {
  if (v === undefined) return fallback;
  if (typeof v === 'string' && HEX.test(v)) return v.toLowerCase();
  warnings.push(`The sticker ${name} is not a colour, ${FILL_NOTE}.`);
  return fallback;
}
function readBool(v: unknown, fallback: boolean, name: string, warnings: string[]): boolean {
  if (v === undefined) return fallback;
  if (typeof v === 'boolean') return v;
  warnings.push(`The sticker ${name} is not valid, ${FILL_NOTE}.`);
  return fallback;
}
function readNumber(v: unknown, range: { min: number; max: number }, fallback: number, name: string, warnings: string[]): number {
  if (v === undefined) return fallback;
  if (typeof v === 'number' && Number.isFinite(v)) {
    const c = Math.min(range.max, Math.max(range.min, v));
    if (c !== v) warnings.push(`The sticker ${name} was out of range and was moved to ${c}.`);
    return c;
  }
  warnings.push(`The sticker ${name} is not a number, ${FILL_NOTE}.`);
  return fallback;
}
/**
 * Reads a sticker style from parsed JSON. A missing sticker (old files) gives the default quietly;
 * bad parts fall back to the default with a warning.
 */
export function readSticker(json: unknown, warnings: string[]): StickerStyle {
  const D = DEFAULT_STICKER;
  if (json === undefined) return D;
  if (!isObject(json)) {
    warnings.push('The sticker style is not valid, using the default.');
    return D;
  }
  const part = (key: string): Record<string, unknown> => {
    const p = json[key];
    if (p === undefined) return {};
    if (isObject(p)) return p;
    warnings.push(`The sticker ${key} is not valid, ${FILL_NOTE}.`);
    return {};
  };
  const f = part('fill'), o = part('outline'), d = part('depth'), s = part('shadow');
  const R = STICKER_RANGES;
  return {
    shape: readId(json.shape, STICKER_SHAPES, D.shape, 'shape', warnings),
    fill: {
      kind: readId(f.kind, FILL_KINDS, D.fill.kind, 'fill type', warnings),
      from: readColour(f.from, D.fill.from, 'fill colour', warnings),
      to: readColour(f.to, D.fill.to, 'fill colour', warnings),
      direction: readId(f.direction, FILL_DIRECTIONS, D.fill.direction, 'fill direction', warnings),
    },
    outline: {
      on: readBool(o.on, D.outline.on, 'outline setting', warnings),
      color: readColour(o.color, D.outline.color, 'outline colour', warnings),
      width: readNumber(o.width, R.outline.width, D.outline.width, 'outline width', warnings),
    },
    depth: {
      on: readBool(d.on, D.depth.on, '3D depth setting', warnings),
      angle: readNumber(d.angle, R.depth.angle, D.depth.angle, '3D depth direction', warnings),
      length: readNumber(d.length, R.depth.length, D.depth.length, '3D depth length', warnings),
      color: readColour(d.color, D.depth.color, '3D depth colour', warnings),
      shade: readBool(d.shade, D.depth.shade, '3D depth shading', warnings),
    },
    shadow: {
      on: readBool(s.on, D.shadow.on, 'shadow setting', warnings),
      dx: readNumber(s.dx, R.shadow.dx, D.shadow.dx, 'shadow offset', warnings),
      dy: readNumber(s.dy, R.shadow.dy, D.shadow.dy, 'shadow offset', warnings),
      blur: readNumber(s.blur, R.shadow.blur, D.shadow.blur, 'shadow blur', warnings),
      color: readColour(s.color, D.shadow.color, 'shadow colour', warnings),
    },
  };
}
