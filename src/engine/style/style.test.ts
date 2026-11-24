import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  DEFAULT_STYLE, ENVELOPE_IDS, FLIP_IDS, GROUP_IDS, HOLE_IDS, STYLE_RANGES, areEffectsOff, isDefaultStyle, readStyle, writeStyle,
  type Style,
} from './style';

const GOLDEN_DIR = join(__dirname, '../../../.kiro/specs/style-engine/golden');

function ok(json: unknown) {
  const r = readStyle(json);
  if (!r.ok) throw new Error(r.error);
  return r;
}

const arbIn = (r: { min: number; max: number }) => fc.double({ min: r.min, max: r.max, noNaN: true }).map((n) => n + 0);

const E = STYLE_RANGES.effects;
const arbSeed = fc.integer({ min: 0, max: 2 ** 31 - 1 });
const arbEffects: fc.Arbitrary<Style['effects']> = fc
  .record({
    melt: fc.record({ amount: arbIn(E.melt.amount), seed: arbSeed, width: arbIn(E.melt.width) }),
    twist: fc.record({ angle: arbIn(E.twist.angle) }),
    rough: fc.record({ amount: arbIn(E.rough.amount), seed: arbSeed }),
    pixel: fc.record({ grid: fc.oneof(fc.constant(0), arbIn(E.pixel.grid)) }),
    flip: fc.constantFrom(...FLIP_IDS),
    corners: fc.record({ radius: arbIn(E.corners.radius) }),
    outline: fc.record({ on: fc.boolean(), wall: arbIn(E.outline.wall) }),
    inline: fc.record({ on: fc.boolean(), width: arbIn(E.inline.width), inset: arbIn(E.inline.inset) }),
  })
  .map((e) => (e.outline.on && e.inline.on ? { ...e, inline: { ...e.inline, on: false } } : e));
const arbStyle: fc.Arbitrary<Style> = fc.record({
  version: fc.constant(1 as const),
  base: fc.record({
    envelope: fc.constantFrom(...ENVELOPE_IDS),
    strength: arbIn(STYLE_RANGES.base.strength),
    hole: fc.constantFrom(...HOLE_IDS),
    holeSize: arbIn(STYLE_RANGES.base.holeSize),
  }),
  thickness: fc.record(Object.fromEntries(GROUP_IDS.map((g) => [g, arbIn(STYLE_RANGES.thickness[g])])) as Record<(typeof GROUP_IDS)[number], fc.Arbitrary<number>>),
  shape: fc.record(Object.fromEntries(
    (Object.keys(STYLE_RANGES.shape) as (keyof Style['shape'])[]).map((k) => [k, arbIn(STYLE_RANGES.shape[k])]),
  ) as Record<keyof Style['shape'], fc.Arbitrary<number>>),
  thinLimit: fc.oneof(fc.constant(null), arbIn(STYLE_RANGES.thinLimit)),
  effects: arbEffects,
});

describe('golden styles', () => {
  const names = readdirSync(GOLDEN_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  // The first four goldens (spec 3) use no effects; the six added on Day 4 cover every effect.
  const FIRST_FOUR = ['cathedral', 'cosmic-candy', 'future-racer-arcade', 'the-hollow'];
  it('finds the golden examples, including the first four', () => {
    expect(names.length).toBeGreaterThanOrEqual(10);
    for (const n of FIRST_FOUR) expect(names).toContain(n);
  });
  for (const name of names) {
    it(`${name} reads with no warnings and round-trips`, () => {
      const file = JSON.parse(readFileSync(join(GOLDEN_DIR, name, 'style.json'), 'utf8')) as { style: { effects?: unknown } };
      const r = ok(file.style);
      expect(r.warnings).toEqual([]);
      const effects = file.style.effects === undefined ? DEFAULT_STYLE.effects : file.style.effects;
      expect(r.style).toEqual({ ...(file.style as object), starter: undefined, effects });
      if (FIRST_FOUR.includes(name)) expect(areEffectsOff(r.style.effects)).toBe(true);
      expect(ok(JSON.parse(writeStyle(r.style))).style).toEqual(r.style);
    });
  }
  it('between them the goldens turn on every effect', () => {
    const on = new Set<string>();
    for (const name of names) {
      const r = ok((JSON.parse(readFileSync(join(GOLDEN_DIR, name, 'style.json'), 'utf8')) as { style: unknown }).style);
      for (const [k, v] of Object.entries(r.style.effects)) {
        if (JSON.stringify(v) !== JSON.stringify(DEFAULT_STYLE.effects[k as keyof typeof DEFAULT_STYLE.effects])) on.add(k);
      }
    }
    expect([...on].sort()).toEqual(Object.keys(DEFAULT_STYLE.effects).sort());
  });
});

describe('readStyle', () => {
  it('reads an empty object as the default style, with warnings', () => {
    const r = ok({});
    expect(r.style).toEqual(DEFAULT_STYLE);
    expect(r.warnings.length).toBeGreaterThan(0);
  });
  it('fills missing values with defaults', () => {
    const r = ok({ version: 1, shape: { width: 150 } });
    expect(r.style.shape.width).toBe(150);
    expect(r.style.shape.height).toBe(100);
    expect(r.style.thickness).toEqual(DEFAULT_STYLE.thickness);
    expect(r.style.thinLimit).toBe(20);
    expect(r.warnings.some((w) => w.includes('shape.height'))).toBe(true);
  });
  it('clamps out-of-range values with a warning', () => {
    const r = ok({ ...DEFAULT_STYLE, thickness: { ...DEFAULT_STYLE.thickness, vertical: -999, top: 999 }, shape: { ...DEFAULT_STYLE.shape, waveLength: 0 }, thinLimit: 1000 });
    expect(r.style.thickness.vertical).toBe(-150);
    expect(r.style.thickness.top).toBe(200);
    expect(r.style.shape.waveLength).toBe(0.5);
    expect(r.style.thinLimit).toBe(50);
    expect(r.warnings).toHaveLength(4);
  });
  it('uses the default for non-numbers and non-finite numbers', () => {
    const r = ok({ ...DEFAULT_STYLE, base: { ...DEFAULT_STYLE.base, strength: 'high', holeSize: Infinity }, shape: { ...DEFAULT_STYLE.shape, gap: NaN } });
    expect(r.style.base.strength).toBe(100);
    expect(r.style.base.holeSize).toBe(100);
    expect(r.style.shape.gap).toBe(0);
  });
  it('turns unknown envelope and hole ids into none', () => {
    const r = ok({ ...DEFAULT_STYLE, base: { ...DEFAULT_STYLE.base, envelope: 'blob', hole: 7 } });
    expect(r.style.base.envelope).toBe('none');
    expect(r.style.base.hole).toBe('none');
  });
  it('ignores unknown fields, including starter', () => {
    const r = ok({ ...DEFAULT_STYLE, starter: 'poppins', extra: 1 });
    expect(r.style).toEqual(DEFAULT_STYLE);
    expect(r.warnings).toEqual([]);
  });
  it('reads another version as version 1 with a warning', () => {
    const r = ok({ ...DEFAULT_STYLE, version: 2 });
    expect(r.style.version).toBe(1);
    expect(r.warnings).toHaveLength(1);
  });
  it('keeps thinLimit null (no limit)', () => {
    expect(ok({ ...DEFAULT_STYLE, thinLimit: null }).style.thinLimit).toBeNull();
  });
  it.each([null, undefined, 5, 'text', true, [], [{}]])('rejects non-object %j with a message', (v) => {
    const r = readStyle(v);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/JSON object/);
  });
});

describe('DEFAULT_STYLE and isDefaultStyle', () => {
  it('has every default from STYLE_RANGES', () => {
    expect(DEFAULT_STYLE.base.strength).toBe(STYLE_RANGES.base.strength.default);
    expect(DEFAULT_STYLE.shape.waveLength).toBe(STYLE_RANGES.shape.waveLength.default);
    for (const g of GROUP_IDS) expect(DEFAULT_STYLE.thickness[g]).toBe(STYLE_RANGES.thickness[g].default);
    expect(DEFAULT_STYLE.thinLimit).toBe(STYLE_RANGES.thinLimit.default);
  });
  it('recognizes the default style and changes', () => {
    expect(isDefaultStyle(DEFAULT_STYLE)).toBe(true);
    expect(isDefaultStyle({ ...DEFAULT_STYLE, thinLimit: null })).toBe(true);
    expect(isDefaultStyle({ ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, waveLength: 3 } })).toBe(true);
    expect(isDefaultStyle({ ...DEFAULT_STYLE, base: { ...DEFAULT_STYLE.base, envelope: 'arch' } })).toBe(false);
    expect(isDefaultStyle({ ...DEFAULT_STYLE, thickness: { ...DEFAULT_STYLE.thickness, top: 1 } })).toBe(false);
    expect(isDefaultStyle({ ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, gap: 1 } })).toBe(false);
  });
});

describe('P8 style JSON', () => {
  it('round-trips any in-range style', () => {
    fc.assert(fc.property(arbStyle, (s) => {
      const r = ok(JSON.parse(writeStyle(s)));
      expect(r.style).toEqual(s);
      expect(r.warnings).toEqual([]);
    }));
  });
  it('reading any value never throws, and gives an in-range style or a rejection', () => {
    fc.assert(fc.property(fc.anything(), (v) => {
      const r = readStyle(v);
      if (typeof v !== 'object' || v === null || Array.isArray(v)) {
        expect(r.ok).toBe(false);
        return;
      }
      expect(r.ok).toBe(true);
      if (r.ok) {
        for (const g of GROUP_IDS) expect(Number.isFinite(r.style.thickness[g])).toBe(true);
        expect(readStyle(JSON.parse(writeStyle(r.style)))).toMatchObject({ ok: true, style: r.style });
      }
    }), { numRuns: 500 });
  });
  it('reading arbitrary JSON objects with style-shaped keys never throws', () => {
    fc.assert(fc.property(
      fc.record({ version: fc.anything(), base: fc.anything(), thickness: fc.anything(), shape: fc.anything(), thinLimit: fc.anything() }),
      (v) => { expect(() => readStyle(v)).not.toThrow(); },
    ));
  });
});

describe('effects section (spec 4, rules 1 and 2)', () => {
  it('reads a style with no effects section silently, with every effect off', () => {
    const { effects: _drop, ...old } = DEFAULT_STYLE;
    const r = ok(old);
    expect(r.warnings).toEqual([]);
    expect(r.style.effects).toEqual(DEFAULT_STYLE.effects);
    expect(areEffectsOff(r.style.effects)).toBe(true);
  });
  it('fills missing effect fields and clamps out-of-range ones', () => {
    const r = ok({ ...DEFAULT_STYLE, effects: { melt: { amount: 999 }, twist: { angle: -500 }, flip: 'sideways', pixel: { grid: 4 } } });
    expect(r.style.effects.melt).toEqual({ amount: 300, seed: 0, width: 100 });
    expect(r.style.effects.twist.angle).toBe(-90);
    expect(r.style.effects.flip).toBe('none');
    expect(r.style.effects.pixel.grid).toBe(0);
    expect(r.style.effects.outline).toEqual(DEFAULT_STYLE.effects.outline);
  });
  it('reads pixel grids from 10 up, clamps above 120 (the global maximum; each font may allow less), and whole-number seeds', () => {
    const r = ok({ ...DEFAULT_STYLE, effects: { pixel: { grid: 500 }, melt: { amount: 10, seed: 7.6 }, rough: { amount: 1, seed: 2 ** 40 } } });
    expect(r.style.effects.pixel.grid).toBe(120);
    expect(r.style.effects.melt.seed).toBe(8);
    expect(r.style.effects.rough.seed).toBe(2 ** 31 - 1);
    expect(ok({ ...DEFAULT_STYLE, effects: { pixel: { grid: 10 } } }).style.effects.pixel.grid).toBe(10);
  });
  it('turns Inline off, with a warning, when Outline and Inline are both on', () => {
    const r = ok({ ...DEFAULT_STYLE, effects: { outline: { on: true, wall: 50 }, inline: { on: true, width: 12, inset: 30 } } });
    expect(r.style.effects.outline.on).toBe(true);
    expect(r.style.effects.inline.on).toBe(false);
    expect(r.style.effects.inline.width).toBe(12);
    expect(r.warnings.some((w) => w.includes('Inline'))).toBe(true);
  });
  it('uses the default for non-boolean toggles', () => {
    const r = ok({ ...DEFAULT_STYLE, effects: { outline: { on: 'yes' } } });
    expect(r.style.effects.outline.on).toBe(false);
  });
  it('has every default from STYLE_RANGES and counts an effect as off only at its default', () => {
    expect(DEFAULT_STYLE.effects.outline.wall).toBe(E.outline.wall.default);
    expect(DEFAULT_STYLE.effects.inline.inset).toBe(E.inline.inset.default);
    expect(isDefaultStyle(DEFAULT_STYLE)).toBe(true);
    const withFx = (effects: Style['effects']) => isDefaultStyle({ ...DEFAULT_STYLE, effects });
    const e = DEFAULT_STYLE.effects;
    expect(withFx({ ...e, melt: { amount: 1, seed: 0, width: 100 } })).toBe(false);
    expect(withFx({ ...e, flip: 'mirror' })).toBe(false);
    expect(withFx({ ...e, outline: { on: true, wall: 40 } })).toBe(false);
    expect(withFx({ ...e, melt: { amount: 0, seed: 99, width: 160 } })).toBe(true); // the seed only matters once melt is on
  });
  it('round-trips any in-range effects through JSON', () => {
    fc.assert(fc.property(arbEffects, (effects) => {
      const r = ok(JSON.parse(writeStyle({ ...DEFAULT_STYLE, effects })));
      expect(r.style.effects).toEqual(effects);
      expect(r.warnings).toEqual([]);
    }));
  });
});
