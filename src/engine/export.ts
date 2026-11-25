import * as opentype from 'opentype.js';
import type { StarterFont } from '../fonts/catalog';
import { reverseContour } from './geometry';
import type { Names } from './naming';
import type { Contour, FontModel, GlyphModel } from './types';

// CFF stores integers. opentype.js rounds relative moves, so fractional
// coordinates drift along a contour. Rounding absolute coordinates here keeps
// every point within 0.5 units of the model and closes contours exactly.
const r = Math.round;
function toPath(contours: Contour[]): opentype.Path {
  const path = new opentype.Path();
  for (const contour of contours) {
    // The model is clockwise-outer (TrueType); CFF wants counter-clockwise (R3.2).
    const c = reverseContour(contour);
    path.moveTo(r(c.start.x), r(c.start.y));
    for (const seg of c.segments) {
      if (seg.kind === 'line') path.lineTo(r(seg.to.x), r(seg.to.y));
      else path.curveTo(r(seg.c1.x), r(seg.c1.y), r(seg.c2.x), r(seg.c2.y), r(seg.to.x), r(seg.to.y));
    }
    path.close();
  }
  return path;
}

/**
 * Standard (Adobe Glyph List) names for every non-letter in the character set. CFF glyph names
 * must be valid PostScript names: "(" and ")" are delimiters, and apps and validators expect
 * "zero", "period" and so on. Letters are their own standard names.
 */
export const GLYPH_NAMES: Readonly<Record<string, string>> = {
  ' ': 'space', '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five',
  '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '.': 'period', ',': 'comma',
  ';': 'semicolon', ':': 'colon', '!': 'exclam', '?': 'question', "'": 'quotesingle',
  '"': 'quotedbl', '-': 'hyphen', '(': 'parenleft', ')': 'parenright', '&': 'ampersand',
  '@': 'at', '#': 'numbersign',
};
export const glyphName = (ch: string): string => GLYPH_NAMES[ch] ?? ch;
function toGlyph(g: GlyphModel): opentype.Glyph {
  return new opentype.Glyph({
    name: glyphName(g.char),
    unicode: g.unicode,
    advanceWidth: g.advanceWidth,
    path: toPath(g.contours),
  });
}

/**
 * Build an OpenType/CFF font (`.otf`) from the model (R3.1). Glyph 0 is an
 * empty `.notdef`, then the character set in CHARSET order, then space (R3.7). Contours are reversed into
 * CFF winding (R3.2). Name, copyright and license fields carry the credit (R3.5).
 * `unitsPerEm` is passed through unchanged (R3.8).
 */
export function exportFont(model: FontModel, names: Names, starter: StarterFont): ArrayBuffer {
  const notdef = new opentype.Glyph({
    name: '.notdef',
    advanceWidth: Math.round(model.metrics.unitsPerEm / 2),
    path: new opentype.Path(),
  });
  const font = new opentype.Font({
    familyName: names.familyName,
    styleName: 'Regular',
    postScriptName: names.postScriptName,
    copyright: `${starter.copyright}. Modified with WordArt Revival.`,
    license: 'SIL Open Font License 1.1',
    licenseURL: 'https://openfontlicense.org',
    designer: starter.designer,
    description: `Based on ${starter.displayName}.`,
    unitsPerEm: model.metrics.unitsPerEm,
    ascender: model.metrics.ascender,
    descender: model.metrics.descender,
    // opentype.js derives usWinAscent/usWinDescent from the glyph bounds, not
    // from `ascender`/`descender`. Set them so all vertical metrics follow
    // model.metrics (spec 3, R5). hhea and sTypo* already do.
    tables: {
      os2: {
        usWinAscent: Math.max(0, model.metrics.ascender),
        usWinDescent: Math.max(0, -model.metrics.descender),
      },
    },
    glyphs: [notdef, ...model.glyphs.map(toGlyph)],
  });
  return font.toArrayBuffer();
}
