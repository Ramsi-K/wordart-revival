import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../../fonts/catalog';
import { PROFILES } from '../../playground/base';
import { flatten } from '../geometry';
import { loadFont } from '../load';
import type { FontModel, Point } from '../types';
import { subdivide, toEdges, warpContour } from './contour-ops';
import { geometricDir, tagModel, type Dir, type TaggedSegment } from './tags';

const models = new Map<string, FontModel>();
beforeAll(() => {
  for (const f of STARTER_FONTS) {
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', f.id, f.file));
    models.set(f.id, loadFont(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, f.id));
  }
});

const DIRS: Dir[] = ['horizontal', 'vertical', 'diagonal', 'curves'];
const collapse = (tags: (Dir | undefined)[]): (Dir | undefined)[] => tags.filter((t, i) => i === 0 || t !== tags[i - 1]);

describe('tagModel', () => {
  it.each(STARTER_FONTS.map((f) => f.id))('%s: every segment gets a tag matching its geometry', (id) => {
    const model = models.get(id) as FontModel;
    const tagged = tagModel(model);
    expect(tagged.glyphs).toHaveLength(model.glyphs.length);
    let count = 0;
    tagged.glyphs.forEach((g, gi) => {
      g.contours.forEach((c, ci) => {
        const src = model.glyphs[gi].contours[ci];
        let cur = c.start;
        c.segments.forEach((s, si) => {
          const tag = (s as TaggedSegment).tag;
          expect(DIRS).toContain(tag);
          expect(tag).toBe(geometricDir(cur, src.segments[si]));
          if (s.kind === 'cubic') expect(tag).toBe('curves');
          cur = s.to;
          count++;
        });
      });
    });
    expect(count).toBeGreaterThan(100);
  });

  it('does not change the input model or the coordinates', () => {
    const model = models.get('poppins') as FontModel;
    const tagged = tagModel(model);
    expect(JSON.stringify(model)).not.toContain('"tag"');
    tagged.glyphs.forEach((g, gi) =>
      g.contours.forEach((c, ci) => {
        expect(c.start).toEqual(model.glyphs[gi].contours[ci].start);
        c.segments.forEach(({ ...s }, si) => {
          const { tag: _tag, ...rest } = s as TaggedSegment;
          expect(rest).toEqual(model.glyphs[gi].contours[ci].segments[si]);
        });
      }),
    );
  });
});

describe('P6: cut pieces keep their parent tag, every envelope', () => {
  const envelopes = Object.keys(PROFILES) as (keyof typeof PROFILES)[];
  const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
  for (const env of envelopes) {
    it.each(STARTER_FONTS.map((f) => f.id))(`${env} on %s`, (id) => {
      const tagged = tagModel(models.get(id) as FontModel);
      const h = tagged.glyphs.find((g) => g.char === 'H');
      const cap = Math.max(...(h?.contours ?? []).flatMap((c) => flatten(c, 8)).map((p) => p.y));
      const p = PROFILES[env];
      for (const g of tagged.glyphs) {
        const pts = g.contours.flatMap((c) => flatten(c, 8));
        if (pts.length === 0) continue;
        const xmin = Math.min(...pts.map((q) => q.x));
        const xmax = Math.max(...pts.map((q) => q.x));
        const cx = (xmin + xmax) / 2;
        const half = Math.max(1, (xmax - xmin) / 2);
        const warp = (q: Point): Point => {
          const v = clamp(q.y / cap, 0, 1);
          const u = clamp((q.x - cx) / half, -1, 1);
          const w = Math.max(0.06, 1 - (1 - p.width(v)));
          const t = 1 - (1 - p.top(u));
          return { x: cx + (q.x - cx) * w, y: q.y * (1 + (t - 1) * v) };
        };
        for (const c of g.contours) {
          const expected = collapse(toEdges(c).map((e) => e.tag));
          const out = warpContour(subdivide(c, cap / 16), warp);
          const got = collapse(out.segments.map((s) => (s as TaggedSegment).tag));
          expect(got.every((t) => t !== undefined)).toBe(true);
          // The implied closing line may be dropped by warpContour, so the output is the
          // source sequence or the source sequence without its last run.
          expect(expected.slice(0, got.length)).toEqual(got);
          expect(got.length).toBeGreaterThanOrEqual(expected.length - 1);
        }
      }
    });
  }
});
