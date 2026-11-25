import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as opentype from 'opentype.js';
import { describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../fonts/catalog';
import { CAPITALS, CHARSET, DIGITS, LOWERCASE, SYMBOLS, groupOf } from './charset';

describe('charset', () => {
  it('has 76 distinct characters in the export order', () => {
    expect(CHARSET).toHaveLength(76);
    expect(new Set(CHARSET).size).toBe(76);
    expect(CHARSET).toBe(CAPITALS + LOWERCASE + DIGITS + SYMBOLS);
    expect(SYMBOLS).toBe(`.,;:!?'"-()&@#`);
  });

  it('groupOf names the group of every character', () => {
    for (const c of CAPITALS) expect(groupOf(c)).toBe('capitals');
    for (const c of LOWERCASE) expect(groupOf(c)).toBe('lowercase');
    for (const c of DIGITS) expect(groupOf(c)).toBe('digits');
    for (const c of SYMBOLS) expect(groupOf(c)).toBe('symbols');
  });

  it.each(STARTER_FONTS.map((f) => [f.id, f.file] as const))('%s has every character of the set', (id, file) => {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', id, file));
    const font = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    const missing = Array.from(CHARSET).filter((c) => font.charToGlyphIndex(c) === 0);
    expect(missing).toEqual([]);
  });
});
