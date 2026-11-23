import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as opentype from 'opentype.js';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { exportFont } from '../engine/export';
import { loadFont } from '../engine/load';
import { STARTER_FONTS } from '../fonts/catalog';
import { GROUPS, MAX_VALUE, MIN_VALUE, ZERO_VALUES, applyGroups, capHeight, type GroupValues } from './thicken';
import { SHAPE_CONTROLS, SHAPE_DEFAULTS, applyShape, type ShapeValues } from './shape';

const arbShape = fc
  .tuple(...SHAPE_CONTROLS.map((c) => fc.integer({ min: Math.ceil(c.min * 10), max: Math.floor(c.max * 10) })))
  .map((vs) => Object.fromEntries(SHAPE_CONTROLS.map((c, i) => [c.id, vs[i] / 10])) as ShapeValues);

const models = STARTER_FONTS.map((s) => {
  const buf = readFileSync(join(__dirname, '../../public/fonts', s.id, s.file));
  return { s, m: loadFont(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, s.id) };
});

const arbValues = fc
  .tuple(...GROUPS.map(() => fc.integer({ min: MIN_VALUE, max: MAX_VALUE })))
  .map((vs) => Object.fromEntries(GROUPS.map(({ id }, i) => [id, vs[i]])) as GroupValues);

describe('playground thickness prototype', () => {
  it('thickness 0 leaves every glyph unchanged', () => {
    for (const { m } of models) expect(applyGroups(m, ZERO_VALUES)).toBe(m);
  });

  it('any slider setting gives finite points and a font that exports and re-parses with A-Z', () => {
    fc.assert(
      fc.property(fc.constantFrom(...models), arbValues, ({ s, m }, v) => {
        const edited = applyGroups(m, v);
        for (const g of edited.glyphs)
          for (const c of g.contours) {
            expect(Number.isFinite(c.start.x) && Number.isFinite(c.start.y)).toBe(true);
            for (const seg of c.segments) expect(Number.isFinite(seg.to.x) && Number.isFinite(seg.to.y)).toBe(true);
          }
        const back = opentype.parse(exportFont(edited, { familyName: 'Check', postScriptName: 'Check-Regular' }, s));
        for (let c = 65; c <= 90; c++) expect(back.charToGlyphIndex(String.fromCharCode(c))).toBeGreaterThan(0);
      }),
      { numRuns: 60 },
    );
  });

  it('default shape leaves every glyph unchanged', () => {
    for (const { m } of models) expect(applyShape(m, SHAPE_DEFAULTS, capHeight(m))).toBe(m);
  });

  it('any thickness and shape setting exports with A-Z and whole-number advance widths', () => {
    fc.assert(
      fc.property(fc.constantFrom(...models), arbValues, arbShape, ({ s, m }, v, sh) => {
        const edited = applyShape(applyGroups(m, v), sh, capHeight(m));
        for (const g of edited.glyphs) {
          expect(Number.isInteger(g.advanceWidth) && g.advanceWidth >= 0).toBe(true);
          for (const c of g.contours) for (const seg of c.segments) expect(Number.isFinite(seg.to.x + seg.to.y)).toBe(true);
        }
        const back = opentype.parse(exportFont(edited, { familyName: 'Check', postScriptName: 'Check-Regular' }, s));
        for (let c = 65; c <= 90; c++) expect(back.charToGlyphIndex(String.fromCharCode(c))).toBeGreaterThan(0);
        expect(back.glyphs.get(back.charToGlyphIndex('A')).advanceWidth).toBe(edited.glyphs[0].advanceWidth);
      }),
      { numRuns: 40 },
    );
  });

  it('edits are not cumulative: the result depends only on the values', () => {
    const { m } = models[0];
    const v = { ...ZERO_VALUES, bottom: 120, vertical: -30 };
    expect(applyGroups(m, v)).toEqual(applyGroups(m, v));
  });
});
