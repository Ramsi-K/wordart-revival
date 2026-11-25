// Golden example test (spec 3, R9.3). Each approved style is applied with the
// engine and compared with the prototype's reference.otf. References are never
// rewritten here. On any difference the test writes an SVG of both outlines
// (and the new .otf) to scratch/golden-diff/ and fails with every differing
// letter, so Ramsi can judge and approve a known fix (R9.4). A difference only
// in B is reported as the expected R2.6 hole fix.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { CHARSET } from '../charset';
import { exportFont } from '../export';
import { flatten } from '../geometry';
import { loadFont } from '../load';
import { makePostScriptName } from '../naming';
import type { FontModel, Point } from '../types';
import { applyStyle } from './pipeline';
import { readStyle } from './style';

const TOLERANCE = 2; // font units
const GOLDEN_DIR = join(process.cwd(), '.kiro', 'specs', 'style-engine', 'golden');
const DIFF_DIR = join(process.cwd(), 'scratch', 'golden-diff');

const toBuffer = (b: Buffer): ArrayBuffer =>
  b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Largest distance from any point of `from` to the closed polyline `to`. */
function directed(from: Point[], to: Point[]): number {
  let worst = 0;
  for (const p of from) {
    let best = Infinity;
    for (let i = 0; i < to.length; i++) {
      best = Math.min(best, distToSegment(p, to[i], to[(i + 1) % to.length]));
    }
    if (best > worst) worst = best;
  }
  return worst;
}

/** Symmetric Hausdorff distance between two closed outlines. */
function hausdorff(a: Point[], b: Point[]): number {
  if (a.length === 0 || b.length === 0) return a.length === b.length ? 0 : Infinity;
  return Math.max(directed(a, b), directed(b, a));
}

function compare(actual: FontModel, reference: FontModel): string[] {
  const problems: string[] = [];
  reference.glyphs.forEach((ref) => {
    const got = actual.glyphs.find((g) => g.char === ref.char);
    if (!got) {
      problems.push(`${ref.char}: glyph missing`);
      return;
    }
    if (got.advanceWidth !== ref.advanceWidth) {
      problems.push(`${ref.char}: advance width ${got.advanceWidth} vs reference ${ref.advanceWidth}`);
    }
    if (got.contours.length !== ref.contours.length) {
      problems.push(`${ref.char}: ${got.contours.length} contours vs reference ${ref.contours.length}`);
      return;
    }
    let worst = 0;
    got.contours.forEach((c, k) => {
      worst = Math.max(worst, hausdorff(flatten(c, 16), flatten(ref.contours[k], 16)));
    });
    if (worst > TOLERANCE) problems.push(`${ref.char}: outline distance ${worst.toFixed(2)} units (max ${TOLERANCE})`);
  });
  return problems;
}

function glyphPath(m: FontModel, ch: string): string {
  const g = m.glyphs.find((x) => x.char === ch);
  if (!g) return '';
  return g.contours
    .map((c) => {
      const pts = flatten(c, 16);
      return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${(-p.y).toFixed(1)}`).join(' ') + ' Z';
    })
    .join(' ');
}

/** SVG with the reference letters (grey, top row) above the new ones (red, bottom row). */
function writeDiff(name: string, ref: FontModel, now: FontModel, chars: string[], otf: ArrayBuffer): string {
  mkdirSync(DIFF_DIR, { recursive: true });
  const upm = ref.metrics.unitsPerEm;
  const cell = upm * 1.3;
  const row = upm * 2;
  const body = chars
    .map((ch, i) => {
      const x = i * cell + upm * 0.15;
      return (
        `<g transform="translate(${x} ${upm * 1.4})"><path d="${glyphPath(ref, ch)}" fill="#444" fill-rule="nonzero"/></g>` +
        `<g transform="translate(${x} ${upm * 1.4 + row})"><path d="${glyphPath(now, ch)}" fill="#c0392b" fill-rule="nonzero"/></g>`
      );
    })
    .join('');
  const w = chars.length * cell + upm * 0.3;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${2 * row}" width="${Math.round((w / upm) * 90)}" height="${Math.round(2 * row / upm * 90)}"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
  const file = join(DIFF_DIR, `${name}-reference-vs-new.svg`);
  writeFileSync(file, svg);
  writeFileSync(join(DIFF_DIR, `${name}-new.otf`), Buffer.from(otf));
  return file;
}

const folders = readdirSync(GOLDEN_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

describe('golden examples (R9.3)', () => {
  it('finds the approved examples', () => {
    expect(folders.length).toBeGreaterThanOrEqual(4);
  });

  it.each(folders)('%s matches its reference outline', (name) => {
    const dir = join(GOLDEN_DIR, name);
    const raw = JSON.parse(readFileSync(join(dir, 'style.json'), 'utf8')) as { style: { starter: string } };
    const parsed = readStyle(raw.style);
    if (!parsed.ok) throw new Error(`${name}: style.json rejected: ${parsed.error}`);
    const starter = STARTER_FONTS.find((f) => f.id === raw.style.starter);
    if (!starter) throw new Error(`${name}: unknown starter "${raw.style.starter}"`);

    const starterBytes = readFileSync(join(process.cwd(), 'public', 'fonts', starter.id, starter.file));
    const base = loadFont(toBuffer(starterBytes), starter.id, CHARSET);
    const styled = applyStyle(base, parsed.style);
    const otf = exportFont(styled, { familyName: 'Golden Test', postScriptName: makePostScriptName('Golden Test') }, starter);
    const actual = loadFont(otf, starter.id, CHARSET);
    const reference = loadFont(toBuffer(readFileSync(join(dir, 'reference.otf'))), starter.id, CHARSET);

    const problems = compare(actual, reference);
    if (problems.length === 0) return;

    const letters = [...new Set(problems.map((p) => p[0]))];
    const onlyB = letters.length === 1 && letters[0] === 'B';
    const lines = problems.map((p) => `  ${p}`).join('\n');
    if (onlyB) {
      const file = writeDiff(name, reference, actual, ['B'], otf);
      throw new Error(
        `${name}: differs only in B, probably the R2.6 hole fix. Needs Ramsi's approval (R9.4). ` +
          `Images (grey = reference, red = new): ${file}\n${lines}`,
      );
    }
    const file = writeDiff(name, reference, actual, reference.glyphs.filter((g) => g.char !== ' ').map((g) => g.char), otf);
    throw new Error(
      `${name}: differs from the reference in ${letters.join('')}. A reference is only replaced with Ramsi's ` +
        `approval (R9.4); any difference not caused by a known fix (R2.6, R3.9) is an engine bug. ` +
        `Comparison (grey = reference, red = new): ${file}\n${lines}`,
    );
  }, 300_000); // 76 characters: about 55 s alone, up to 2.5x longer when the full suite runs in parallel
});
