import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_STYLE, STYLE_RANGES, applyStyle, pixelMaxFor } from '../../engine/style';
import type { Style } from '../../engine/style';
import { loadFont } from '../../engine/load';
import { STARTER_FONTS } from '../../fonts/catalog';
import { iconArt } from '../font/icons';
import {
  EFFECT_GROUPS, ENVELOPE_CHOICES, FLIP_CHOICES, HOLE_CHOICES, getAt, groupPaths, isGroupActive, resetGroup, setAt, setField,
} from './effectGroups';
import type { Field } from './effectGroups';
type Rangeish = { min: number; max: number; default: number };
const isRange = (v: unknown): v is Rangeish => typeof v === 'object' && v !== null && 'min' in v && 'max' in v && 'default' in v;
function leaves(node: unknown, path: string[] = []): { path: string; range: Rangeish }[] {
  if (isRange(node)) return [{ path: path.join('.'), range: node }];
  return Object.entries(node as object).flatMap(([k, v]) => leaves(v, [...path, k]));
}
const allFields = EFFECT_GROUPS.flatMap((g) => g.fields);
const fieldAt = (path: string): Field => allFields.find((f) => f.path === path)!;
describe('effect groups table (R3.2, R4.1)', () => {
  it('has the 17 groups of R2.6 in order with unique ids', () => {
    expect(EFFECT_GROUPS.map((g) => g.label)).toEqual([
      'Base shapes', 'Hole shapes', 'Thickness groups', 'Stretch', 'Slant', 'Wave', 'Curve', 'Bounce', 'Gap', 'Melt',
      'Twist', 'Rough', 'Pixel', 'Flip', 'Corners', 'Outline', 'Inline',
    ]);
    expect(new Set(EFFECT_GROUPS.map((g) => g.id)).size).toBe(EFFECT_GROUPS.length);
  });
  it('covers every STYLE_RANGES control exactly once', () => {
    const expected = leaves(STYLE_RANGES).map((l) => l.path).sort();
    expect(expected).toHaveLength(29);
    expect(groupPaths().filter((p) => expected.includes(p)).sort()).toEqual(expected);
    expect(new Set(groupPaths()).size).toBe(groupPaths().length);
  });
  it('covers the choices and toggles (envelope, hole, flip, outline, inline)', () => {
    for (const p of ['base.envelope', 'base.hole', 'effects.flip', 'effects.outline.on', 'effects.inline.on']) {
      expect(groupPaths(), p).toContain(p);
    }
    expect(ENVELOPE_CHOICES).toHaveLength(9);
    expect(HOLE_CHOICES).toHaveLength(7);
    expect(FLIP_CHOICES).toHaveLength(3);
  });
  it('uses the STYLE_RANGES minimum, maximum and default for every slider (Pixel: a lower maximum per font, and 0 for off)', () => {
    for (const { path, range } of leaves(STYLE_RANGES)) {
      const f = fieldAt(path);
      expect(getAt(DEFAULT_STYLE, path), path).toBeDefined();
      if (f.kind !== 'slider') continue; // seeds are rerolled, not dragged
      for (const id of STARTER_FONTS.map((s) => s.id)) {
        if (path === 'effects.pixel.grid') {
          expect(f.min).toBe(0);
          expect(f.max(id)).toBe(pixelMaxFor(id));
          expect(f.max(id)).toBeLessThanOrEqual(range.max);
        } else {
          expect([f.min, f.max(id)], path).toEqual([range.min, range.max]);
        }
      }
    }
  });
  it('turns a Pixel size below its minimum into off', () => {
    const f = fieldAt('effects.pixel.grid');
    expect(f.kind === 'slider' && f.snap?.(9)).toBe(0);
    expect(f.kind === 'slider' && f.snap?.(10)).toBe(10);
  });
  it('seeds are rerolled, melt and rough have a Reroll button (R4.1)', () => {
    expect(fieldAt('effects.melt.seed').kind).toBe('reroll');
    expect(fieldAt('effects.rough.seed').kind).toBe('reroll');
  });
});
describe('reset and the "on" dot (R3.4, R4.4)', () => {
  // Any mix of controls moved away from their defaults.
  const arbStyle = fc.array(fc.boolean(), { minLength: allFields.length, maxLength: allFields.length }).map((mask): Style => {
    let s: Style = DEFAULT_STYLE;
    allFields.forEach((f, i) => {
      if (!mask[i]) return;
      if (f.kind === 'slider') s = setAt(s, f.path, Math.min(f.max('bungee'), f.min + 12));
      else if (f.kind === 'reroll') s = setAt(s, f.path, 99);
      else if (f.kind === 'toggle') s = setField(s, f, true);
      else if (f.kind === 'colour') return;
      else s = setAt(s, f.path, f.options[1].id);
    });
    return s;
  });
  it('the default style lights no dot', () => {
    for (const g of EFFECT_GROUPS) expect(isGroupActive(g, DEFAULT_STYLE), g.id).toBe(false);
  });
  it('Reset returns only that effect to its default and leaves other groups alone', () => {
    fc.assert(
      fc.property(arbStyle, fc.constantFrom(...EFFECT_GROUPS), (style, group) => {
        const after = resetGroup(group, style);
        for (const f of group.fields) expect(getAt(after, f.path)).toEqual(getAt(DEFAULT_STYLE, f.path));
        expect(isGroupActive(group, after)).toBe(false);
        // Fields that the group does not own keep their values (outline resets only 'on' of outline, not inline).
        const own = new Set(group.fields.map((f) => f.path));
        for (const f of allFields) if (!own.has(f.path)) expect(getAt(after, f.path)).toEqual(getAt(style, f.path));
      }),
      { numRuns: 60 },
    );
  });
  it('a changed control lights its own dot only', () => {
    const slant = EFFECT_GROUPS.find((g) => g.id === 'slant')!;
    const s = setAt(DEFAULT_STYLE, 'shape.slant', 10);
    expect(EFFECT_GROUPS.filter((g) => isGroupActive(g, s)).map((g) => g.id)).toEqual([slant.id]);
  });
  it('turning Outline on turns Inline off and the other way round (readStyle allows only one)', () => {
    const outline = fieldAt('effects.outline.on');
    const inline = fieldAt('effects.inline.on');
    const both = setField(setField(DEFAULT_STYLE, outline, true), inline, true);
    expect(both.effects.inline.on).toBe(true);
    expect(both.effects.outline.on).toBe(false);
    expect(setField(both, outline, true).effects.inline.on).toBe(false);
  });
});
describe('live icons (R3.3)', () => {
  const bytes = readFileSync(join(process.cwd(), 'public', 'fonts', 'bungee', STARTER_FONTS.find((s) => s.id === 'bungee')!.file));
  const model = loadFont(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, 'bungee');
  it('each group draws an A that differs from the plain A (the effect is on)', () => {
    const plain = iconArt(model)!;
    expect(plain.d.length).toBeGreaterThan(10);
    for (const g of EFFECT_GROUPS) {
      const art = iconArt(applyStyle(model, g.demo(DEFAULT_STYLE)));
      expect(art, g.id).not.toBeNull();
      expect(art!.d, g.id).not.toBe(plain.d);
    }
  });
  it('a demo style changes only its own group', () => {
    for (const g of EFFECT_GROUPS) {
      const demo = g.demo(DEFAULT_STYLE);
      const active = EFFECT_GROUPS.filter((o) => isGroupActive(o, demo)).map((o) => o.id);
      expect(active, g.id).toEqual([g.id]);
    }
  });
});
