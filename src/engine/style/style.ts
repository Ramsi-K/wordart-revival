// Style format (spec 3, R1.1, R7): plain JSON data holding every control value.
// The starter font is NOT part of a style (R7.3); it is chosen separately.

export const ENVELOPE_IDS = [
  'none', 'circle', 'triangle', 'funnel', 'diamond', 'hourglass', 'arch', 'shield', 'heart',
] as const;
export const HOLE_IDS = ['none', 'circle', 'square', 'diamond', 'triangle', 'star', 'heart'] as const;
export const GROUP_IDS = ['horizontal', 'vertical', 'diagonal', 'curves', 'bottom', 'top', 'inner'] as const;

export type EnvelopeId = (typeof ENVELOPE_IDS)[number];
export type HoleId = (typeof HOLE_IDS)[number];
export type GroupId = (typeof GROUP_IDS)[number];

export type Style = {
  version: 1;
  base: { envelope: EnvelopeId; strength: number; hole: HoleId; holeSize: number };
  thickness: Record<GroupId, number>;
  shape: {
    width: number; height: number; slant: number; wave: number;
    waveLength: number; curve: number; bounce: number; gap: number;
  };
  /** Percent of stroke thickness; null = no limit (tuning only). */
  thinLimit: number | null;
  /** Effects pack (spec 4). Optional in files; always present after readStyle. */
  effects: Effects;
};
export const FLIP_IDS = ['none', 'mirror', 'upside'] as const;
export type FlipId = (typeof FLIP_IDS)[number];
export type Effects = {
  melt: { amount: number; seed: number; width: number }; // width: percent of the foot (Day 3)
  twist: { angle: number };
  rough: { amount: number; seed: number };
  /** 0 = off, otherwise 10..120. */
  pixel: { grid: number };
  flip: FlipId;
  corners: { radius: number };
  outline: { on: boolean; wall: number };
  inline: { on: boolean; width: number; inset: number };
};

export type Range = { min: number; max: number; default: number };

/** Min, max and default of every numeric field. UI, parser and test generators read this table. */
export const STYLE_RANGES = {
  base: {
    strength: { min: 0, max: 100, default: 100 },
    holeSize: { min: 30, max: 150, default: 100 },
  },
  thickness: {
    horizontal: { min: -150, max: 200, default: 0 },
    vertical: { min: -150, max: 200, default: 0 },
    diagonal: { min: -150, max: 200, default: 0 },
    curves: { min: -150, max: 200, default: 0 },
    bottom: { min: -150, max: 200, default: 0 },
    top: { min: -150, max: 200, default: 0 },
    inner: { min: -150, max: 200, default: 0 },
  },
  shape: {
    width: { min: 50, max: 200, default: 100 },
    height: { min: 60, max: 140, default: 100 },
    slant: { min: -25, max: 35, default: 0 },
    wave: { min: 0, max: 120, default: 0 },
    waveLength: { min: 0.5, max: 4, default: 1.5 },
    curve: { min: -250, max: 250, default: 0 },
    bounce: { min: 0, max: 200, default: 0 },
    gap: { min: -150, max: 400, default: 0 },
  },
  thinLimit: { min: 5, max: 50, default: 20 },
  effects: {
    melt: { amount: { min: 0, max: 300, default: 0 }, seed: { min: 0, max: 2 ** 31 - 1, default: 0 }, width: { min: 50, max: 200, default: 100 } },
    twist: { angle: { min: -90, max: 90, default: 0 } },
    rough: { amount: { min: 0, max: 40, default: 0 }, seed: { min: 0, max: 2 ** 31 - 1, default: 0 } },
    pixel: { grid: { min: 10, max: 120, default: 0 } }, // below 10 reads as 0 (off); each starter has its own lower max, see pixelMaxFor
    corners: { radius: { min: 0, max: 100, default: 0 } },
    outline: { wall: { min: 10, max: 120, default: 40 } },
    inline: { width: { min: 5, max: 40, default: 10 }, inset: { min: 10, max: 80, default: 20 } },
  },
} as const satisfies {
  base: Record<string, Range>;
  thickness: Record<GroupId, Range>;
  shape: Record<string, Range>;
  thinLimit: Range;
  effects: Record<string, Record<string, Range>>;
};

export const DEFAULT_STYLE: Style = {
  version: 1,
  base: { envelope: 'none', strength: 100, hole: 'none', holeSize: 100 },
  thickness: { horizontal: 0, vertical: 0, diagonal: 0, curves: 0, bottom: 0, top: 0, inner: 0 },
  shape: { width: 100, height: 100, slant: 0, wave: 0, waveLength: 1.5, curve: 0, bounce: 0, gap: 0 },
  thinLimit: 20,
  effects: {
    melt: { amount: 0, seed: 0, width: 100 },
    twist: { angle: 0 },
    rough: { amount: 0, seed: 0 },
    pixel: { grid: 0 },
    flip: 'none',
    corners: { radius: 0 },
    outline: { on: false, wall: 40 },
    inline: { on: false, width: 10, inset: 20 },
  },
};

export type StyleResult =
  | { ok: true; style: Style; warnings: string[] }
  | { ok: false; error: string };

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function readNumber(value: unknown, r: Range, path: string, warnings: string[]): number {
  if (value === undefined) {
    warnings.push(`${path} is missing, using ${r.default}.`);
    return r.default;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    warnings.push(`${path} is not a number, using ${r.default}.`);
    return r.default;
  }
  const clamped = Math.min(r.max, Math.max(r.min, value));
  if (clamped !== value) warnings.push(`${path} (${value}) is out of range ${r.min}..${r.max}, using ${clamped}.`);
  return clamped + 0; // turns -0 into 0 so JSON round trips exactly
}

function readId<T extends string>(
  value: unknown, ids: readonly T[], fallback: T, path: string, warnings: string[],
): T {
  if (value === undefined) {
    warnings.push(`${path} is missing, using "${fallback}".`);
    return fallback;
  }
  if (typeof value === 'string' && (ids as readonly string[]).includes(value)) return value as T;
  warnings.push(`${path} is not a known choice, using "${fallback}".`);
  return fallback;
}

function section(root: Record<string, unknown>, name: string, warnings: string[]): Record<string, unknown> {
  const v = root[name];
  if (isObject(v)) return v;
  warnings.push(v === undefined ? `Section "${name}" is missing, using defaults.` : `Section "${name}" is not an object, using defaults.`);
  return {};
}

/** Reads any JSON value as a style. Never throws. Only non-objects are rejected (R7.2). */
/** A printable form of any JSON value; objects such as {"toString":[]} break String(). */
function describeVersion(v: unknown): string {
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
  return v === undefined ? 'undefined' : v === null ? 'null' : Array.isArray(v) ? 'an array' : typeof v;
}

const SEED_KEYS = new Set(['melt.seed', 'rough.seed']);
function readBool(value: unknown, fallback: boolean, path: string, warnings: string[]): boolean {
  if (typeof value === 'boolean') return value;
  if (value !== undefined) warnings.push(`${path} is not true or false, using ${fallback}.`);
  return fallback;
}
/** Reads the optional effects section. A missing section is silent: old styles have none. */
function readEffects(json: Record<string, unknown>, warnings: string[]): Effects {
  const d = DEFAULT_STYLE.effects;
  if (json.effects === undefined) return structuredClone(d);
  const root = json.effects;
  if (!isObject(root)) {
    warnings.push('Section "effects" is not an object, using defaults.');
    return structuredClone(d);
  }
  const R = STYLE_RANGES.effects;
  const sec = (name: string): Record<string, unknown> => {
    const v = root[name];
    if (v !== undefined && !isObject(v)) warnings.push(`Section "effects.${name}" is not an object, using defaults.`);
    return isObject(v) ? v : {};
  };
  const num = (parent: string, key: string, range: Range): number => {
    const v = sec(parent)[key];
    if (v === undefined) return range.default;
    const n = readNumber(v, range, `effects.${parent}.${key}`, warnings);
    return SEED_KEYS.has(`${parent}.${key}`) ? Math.round(n) : n;
  };
  let pixelGrid = 0;
  const pg = sec('pixel').grid;
  if (typeof pg === 'number' && Number.isFinite(pg)) {
    if (pg >= R.pixel.grid.min) pixelGrid = num('pixel', 'grid', R.pixel.grid);
  } else if (pg !== undefined) warnings.push('effects.pixel.grid is not a number, using 0.');
  const outlineOn = readBool(sec('outline').on, d.outline.on, 'effects.outline.on', warnings);
  let inlineOn = readBool(sec('inline').on, d.inline.on, 'effects.inline.on', warnings);
  if (outlineOn && inlineOn) {
    warnings.push('Outline and Inline cannot both be on, turning Inline off.');
    inlineOn = false;
  }
  return {
    melt: { amount: num('melt', 'amount', R.melt.amount), seed: num('melt', 'seed', R.melt.seed), width: num('melt', 'width', R.melt.width) },
    twist: { angle: num('twist', 'angle', R.twist.angle) },
    rough: { amount: num('rough', 'amount', R.rough.amount), seed: num('rough', 'seed', R.rough.seed) },
    pixel: { grid: pixelGrid },
    flip: readId(root.flip === undefined ? 'none' : root.flip, FLIP_IDS, 'none', 'effects.flip', warnings),
    corners: { radius: num('corners', 'radius', R.corners.radius) },
    outline: { on: outlineOn, wall: num('outline', 'wall', R.outline.wall) },
    inline: { on: inlineOn, width: num('inline', 'width', R.inline.width), inset: num('inline', 'inset', R.inline.inset) },
  };
}
export function readStyle(json: unknown): StyleResult {
  if (!isObject(json)) {
    const what = json === null ? 'null' : Array.isArray(json) ? 'an array' : `a ${typeof json}`;
    return { ok: false, error: `A style must be a JSON object, but this is ${what}.` };
  }
  const warnings: string[] = [];
  if (json.version !== 1) warnings.push(`Style version ${describeVersion(json.version)} is not 1, reading it as version 1.`);

  const base = section(json, 'base', warnings);
  const thickness = section(json, 'thickness', warnings);
  const shape = section(json, 'shape', warnings);

  const style: Style = {
    version: 1,
    base: {
      envelope: readId(base.envelope, ENVELOPE_IDS, 'none', 'base.envelope', warnings),
      strength: readNumber(base.strength, STYLE_RANGES.base.strength, 'base.strength', warnings),
      hole: readId(base.hole, HOLE_IDS, 'none', 'base.hole', warnings),
      holeSize: readNumber(base.holeSize, STYLE_RANGES.base.holeSize, 'base.holeSize', warnings),
    },
    thickness: Object.fromEntries(
      GROUP_IDS.map((g) => [g, readNumber(thickness[g], STYLE_RANGES.thickness[g], `thickness.${g}`, warnings)]),
    ) as Record<GroupId, number>,
    shape: Object.fromEntries(
      (Object.keys(STYLE_RANGES.shape) as (keyof Style['shape'])[]).map((k) => [
        k, readNumber(shape[k], STYLE_RANGES.shape[k], `shape.${k}`, warnings),
      ]),
    ) as Style['shape'],
    thinLimit:
      json.thinLimit === null
        ? null
        : readNumber(json.thinLimit, STYLE_RANGES.thinLimit, 'thinLimit', warnings),
    effects: readEffects(json, warnings),
  };
  return { ok: true, style, warnings };
}

/** JSON text of a style. Key order is fixed, so equal styles give equal text. */
export function writeStyle(style: Style): string {
  const r = readStyle(style);
  return JSON.stringify(r.ok ? r.style : DEFAULT_STYLE);
}

/**
 * True when applying the style changes nothing, as in the prototype: Base is idle when
 * envelope and hole are both "none" (strength and hole size then do nothing), Warp ignores
 * waveLength while wave is 0, and thinLimit only matters once a group is thinned.
 */
export function isDefaultStyle(style: Style): boolean {
  const d = DEFAULT_STYLE;
  return (
    style.base.envelope === 'none' &&
    style.base.hole === 'none' &&
    GROUP_IDS.every((g) => style.thickness[g] === d.thickness[g]) &&
    (Object.keys(d.shape) as (keyof Style['shape'])[]).every(
      (k) => k === 'waveLength' || style.shape[k] === d.shape[k],
    ) &&
    areEffectsOff(style.effects)
  );
}

/** True when no effect changes anything. Seeds, wall, width and inset only matter while their effect is on. */
export function areEffectsOff(e: Effects): boolean {
  return (
    e.melt.amount === 0 && e.twist.angle === 0 && e.rough.amount === 0 && e.pixel.grid === 0 &&
    e.flip === 'none' && e.corners.radius === 0 && !e.outline.on && !e.inline.on
  );
}
