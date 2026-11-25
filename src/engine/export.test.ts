import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import * as opentype from 'opentype.js';
import { describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../fonts/catalog';
import { CHARSET } from './charset';
import { exportFont } from './export';
import { flatten, signedArea } from './geometry';
import { commandsToContours, loadFont } from './load';
import { makePostScriptName } from './naming';
import { normalizeWinding } from './normalize';
import type { PathCommand } from './path-commands';
import { arbGlyph } from './test-generators';
import type { FontModel, GlyphModel } from './types';

const starter = STARTER_FONTS[0];
const names = { familyName: 'Test Remix', postScriptName: makePostScriptName('Test Remix') };

function modelWith(glyph: GlyphModel, unitsPerEm = 1000): FontModel {
  const glyphs: GlyphModel[] = Array.from({ length: 26 }, (_, i) => ({
    ...glyph,
    char: String.fromCharCode(65 + i),
    unicode: 65 + i,
  }));
  glyphs.push({ char: ' ', unicode: 32, advanceWidth: 250, contours: [] });
  return {
    starterId: starter.id,
    metrics: { unitsPerEm, ascender: 800, descender: -200 },
    glyphs,
  };
}

function loadStarter(id: string, file: string): FontModel {
  const buf = readFileSync(join(__dirname, '../../public/fonts', id, file));
  return loadFont(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
    id,
  );
}

describe('exportFont', () => {
  const model = loadStarter(starter.id, starter.file);
  const bytes = exportFont(model, names, starter);
  const parsed = opentype.parse(bytes);

  it('writes CFF: starts with OTTO and re-parses as cff', () => {
    expect(String.fromCharCode(...new Uint8Array(bytes, 0, 4))).toBe('OTTO');
    expect(parsed.outlinesFormat).toBe('cff');
  });

  it('has .notdef first, then A-Z and space, with the model unitsPerEm', () => {
    expect(parsed.glyphs.get(0).name).toBe('.notdef');
    expect(parsed.glyphs.get(0).advanceWidth).toBe(Math.round(model.metrics.unitsPerEm / 2));
    for (const g of model.glyphs) expect(parsed.charToGlyphIndex(g.char)).toBeGreaterThan(0);
    expect(parsed.unitsPerEm).toBe(model.metrics.unitsPerEm);
  });

  it('exports 77 glyphs: .notdef, the character set in CHARSET order, then space', () => {
    expect(model.glyphs.map((g) => g.char).join('')).toBe(`${CHARSET} `);
    expect(parsed.glyphs.length).toBe(78);
    const order = [...CHARSET, ' '].map((c) => parsed.charToGlyphIndex(c));
    expect(order).toEqual(order.map((_, i) => i + 1));
  });
  it('names every glyph with a valid, unique PostScript name (standard names for digits and symbols)', () => {
    const font = opentype.parse(exportFont(model, names, starter));
    const all = Array.from({ length: font.glyphs.length }, (_, i) => font.glyphs.get(i).name);
    for (const n of all) expect(n, String(n)).toMatch(/^[A-Za-z.][A-Za-z0-9._]*$/);
    expect(new Set(all).size).toBe(all.length);
    const byChar = (c: string) => font.glyphs.get(font.charToGlyphIndex(c)).name;
    expect([byChar('a'), byChar('A'), byChar('0'), byChar('('), byChar('#'), byChar(' ')]).toEqual(['a', 'A', 'zero', 'parenleft', 'numbersign', 'space']);
  });
  it('keeps every advance width through export and re-import', () => {
    const again = loadFont(bytes, starter.id);
    expect(again.glyphs.map((g) => [g.char, g.advanceWidth])).toEqual(
      model.glyphs.map((g) => [g.char, g.advanceWidth]),
    );
  });
  it('writes family name, copyright and license into the name table', () => {
    const n = parsed.names.windows ?? parsed.names.unicode;
    expect(n.fontFamily.en).toBe('Test Remix');
    expect(n.postScriptName.en).toBe(names.postScriptName);
    expect(n.copyright.en).toContain(starter.copyright);
    expect(n.copyright.en).toContain('Modified with WordArt Revival.');
    expect(n.license.en).toBe('SIL Open Font License 1.1');
    expect(n.licenseURL.en).toBe('https://openfontlicense.org');
    expect(n.designer.en).toBe(starter.designer);
    expect(n.description.en).toBe(`Based on ${starter.displayName}.`);
  });

  it('keeps unitsPerEm for a non-1000 value', () => {
    const glyph = fc.sample(arbGlyph, 1)[0];
    const out = opentype.parse(exportFont(modelWith(glyph, 2048), names, starter));
    expect(out.unitsPerEm).toBe(2048);
  });

  it('P7: exported outer contours are counter-clockwise, counters clockwise', () => {
    fc.assert(
      fc.property(arbGlyph, (g) => {
        const normalized = { ...g, contours: normalizeWinding(g.contours) };
        const out = opentype.parse(exportFont(modelWith(normalized), names, starter));
        const contours = commandsToContours(
          out.glyphs.get(out.charToGlyphIndex(g.char)).path.commands as PathCommand[],
        );
        expect(contours.length).toBe(normalized.contours.length);
        contours.forEach((c, i) => {
          const area = signedArea(flatten(c));
          if (i === 0) expect(area).toBeGreaterThan(0);
          else expect(area).toBeLessThan(0);
        });
      }),
      { numRuns: 50 },
    );
  });

  it('P4: advance widths survive export and parse', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 4000 }), (w) => {
        const base = fc.sample(arbGlyph, 1)[0];
        const m = modelWith({ ...base, advanceWidth: w });
        const out = opentype.parse(exportFont(m, names, starter));
        for (const g of m.glyphs) {
          expect(out.glyphs.get(out.charToGlyphIndex(g.char)).advanceWidth).toBe(g.advanceWidth);
        }
      }),
      { numRuns: 30 },
    );
  });
});
