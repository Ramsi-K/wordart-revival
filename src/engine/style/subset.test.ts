// P11: subset equals full; chunked equals one build (spec 6, task 7, R6).
import fc from 'fast-check';
import * as opentype from 'opentype.js';
import { describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { CHARSET } from '../charset';
import { exportFont } from '../export';
import { loadStarter, arbStyle } from './pipeline.props';
import { applyStyle, applyStyleChunked, zonesFor } from './pipeline';
import { measureZones } from './metrics';
import { applyBase } from './base';
import { tagModel } from './tags';
import { DEFAULT_STYLE } from './style';

const names = { familyName: 'WRSubset', postScriptName: 'WRSubset' };
const arbChars = fc.subarray([...CHARSET], { minLength: 1 }).map((a) => a.join(''));
/** What a font contains after re-parsing: per glyph its name, width and outline (the head timestamp differs per export). */
const contents = (bytes: ArrayBuffer) => {
  const f = opentype.parse(bytes);
  return Array.from({ length: f.glyphs.length }, (_, i) => { const g = f.glyphs.get(i); return [g.name, g.advanceWidth, JSON.stringify(g.path.commands)]; });
};
const infoOf = (id: string) => STARTER_FONTS.find((f) => f.id === id) as (typeof STARTER_FONTS)[number];

describe('zonesFor', () => {
  it.each(STARTER_FONTS.map((f) => f.id))('equals the zones of the full Base output (%s)', (id) => {
    const starter = loadStarter(id);
    const base = { envelope: 'arch', strength: 80, hole: 'star', holeSize: 110 } as const;
    const ctx = { cap: measureZones(starter).cap, zones: measureZones(starter), scale: starter.metrics.unitsPerEm / 1000 };
    expect(zonesFor(starter, base)).toEqual(measureZones(applyBase(tagModel(starter), base, ctx)));
    expect(zonesFor(starter, base)).toBe(zonesFor(starter, { ...base }));
  });
});

describe('P11: subset equals full', () => {
  it.each(STARTER_FONTS.map((f) => f.id))('any style and any subset: the glyphs equal the full build (%s)', (id) => {
    const starter = loadStarter(id);
    fc.assert(
      fc.property(arbStyle, arbChars, (style, chars) => {
        const full = applyStyle(starter, style);
        const part = applyStyle(starter, style, { chars });
        for (const g of part.glyphs) expect(g).toEqual(full.glyphs.find((f) => f.char === g.char));
        for (const ch of chars) expect(part.glyphs.some((g) => g.char === ch)).toBe(true);
        expect(part.glyphs.length).toBeLessThanOrEqual(chars.length + 1);
      }),
      { numRuns: 3 },
    );
  }, 600_000);
  it('the default style returns the starter', () => {
    const starter = loadStarter('poppins');
    expect(applyStyle(starter, DEFAULT_STYLE, { chars: 'abc' })).toBe(starter);
  });
});

describe('P11: chunked equals one build', () => {
  it.each(STARTER_FONTS.map((f) => f.id))('any style: same model and same exported font (%s)', async (id) => {
    const starter = loadStarter(id);
    await fc.assert(
      fc.asyncProperty(arbStyle, fc.integer({ min: 1, max: 40 }), async (style, size) => {
        let yields = 0;
        const progress: number[] = [];
        const chunked = await applyStyleChunked(starter, style, {
          size,
          yieldTo: async () => { yields++; },
          onProgress: (done) => progress.push(done),
        });
        const full = applyStyle(starter, style);
        expect(chunked).toEqual(full);
        if (full !== starter) {
          expect(contents(exportFont(chunked, names, infoOf(id)))).toEqual(contents(exportFont(full, names, infoOf(id))));
          expect(progress[progress.length - 1]).toBe(CHARSET.length);
          expect(yields).toBe(Math.ceil(CHARSET.length / size) - 1);
        }
      }),
      { numRuns: 2 },
    );
  }, 600_000);
});
