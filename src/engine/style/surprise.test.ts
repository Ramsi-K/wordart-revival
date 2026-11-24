import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import * as opentype from 'opentype.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { exportFont } from '../export';
import { flatten } from '../geometry';
import { loadFont } from '../load';
import { makePostScriptName } from '../naming';
import type { PathCommand } from '../path-commands';
import type { FontModel } from '../types';
import { applyStyle } from './pipeline';
import { STYLE_RANGES, isDefaultStyle, readStyle, type Style } from './style';
import { SURPRISE_RANGES, surprise } from './surprise';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id));
  }
});
const names = { familyName: 'Surprise Test', postScriptName: makePostScriptName('Surprise Test') };
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);

type Pt = { x: number; y: number };
/** Closed polylines of one exported glyph, in font units . */
function polylines(glyph: opentype.Glyph): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  let last: Pt = { x: 0, y: 0 };
  const N = 12;
  for (const c of glyph.path.commands as PathCommand[]) {
    if (c.type === 'M') { if (cur.length) out.push(cur); cur = [{ x: c.x, y: c.y }]; last = { x: c.x, y: c.y }; }
    else if (c.type === 'L') { cur.push({ x: c.x, y: c.y }); last = { x: c.x, y: c.y }; }
    else if (c.type === 'Q') {
      for (let i = 1; i <= N; i++) {
        const t = i / N, u = 1 - t;
        cur.push({ x: u * u * last.x + 2 * u * t * c.x1 + t * t * c.x, y: u * u * last.y + 2 * u * t * c.y1 + t * t * c.y });
      }
      last = { x: c.x, y: c.y };
    } else if (c.type === 'C') {
      for (let i = 1; i <= N; i++) {
        const t = i / N, u = 1 - t;
        cur.push({
          x: u ** 3 * last.x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x,
          y: u ** 3 * last.y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y,
        });
      }
      last = { x: c.x, y: c.y };
    } else if (c.type === 'Z') { if (cur.length) out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out;
}
/** Nonzero-fill ink on a 48-row grid over the bounding box: how many cells are inside. One scan per row. */
function inkCells(lines: Pt[][]): number {
  const pts = lines.flat();
  if (!pts.length) return 0;
  const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x));
  const y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y));
  const G = 48;
  let n = 0;
  for (let j = 0; j < G; j++) {
    const py = y0 + ((j + 0.5) / G) * (y1 - y0);
    const hits: [number, number][] = []; // x of a crossing, +1 upward / -1 downward
    for (const l of lines) for (let k = 0; k < l.length; k++) {
      const a = l[k], b = l[(k + 1) % l.length];
      if ((a.y <= py) === (b.y <= py)) continue;
      hits.push([a.x + ((py - a.y) / (b.y - a.y)) * (b.x - a.x), b.y > a.y ? 1 : -1]);
    }
    hits.sort((u, v) => u[0] - v[0]);
    let w = 0;
    for (let k = 0; k + 1 < hits.length; k++) {
      w += hits[k][1];
      if (w !== 0) n += Math.max(0, Math.round(((hits[k + 1][0] - hits[k][0]) / ((x1 - x0) || 1)) * G));
    }
  }
  return n;
}
/** Segments of the outline scaled into a unit box. */
function unitSegments(lines: Pt[][]): [Pt, Pt][] {
  const pts = lines.flat();
  const x0 = Math.min(...pts.map((p) => p.x)), y0 = Math.min(...pts.map((p) => p.y));
  const sx = Math.max(...pts.map((p) => p.x)) - x0 || 1, sy = Math.max(...pts.map((p) => p.y)) - y0 || 1;
  const segs: [Pt, Pt][] = [];
  for (const l of lines) for (let k = 0; k < l.length; k++) {
    const a = l[k], b = l[(k + 1) % l.length];
    segs.push([{ x: (a.x - x0) / sx, y: (a.y - y0) / sy }, { x: (b.x - x0) / sx, y: (b.y - y0) / sy }]);
  }
  return segs;
}
function sample(segs: [Pt, Pt][], n: number): Pt[] {
  const len = segs.map(([a, b]) => Math.hypot(b.x - a.x, b.y - a.y));
  const total = len.reduce((s, v) => s + v, 0) || 1;
  const out: Pt[] = [];
  let k = 0, acc = 0;
  for (let i = 0; i < n; i++) {
    const d = ((i + 0.5) / n) * total;
    while (k < segs.length - 1 && acc + len[k] < d) acc += len[k++];
    const t = len[k] ? (d - acc) / len[k] : 0;
    const [a, b] = segs[k];
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return out;
}
/** True when the point lies within `limit` of some segment. Stops at the first one. */
function within(p: Pt, segs: [Pt, Pt][], limit: number): boolean {
  for (const [a, b] of segs) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
    if (Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) < limit) return true;
  }
  return false;
}
/** Symmetric Hausdorff distance below `limit`: 64 samples of each outline all lie within `limit` of the other. */
function hausdorffBelow(a: [Pt, Pt][], sa: Pt[], b: [Pt, Pt][], sb: Pt[], limit: number): boolean {
  return sa.every((p) => within(p, b, limit)) && sb.every((p) => within(p, a, limit));
}

/** Acceptance checks of one look (R9.4, R9.5): export, A-Z, finite, widths, no clipping, visible and distinct letters. */
function lookFailures(label: string, starter: string, style: Style): string[] {
  const failures: string[] = [];
  const out = applyStyle(models.get(starter) as FontModel, style);
  for (const g of out.glyphs) {
    if (!Number.isInteger(g.advanceWidth)) failures.push(`${label}: non-integer width`);
    for (const c of g.contours) for (const p of flatten(c, 4)) if (!(Number.isFinite(p.x) && Number.isFinite(p.y))) failures.push(`${label}: non-finite point`);
  }
  const spec = STARTER_FONTS.find((f) => f.id === starter) as (typeof STARTER_FONTS)[number];
  const font = opentype.parse(exportFont(out, names, spec));
  if (font.glyphs.length !== out.glyphs.length + 1) failures.push(`${label}: glyph count ${font.glyphs.length} vs ${out.glyphs.length} + .notdef`); // the exporter adds .notdef
  if (font.ascender !== out.metrics.ascender || font.descender !== out.metrics.descender) failures.push(`${label}: exported metrics differ from the edited font`);
  const letters: { segs: [Pt, Pt][]; pts: Pt[] }[] = [];
  for (let i = 0; i < 26; i++) {
    const ch = String.fromCharCode(65 + i);
    const idx = font.charToGlyphIndex(ch);
    if (idx <= 0) { failures.push(`${label}: ${ch} missing`); letters.push({ segs: [], pts: [] }); continue; }
    const glyph = font.glyphs.get(idx);
    const edited = out.glyphs.find((g) => g.unicode === 65 + i);
    if (edited && glyph.advanceWidth !== edited.advanceWidth) failures.push(`${label}: ${ch} advance ${glyph.advanceWidth} vs ${edited.advanceWidth}`);
    const lines = polylines(glyph);
    const ys = lines.flat().map((p) => p.y);
    if (ys.length && (Math.max(...ys) > font.ascender + 1 || Math.min(...ys) < font.descender - 1)) failures.push(`${label}: ${ch} clipped by ascender/descender`);
    if (inkCells(lines) === 0) { failures.push(`${label}: ${ch} has no area`); letters.push({ segs: [], pts: [] }); continue; }
    const segs = unitSegments(lines);
    letters.push({ segs, pts: sample(segs, 64) });
  }
  for (let a = 0; a < 26; a++) for (let b = a + 1; b < 26; b++) {
    if (!letters[a].segs.length || !letters[b].segs.length) continue;
    if (hausdorffBelow(letters[a].segs, letters[a].pts, letters[b].segs, letters[b].pts, 0.03)) {
      failures.push(`${label}: ${String.fromCharCode(65 + a)} and ${String.fromCharCode(65 + b)} near-identical`);
    }
  }
  return failures;
}
describe('surprise', () => {
  it('P10: the same seed gives the same starter and style', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 - 1 }), (seed) => {
        expect(surprise(seed)).toEqual(surprise(seed));
      }),
      { numRuns: 200 },
    );
  });
  it('P10: every style is in range, round-trips readStyle without warnings, and is never the default style', () => {
    for (const seed of SEEDS) {
      const s = surprise(seed);
      expect(s.seed).toBe(seed);
      expect(STARTER_FONTS.some((f) => f.id === s.starter)).toBe(true);
      const r = readStyle(JSON.parse(JSON.stringify(s.style)));
      expect(r.ok && r.warnings).toEqual([]);
      expect(r.ok && r.style).toEqual(s.style);
      expect(isDefaultStyle(s.style)).toBe(false);
    }
  });
  it('R9.2: conflict rules hold and the starter fonts and families vary', () => {
    const starters = new Set<string>();
    let flips = 0, pixels = 0, outlines = 0, inlines = 0;
    for (const seed of SEEDS) {
      const { starter, style } = surprise(seed);
      const e = style.effects;
      starters.add(starter);
      if (e.pixel.grid > 0) {
        pixels++;
        expect(e.rough.amount).toBe(0);
        expect(e.melt.amount).toBe(0);
        expect(e.outline.on || e.inline.on).toBe(false);
      }
      expect(e.outline.on && e.inline.on).toBe(false);
      if (e.flip !== 'none') flips++;
      if (e.outline.on) outlines++;
      if (e.inline.on) inlines++;
      expect(style.thinLimit).toBe(STYLE_RANGES.thinLimit.default);
    }
    expect(starters.size).toBe(STARTER_FONTS.length);
    expect(pixels).toBeGreaterThan(0);
    expect(outlines).toBeGreaterThan(0);
    expect(inlines).toBeGreaterThan(0);
    expect(flips).toBeGreaterThan(0);
    expect(flips).toBeLessThan(SEEDS.length / 2); // Flip is rare
  });
  it('readability example: seed 601845 (heart + square holes on Zilla Slab) fails at strength 76 and passes inside the 30..70 range', () => {
    const { starter, style } = surprise(601845);
    expect(starter).toBe('zillaslab');
    expect(style.base.envelope).toBe('heart');
    expect(style.base.hole).toBe('square');
    expect(style.base.strength).toBeLessThanOrEqual(SURPRISE_RANGES.envelopeStrength[1]);
    expect(lookFailures('range', starter, style)).toEqual([]);
    const strong: Style = { ...style, base: { ...style.base, strength: 76 } };
    expect(lookFailures('76', starter, strong).some((m) => m.includes('near-identical'))).toBe(true);
  }, 300_000);
  it('P10 + R9.4/R9.5: 200 seeds export with A-Z, matching the edited font, no clipping, visible and distinct letters', () => {
    const failures: string[] = [];
    for (const seed of SEEDS) {
      const { starter, style } = surprise(seed);
      failures.push(...lookFailures(`seed ${seed} ${starter} ${JSON.stringify(style)}`, starter, style));
    }
    expect(failures).toEqual([]);
  }, 1_200_000);
});
