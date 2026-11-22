import * as opentype from 'opentype.js';
import type { StarterFont } from '../fonts/catalog';
import { reverseContour } from './geometry';
import type { Names } from './naming';
import type { Contour, FontModel, GlyphModel } from './types';

function toPath(contours: Contour[]): opentype.Path {
  const path = new opentype.Path();
  for (const contour of contours) {
    // The model is clockwise-outer (TrueType); CFF wants counter-clockwise (R3.2).
    const c = reverseContour(contour);
    path.moveTo(c.start.x, c.start.y);
    for (const seg of c.segments) {
      if (seg.kind === 'line') path.lineTo(seg.to.x, seg.to.y);
      else path.curveTo(seg.c1.x, seg.c1.y, seg.c2.x, seg.c2.y, seg.to.x, seg.to.y);
    }
    path.close();
  }
  return path;
}

function toGlyph(g: GlyphModel): opentype.Glyph {
  return new opentype.Glyph({
    name: g.char === ' ' ? 'space' : g.char,
    unicode: g.unicode,
    advanceWidth: g.advanceWidth,
    path: toPath(g.contours),
  });
}

/**
 * Build an OpenType/CFF font (`.otf`) from the model (R3.1). Glyph 0 is an
 * empty `.notdef`, then A-Z, then space (R3.7). Contours are reversed into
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
    glyphs: [notdef, ...model.glyphs.map(toGlyph)],
  });
  return font.toArrayBuffer();
}
