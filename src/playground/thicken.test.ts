import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as opentype from 'opentype.js';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { exportFont } from '../engine/export';
import { loadFont } from '../engine/load';
import { STARTER_FONTS } from '../fonts/catalog';
import {
  DEFAULT_THIN_LIMIT, GROUPS, MAX_VALUE, MIN_VALUE, ZERO_VALUES, applyGroups, capHeight, highlightEdges,
  type GroupValues,
} from './thicken';
import { SHAPE_CONTROLS, SHAPE_DEFAULTS, applyShape, type ShapeValues } from './shape';
import { BASE_DEFAULTS, ENVELOPES, HOLES, applyBase } from './base';
import { flatten, pointInPolygon, signedArea } from '../engine/geometry';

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

  it('default base leaves every glyph unchanged', () => {
    for (const { m } of models) expect(applyBase(m, BASE_DEFAULTS, capHeight(m))).toBe(m);
  });

  it('new hole shapes stay holes (counter-clockwise) and stay inside their letter, in every font', () => {
    for (const { m } of models) {
      for (const hole of HOLES.map((h) => h.id).filter((h) => h !== 'none')) {
        const out = applyBase(m, { ...BASE_DEFAULTS, hole, holeSize: 150 }, capHeight(m));
        for (const ch of 'ABDOPQR') {
          const g = out.glyphs.find((x) => x.char === ch)!;
          const polys = g.contours.map((c) => flatten(c, 16));
          polys.forEach((p, i) => {
            if (signedArea(p) <= 0) return; // outer contour
            const insideSomeOuter = polys.some((o, j) => j !== i && signedArea(o) < 0 && p.every((q) => pointInPolygon(q, o)));
            expect(insideSomeOuter, `${m.starterId} ${ch} ${hole}`).toBe(true);
          });
        }
      }
    }
  });

  it('the full pipeline (base, thickness, shape) always exports a font with A-Z', () => {
    const arbBase = fc.record({
      envelope: fc.constantFrom(...ENVELOPES.map((e) => e.id)),
      strength: fc.integer({ min: 0, max: 100 }),
      hole: fc.constantFrom(...HOLES.map((h) => h.id)),
      holeSize: fc.integer({ min: 30, max: 150 }),
    });
    fc.assert(
      fc.property(fc.constantFrom(...models), arbBase, arbValues, arbShape, ({ s, m }, b, v, sh) => {
        const cap = capHeight(m);
        const edited = applyShape(applyGroups(applyBase(m, b, cap), v), sh, cap);
        for (const g of edited.glyphs)
          for (const c of g.contours) for (const seg of c.segments) expect(Number.isFinite(seg.to.x + seg.to.y)).toBe(true);
        const back = opentype.parse(exportFont(edited, { familyName: 'Check', postScriptName: 'Check-Regular' }, s));
        for (let c = 65; c <= 90; c++) expect(back.charToGlyphIndex(String.fromCharCode(c))).toBeGreaterThan(0);
      }),
      { numRuns: 40 },
    );
  });

  it('the default thinning limit turns no contour inside out at maximum thinning, in any font', () => {
    const all = Object.fromEntries(GROUPS.map(({ id }) => [id, MIN_VALUE])) as GroupValues;
    const flipped = (m: (typeof models)[number]['m'], share: number) => {
      const out = applyGroups(m, all, share);
      let n = 0;
      out.glyphs.forEach((g, gi) =>
        g.contours.forEach((c, ci) => {
          const before = signedArea(flatten(m.glyphs[gi].contours[ci], 8));
          if (Math.sign(signedArea(flatten(c, 8))) !== Math.sign(before)) n++;
        }),
      );
      return n;
    };
    for (const { s, m } of models) {
      expect(flipped(m, 1), `${s.id} without a limit`).toBeGreaterThan(0); // the problem is real
      expect(flipped(m, DEFAULT_THIN_LIMIT), `${s.id} with the default limit`).toBe(0);
    }
  });

  it('applies a style to Creepster fast enough for live sliders', () => {
    const { m } = models.find((x) => x.s.id === 'creepster')!;
    const v = { ...ZERO_VALUES, vertical: -80, bottom: 120, curves: -60 };
    applyGroups(m, v); // warm the thickness cache, as the UI does after the first move
    const t0 = performance.now();
    applyGroups(m, { ...v, bottom: 130 });
    const ms = performance.now() - t0;
    console.info(`creepster applyGroups: ${ms.toFixed(0)} ms`);
    expect(ms).toBeLessThan(500);
  });

  // Regression: with any envelope on, Horizontal and Vertical did nothing,
  // because bent pieces of straight edges were classified as Curves.
  it('every piece of a cut edge keeps its original group, for any envelope (P6)', () => {
    for (const { s, m } of models) {
      const cap = capHeight(m);
      const edgesIn = (model: typeof m, g: 'horizontal' | 'vertical') =>
        model.glyphs.reduce((n, gl) => n + highlightEdges(gl, g, cap).length, 0);
      for (const envelope of ENVELOPES.map((e) => e.id).filter((e) => e !== 'none')) {
        const bent = applyBase(m, { ...BASE_DEFAULTS, envelope, strength: 60 }, cap);
        for (const g of ['horizontal', 'vertical'] as const) {
          if (edgesIn(m, g) === 0) continue;
          // Cut pieces mean more edges, never fewer.
          expect(edgesIn(bent, g), `${s.id} ${envelope} ${g}`).toBeGreaterThanOrEqual(edgesIn(m, g));
          const moved = applyGroups(bent, { ...ZERO_VALUES, [g]: 120 });
          expect(moved, `${s.id} ${envelope} ${g} should move something`).not.toEqual(bent);
        }
      }
    }
  });

  it('edits are not cumulative: the result depends only on the values', () => {
    const { m } = models[0];
    const v = { ...ZERO_VALUES, bottom: 120, vertical: -30 };
    expect(applyGroups(m, v)).toEqual(applyGroups(m, v));
  });
});
