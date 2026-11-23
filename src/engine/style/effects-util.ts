// Shared helpers for the effects pack (spec 4).
import { flatten } from '../geometry';
import type { GlyphModel } from '../types';

/** 0 below 0, 1 above 1, smooth in between. */
export function smoothstep(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

/** 32-bit FNV-1a hash of numbers and strings. */
function hash(parts: readonly (number | string)[]): number {
  let h = 0x811c9dc5;
  for (const part of parts) {
    const s = `${part}|`;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
  }
  return h >>> 0;
}

/** Seeded random numbers in [0, 1): mulberry32, started from a hash of the seed and keys. Deterministic. */
export function rng(seed: number, ...keys: (number | string)[]): () => number {
  let a = hash([seed, ...keys]);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

/** Bounding box of the flattened outline, or null for a glyph with no contours. */
export function inkBounds(g: GlyphModel): Bounds | null {
  let b: Bounds | null = null;
  for (const c of g.contours) {
    for (const p of flatten(c)) {
      if (!b) b = { minX: p.x, maxX: p.x, minY: p.y, maxY: p.y };
      else {
        b.minX = Math.min(b.minX, p.x);
        b.maxX = Math.max(b.maxX, p.x);
        b.minY = Math.min(b.minY, p.y);
        b.maxY = Math.max(b.maxY, p.y);
      }
    }
  }
  return b;
}
