import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  DEFAULT_STYLE, ENVELOPE_IDS, GROUP_IDS, HOLE_IDS, STYLE_RANGES, isDefaultStyle, readStyle, writeStyle,
  type Style,
} from './style';

const GOLDEN_DIR = join(__dirname, '../../../.kiro/specs/style-engine/golden');

function ok(json: unknown) {
  const r = readStyle(json);
  if (!r.ok) throw new Error(r.error);
  return r;
}

const arbIn = (r: { min: number; max: number }) => fc.double({ min: r.min, max: r.max, noNaN: true }).map((n) => n + 0);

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
});

describe('golden styles', () => {
  const names = readdirSync(GOLDEN_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  it('finds the four golden examples', () => expect(names).toHaveLength(4));
  for (const name of names) {
    it(`${name} reads with no warnings and round-trips`, () => {
      const file = JSON.parse(readFileSync(join(GOLDEN_DIR, name, 'style.json'), 'utf8')) as { style: unknown };
      const r = ok(file.style);
      expect(r.warnings).toEqual([]);
      expect(r.style).toEqual({ ...(file.style as object), starter: undefined });
      expect(ok(JSON.parse(writeStyle(r.style))).style).toEqual(r.style);
    });
  }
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
