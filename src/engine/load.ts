import * as opentype from 'opentype.js';
import { CHARSET } from './charset';
import { quadToCubic } from './geometry';
import { normalizeWinding } from './normalize';
import type { PathCommand } from './path-commands';
import type { Contour, FontModel, GlyphModel, Point, Segment } from './types';

function same(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

/**
 * Path commands to contours, with cleanup (R2.3, R2.5, R2.6):
 * - quadratic curves become cubic (exact),
 * - zero-length segments are dropped (all points equal the current point),
 * - a final line back to the start is dropped, since closing implies it,
 * - contours left with no segments are dropped.
 * A contour ends at `Z` or at the next `M`. Drawing commands before the first
 * `M` are ignored.
 */
export function commandsToContours(commands: PathCommand[]): Contour[] {
  const contours: Contour[] = [];
  let start: Point | null = null;
  let cur: Point = { x: 0, y: 0 };
  let segments: Segment[] = [];

  const finish = (): void => {
    if (start !== null) {
      const last = segments[segments.length - 1];
      if (last !== undefined && last.kind === 'line' && same(last.to, start)) {
        segments.pop();
      }
      if (segments.length > 0) contours.push({ start, segments });
    }
    start = null;
    segments = [];
  };

  for (const cmd of commands) {
    switch (cmd.type) {
      case 'M':
        finish();
        start = { x: cmd.x, y: cmd.y };
        cur = { x: cmd.x, y: cmd.y };
        break;
      case 'L': {
        if (start === null) break;
        const to = { x: cmd.x, y: cmd.y };
        if (!same(to, cur)) segments.push({ kind: 'line', to });
        cur = to;
        break;
      }
      case 'Q': {
        if (start === null) break;
        const q = { x: cmd.x1, y: cmd.y1 };
        const to = { x: cmd.x, y: cmd.y };
        if (!(same(q, cur) && same(to, cur))) segments.push(quadToCubic(cur, q, to));
        cur = to;
        break;
      }
      case 'C': {
        if (start === null) break;
        const c1 = { x: cmd.x1, y: cmd.y1 };
        const c2 = { x: cmd.x2, y: cmd.y2 };
        const to = { x: cmd.x, y: cmd.y };
        if (!(same(c1, cur) && same(c2, cur) && same(to, cur))) {
          segments.push({ kind: 'cubic', c1, c2, to });
        }
        cur = to;
        break;
      }
      case 'Z':
        finish();
        break;
    }
  }
  finish();
  return contours;
}

/** The file could not be parsed (R1.3). `file` names the starter font. */
export class FontLoadError extends Error {
  readonly file: string;
  constructor(file: string, reason: string) {
    super(`Could not load font "${file}": ${reason}`);
    this.name = 'FontLoadError';
    this.file = file;
  }
}

/** One or more characters of the character set are missing from the font (R1.4). */
export class MissingGlyphsError extends Error {
  readonly file: string;
  readonly missing: string[];
  constructor(file: string, missing: string[]) {
    super(`Font "${file}" is missing characters: ${missing.join(', ')}`);
    this.name = 'MissingGlyphsError';
    this.file = file;
    this.missing = missing;
  }
}

// `glyph.path` is in font units with Y up; `getPath` would flip Y for screens.
function glyphFor(font: opentype.Font, index: number, char: string): GlyphModel {
  const glyph = font.glyphs.get(index);
  const commands = glyph.path.commands as PathCommand[];
  return {
    char,
    unicode: char.charCodeAt(0),
    advanceWidth: glyph.advanceWidth ?? 0,
    contours: normalizeWinding(commandsToContours(commands)),
  };
}

/**
 * Parse a starter font into a FontModel: the characters `chars` (default: the whole
 * CHARSET) found through the character map, converted, cleaned and winding-normalized,
 * plus a space glyph (design: load.ts). `starterId` names the file in error messages.
 */
export function loadFont(buffer: ArrayBuffer, starterId: string, chars: string = CHARSET): FontModel {
  let font: opentype.Font;
  try {
    font = opentype.parse(buffer);
  } catch (e) {
    throw new FontLoadError(starterId, e instanceof Error ? e.message : String(e));
  }
  const letters = Array.from(chars);
  const indexes = letters.map((c) => font.charToGlyphIndex(c));
  const missing = letters.filter((_, i) => indexes[i] === 0);
  if (missing.length > 0) throw new MissingGlyphsError(starterId, missing);

  const glyphs = letters.map((c, i) => glyphFor(font, indexes[i], c));
  const spaceIndex = font.charToGlyphIndex(' ');
  const space: GlyphModel = {
    char: ' ',
    unicode: 32,
    advanceWidth:
      spaceIndex > 0
        ? (font.glyphs.get(spaceIndex).advanceWidth ?? 0)
        : Math.round(font.unitsPerEm / 4),
    contours: [],
  };
  glyphs.push(space);
  return {
    starterId,
    metrics: {
      unitsPerEm: font.unitsPerEm,
      ascender: font.ascender,
      descender: font.descender,
    },
    glyphs,
  };
}
