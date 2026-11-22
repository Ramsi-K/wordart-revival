import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { samplePoints } from './geometry';
import { commandsToContours } from './load';
import { contoursToCommands } from './path-commands';
import type { PathCommand } from './path-commands';
import { arbGlyph } from './test-generators';

describe('commandsToContours', () => {
  it('builds a closed polyline and drops the redundant closing line', () => {
    const cmds: PathCommand[] = [
      { type: 'M', x: 0, y: 0 },
      { type: 'L', x: 100, y: 0 },
      { type: 'L', x: 100, y: 100 },
      { type: 'L', x: 0, y: 0 },
      { type: 'Z' },
    ];
    expect(commandsToContours(cmds)).toEqual([
      {
        start: { x: 0, y: 0 },
        segments: [
          { kind: 'line', to: { x: 100, y: 0 } },
          { kind: 'line', to: { x: 100, y: 100 } },
        ],
      },
    ]);
  });

  it('drops zero-length lines like "M 99,714 L 99,714"', () => {
    const cmds: PathCommand[] = [
      { type: 'M', x: 99, y: 714 },
      { type: 'L', x: 99, y: 714 },
      { type: 'L', x: 200, y: 714 },
      { type: 'L', x: 200, y: 714 },
      { type: 'L', x: 200, y: 0 },
      { type: 'Z' },
    ];
    const [contour] = commandsToContours(cmds);
    expect(contour.segments).toEqual([
      { kind: 'line', to: { x: 200, y: 714 } },
      { kind: 'line', to: { x: 200, y: 0 } },
    ]);
  });

  it('drops zero-length Q and C but keeps real curves', () => {
    const cmds: PathCommand[] = [
      { type: 'M', x: 10, y: 10 },
      { type: 'Q', x1: 10, y1: 10, x: 10, y: 10 },
      { type: 'C', x1: 10, y1: 10, x2: 10, y2: 10, x: 10, y: 10 },
      { type: 'C', x1: 10, y1: 10, x2: 10, y2: 10, x: 50, y: 10 },
      { type: 'L', x: 50, y: 50 },
      { type: 'Z' },
    ];
    const [contour] = commandsToContours(cmds);
    expect(contour.segments).toHaveLength(2);
    expect(contour.segments[0].kind).toBe('cubic');
  });

  it('converts a quadratic to the exact cubic', () => {
    const cmds: PathCommand[] = [
      { type: 'M', x: 0, y: 0 },
      { type: 'Q', x1: 30, y1: 60, x: 90, y: 0 },
      { type: 'L', x: 90, y: -50 },
      { type: 'Z' },
    ];
    const [contour] = commandsToContours(cmds);
    expect(contour.segments[0]).toEqual({
      kind: 'cubic',
      c1: { x: 20, y: 40 },
      c2: { x: 90 + (2 / 3) * (30 - 90), y: (2 / 3) * 60 },
      to: { x: 90, y: 0 },
    });
  });

  it('keeps a closing curve that ends at the start', () => {
    const cmds: PathCommand[] = [
      { type: 'M', x: 0, y: 0 },
      { type: 'L', x: 50, y: 0 },
      { type: 'C', x1: 50, y1: 50, x2: 0, y2: 50, x: 0, y: 0 },
      { type: 'Z' },
    ];
    expect(commandsToContours(cmds)[0].segments).toHaveLength(2);
  });

  it('drops contours with no segments left', () => {
    const cmds: PathCommand[] = [
      { type: 'M', x: 5, y: 5 },
      { type: 'L', x: 5, y: 5 },
      { type: 'Z' },
      { type: 'M', x: 7, y: 7 },
      { type: 'Z' },
      { type: 'M', x: 0, y: 0 },
      { type: 'L', x: 10, y: 0 },
      { type: 'L', x: 10, y: 10 },
      { type: 'Z' },
    ];
    expect(commandsToContours(cmds)).toHaveLength(1);
  });

  it('ends a contour at the next M when Z is missing, and ignores commands before M', () => {
    const cmds: PathCommand[] = [
      { type: 'L', x: 1, y: 1 },
      { type: 'M', x: 0, y: 0 },
      { type: 'L', x: 10, y: 0 },
      { type: 'L', x: 10, y: 10 },
      { type: 'M', x: 20, y: 20 },
      { type: 'L', x: 30, y: 20 },
      { type: 'L', x: 30, y: 30 },
    ];
    const contours = commandsToContours(cmds);
    expect(contours).toHaveLength(2);
    expect(contours[0].segments).toHaveLength(2);
  });
});

/** Insert a zero-length duplicate after every drawing command, and an explicit closing line before each Z. */
function injectDuplicates(cmds: PathCommand[], mask: boolean[]): PathCommand[] {
  const out: PathCommand[] = [];
  let cur = { x: 0, y: 0 };
  let start = { x: 0, y: 0 };
  cmds.forEach((c, i) => {
    if (c.type === 'Z') {
      out.push({ type: 'L', x: start.x, y: start.y }, c);
      return;
    }
    out.push(c);
    cur = { x: c.x, y: c.y };
    if (c.type === 'M') start = cur;
    if (mask[i % mask.length]) out.push({ type: 'L', x: cur.x, y: cur.y });
    if (mask[(i + 1) % mask.length]) {
      out.push({ type: 'C', x1: cur.x, y1: cur.y, x2: cur.x, y2: cur.y, x: cur.x, y: cur.y });
    }
  });
  return out;
}

describe('commandsToContours properties', () => {
  it('P6 loaded glyphs have no zero-length segments, and injected duplicates change nothing', () => {
    // **Validates: Requirements 2.5, 2.6**
    fc.assert(
      fc.property(arbGlyph, fc.array(fc.boolean(), { minLength: 1, maxLength: 8 }), (glyph, mask) => {
        const clean = commandsToContours(contoursToCommands(glyph.contours));
        const dirty = commandsToContours(injectDuplicates(contoursToCommands(glyph.contours), mask));
        expect(dirty).toEqual(clean);
        for (const contour of dirty) {
          let cur = contour.start;
          for (const seg of contour.segments) {
            const pts = seg.kind === 'line' ? [seg.to] : [seg.c1, seg.c2, seg.to];
            expect(pts.every((p) => p.x === cur.x && p.y === cur.y)).toBe(false);
            cur = seg.to;
          }
          const last = contour.segments[contour.segments.length - 1];
          expect(last.kind === 'line' && last.to.x === contour.start.x && last.to.y === contour.start.y).toBe(false);
        }
      }),
    );
  });

  it('P3 model to path to model is stable within 1 unit', () => {
    // **Validates: Requirements 2.3, 2.4**
    fc.assert(
      fc.property(arbGlyph, (glyph) => {
        const back = commandsToContours(contoursToCommands(glyph.contours));
        expect(back).toHaveLength(glyph.contours.length);
        back.forEach((contour, i) => {
          const a = samplePoints(glyph.contours[i]);
          const b = samplePoints(contour);
          expect(b).toHaveLength(a.length);
          a.forEach((p, k) => {
            expect(Math.abs(p.x - b[k].x)).toBeLessThanOrEqual(1);
            expect(Math.abs(p.y - b[k].y)).toBeLessThanOrEqual(1);
          });
        });
      }),
    );
  });
});
