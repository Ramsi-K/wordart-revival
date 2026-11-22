import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as opentype from 'opentype.js';
import { describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../fonts/catalog';
import { exportFont } from './export';
import { samplePoints } from './geometry';
import { loadFont } from './load';
import { makePostScriptName } from './naming';

const TOLERANCE = 1; // font units (font-engine steering)

describe.each(STARTER_FONTS.map((s) => [s.id, s] as const))('round trip: %s', (_id, starter) => {
  const buf = readFileSync(join(__dirname, '../../public/fonts', starter.id, starter.file));
  const original = loadFont(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
    starter.id,
  );
  const familyName = `${starter.displayName} Remix`;
  const names = { familyName, postScriptName: makePostScriptName(familyName) };
  const bytes = exportFont(original, names, starter);
  const again = loadFont(bytes, starter.id);

  it('keeps the glyph count and unitsPerEm', () => {
    expect(opentype.parse(bytes).outlinesFormat).toBe('cff');
    expect(again.glyphs).toHaveLength(original.glyphs.length);
    expect(again.metrics.unitsPerEm).toBe(original.metrics.unitsPerEm);
  });

  it('keeps advance widths exactly', () => {
    expect(again.glyphs.map((g) => [g.char, g.advanceWidth])).toEqual(
      original.glyphs.map((g) => [g.char, g.advanceWidth]),
    );
  });

  it('keeps every sample point within 1 font unit', () => {
    let maxDist = 0;
    for (let i = 0; i < original.glyphs.length; i++) {
      const a = original.glyphs[i];
      const b = again.glyphs[i];
      expect(b.char).toBe(a.char);
      expect(b.contours).toHaveLength(a.contours.length);
      a.contours.forEach((ca, ci) => {
        const pa = samplePoints(ca);
        const pb = samplePoints(b.contours[ci]);
        expect(pb).toHaveLength(pa.length);
        pa.forEach((p, k) => {
          maxDist = Math.max(maxDist, Math.hypot(p.x - pb[k].x, p.y - pb[k].y));
        });
      });
    }
    expect(maxDist).toBeLessThanOrEqual(TOLERANCE);
  });
});
