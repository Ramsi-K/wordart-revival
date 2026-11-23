// Minimal typings for the parts of opentype.js 2.0 the engine uses.
// The package ships no type declarations.
declare module 'opentype.js' {
  export type RawPathCommand = {
    type: string;
    x?: number;
    y?: number;
    x1?: number;
    y1?: number;
    x2?: number;
    y2?: number;
  };
  export class Path {
    commands: RawPathCommand[];
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    curveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number): void;
    close(): void;
  }
  export class Glyph {
    constructor(options: {
      name: string;
      unicode?: number;
      advanceWidth?: number;
      path?: Path;
    });
    name: string;
    advanceWidth?: number;
    path: Path;
    getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
  }
  export class Font {
    constructor(options: {
      familyName: string;
      styleName: string;
      postScriptName?: string;
      copyright?: string;
      license?: string;
      licenseURL?: string;
      designer?: string;
      description?: string;
      unitsPerEm: number;
      ascender: number;
      descender: number;
      /** Values merged over the generated tables, e.g. `os2.usWinAscent`. */
      tables?: { os2?: Record<string, number> };
      glyphs: Glyph[];
    });
    unitsPerEm: number;
    ascender: number;
    descender: number;
    charToGlyphIndex(char: string): number;
    glyphs: { get(index: number): Glyph; length: number };
    tables: Record<string, Record<string, unknown>>;
    names: Record<string, Record<string, Record<string, string>>>;
    outlinesFormat: string;
    toArrayBuffer(): ArrayBuffer;
  }
  export function parse(buffer: ArrayBuffer): Font;
}
