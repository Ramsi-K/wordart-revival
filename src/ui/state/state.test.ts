import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_STYLE, ENVELOPE_IDS, FLIP_IDS, GROUP_IDS, HOLE_IDS, STYLE_RANGES } from '../../engine/style/style';
import type { GroupId, Style } from '../../engine/style/style';
import { STARTER_FONTS } from '../../fonts/catalog';
import { DEFAULT_STICKER, FILL_DIRECTIONS, FILL_KINDS, STICKER_RANGES, STICKER_SHAPES } from '../font/stickerStyle';
import type { StickerStyle } from '../font/stickerStyle';
import * as H from './history';
import {
  AUTOSAVE_KEY, chooseStartDoc, decodeShare, docToJson, encodeShare, loadAutosave, parseDocJson,
  saveAutosave, shareUrl, sharePayload,
} from './persist';
import { DEFAULT_DOC, initialState, reducer } from './studio';
import type { Action, Doc, StudioState } from './studio';

// ---- Generators: values inside their documented ranges ----
const range = (r: { min: number; max: number }) => fc.integer({ min: r.min, max: r.max });
const R = STYLE_RANGES;
const styleArb: fc.Arbitrary<Style> = fc.record({
  version: fc.constant(1 as const),
  base: fc.record({
    envelope: fc.constantFrom(...ENVELOPE_IDS), strength: range(R.base.strength),
    hole: fc.constantFrom(...HOLE_IDS), holeSize: range(R.base.holeSize),
  }),
  thickness: fc.record(
    Object.fromEntries(GROUP_IDS.map((g) => [g, range(R.thickness[g])])) as Record<GroupId, fc.Arbitrary<number>>,
  ),
  shape: fc.record({
    width: range(R.shape.width), height: range(R.shape.height), slant: range(R.shape.slant),
    wave: range(R.shape.wave), waveLength: fc.integer({ min: 1, max: 8 }).map((n) => n / 2),
    curve: range(R.shape.curve), bounce: range(R.shape.bounce), gap: range(R.shape.gap),
  }),
  thinLimit: fc.option(range(R.thinLimit), { nil: null }),
  effects: fc.record({
    melt: fc.record({ amount: range(R.effects.melt.amount), seed: range(R.effects.melt.seed), width: range(R.effects.melt.width) }),
    twist: fc.record({ angle: range(R.effects.twist.angle) }),
    rough: fc.record({ amount: range(R.effects.rough.amount), seed: range(R.effects.rough.seed) }),
    pixel: fc.record({ grid: fc.oneof(fc.constant(0), range(R.effects.pixel.grid)) }),
    flip: fc.constantFrom(...FLIP_IDS),
    corners: fc.record({ radius: range(R.effects.corners.radius) }),
    outline: fc.record({ on: fc.boolean(), wall: range(R.effects.outline.wall) }),
    inline: fc.record({ on: fc.boolean(), width: range(R.effects.inline.width), inset: range(R.effects.inline.inset) }),
  }),
}).map((s) => (s.effects.outline.on && s.effects.inline.on ? { ...s, effects: { ...s.effects, inline: { ...s.effects.inline, on: false } } } : s)); // the engine allows only one of Outline and Inline
const hexArb = fc.integer({ min: 0, max: 0xffffff }).map((n) => '#' + n.toString(16).padStart(6, '0'));
const stickerArb: fc.Arbitrary<StickerStyle> = fc.record({
  shape: fc.constantFrom(...STICKER_SHAPES),
  fill: fc.record({ kind: fc.constantFrom(...FILL_KINDS), from: hexArb, to: hexArb, direction: fc.constantFrom(...FILL_DIRECTIONS) }),
  outline: fc.record({ on: fc.boolean(), color: hexArb, width: range(STICKER_RANGES.outline.width) }),
  depth: fc.record({ on: fc.boolean(), angle: range(STICKER_RANGES.depth.angle), length: range(STICKER_RANGES.depth.length), color: hexArb, shade: fc.boolean() }),
  shadow: fc.record({ on: fc.boolean(), dx: range(STICKER_RANGES.shadow.dx), dy: range(STICKER_RANGES.shadow.dy), blur: range(STICKER_RANGES.shadow.blur), color: hexArb }),
});
const docArb: fc.Arbitrary<Doc> = fc.record({
  starter: fc.constantFrom(...STARTER_FONTS.map((f) => f.id)),
  style: styleArb,
  sticker: stickerArb,
  text: fc.string({ unit: 'grapheme', maxLength: 40 }),
  colors: fc.record({ primary: hexArb, secondary: hexArb, text: hexArb, background: fc.option(hexArb, { nil: null }) }),
  box: fc.record({
    x: fc.integer({ min: 0, max: 1000 }), y: fc.integer({ min: 0, max: 600 }),
    w: fc.integer({ min: 1, max: 1200 }), h: fc.integer({ min: 1, max: 700 }),
  }),
});

const docWith = (text: string): Doc => ({ ...DEFAULT_DOC, text });

describe('history', () => {
  it('commit pushes the present and clears redo', () => {
    let h = H.createHistory(1);
    h = H.commit(h, 2);
    h = H.undo(h);
    expect(h.future).toEqual([2]);
    h = H.commit(h, 3);
    expect(h).toMatchObject({ past: [1], present: 3, future: [] });
  });

  it('committing the same value adds no step', () => {
    const h = H.createHistory(1);
    expect(H.commit(h, 1)).toBe(h);
  });

  it('preview changes the present without a step', () => {
    const h = H.preview(H.createHistory(1), 2);
    expect(h).toMatchObject({ past: [], present: 2 });
  });

  it('a begin/preview.../end drag is one undo step (R10.2)', () => {
    let h = H.createHistory(0);
    h = H.begin(h);
    for (let i = 1; i <= 50; i++) h = H.preview(h, i);
    h = H.end(h);
    expect(h.past).toEqual([0]);
    expect(H.undo(h).present).toBe(0);
  });

  it('a drag that ends where it began adds no step', () => {
    let h = H.begin(H.createHistory(5));
    h = H.preview(h, 9);
    h = H.preview(h, 5);
    expect(H.end(h).past).toEqual([]);
  });

  it('undo during an open drag undoes the whole drag', () => {
    let h = H.begin(H.createHistory(0));
    h = H.preview(h, 7);
    h = H.undo(h);
    expect(h).toMatchObject({ past: [], present: 0, future: [7], tx: null });
  });

  it('undo and redo at the ends do nothing', () => {
    const h = H.createHistory(1);
    expect(H.undo(h)).toEqual(h);
    expect(H.redo(h)).toEqual(h);
    expect(H.canUndo(h)).toBe(false);
    expect(H.canRedo(h)).toBe(false);
  });

  it('keeps the last 100 steps (R10.1)', () => {
    let h = H.createHistory(0);
    for (let i = 1; i <= 150; i++) h = H.commit(h, i);
    expect(h.past).toHaveLength(100);
    expect(h.past[0]).toBe(50);
    for (let i = 0; i < 100; i++) h = H.undo(h);
    expect(h.present).toBe(50);
  });
});

describe('reducer', () => {
  const docChange = (change: Partial<Doc>, mode?: 'commit' | 'preview'): Action => ({ type: 'doc', change, mode });

  it('starts with the default doc and no undo steps', () => {
    const s = initialState();
    expect(s.history.present).toEqual(DEFAULT_DOC);
    expect(s.history.past).toEqual([]);
    expect(DEFAULT_DOC.style).toEqual(DEFAULT_STYLE);
  });

  it('makes starter, style, text, colours and box undoable and redoable (R10.1)', () => {
    const changes: Partial<Doc>[] = [
      { starter: 'poppins' },
      { style: { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, slant: 10 } } },
      { text: 'HELLO' },
      { colors: { primary: '#ff0000', secondary: '#000000', text: '#00ff00', background: '#0000ff' } },
      { box: { x: 1, y: 2, w: 3, h: 4 } },
    ];
    for (const change of changes) {
      let s = reducer(initialState(), docChange(change));
      expect(s.history.present).toMatchObject(change);
      s = reducer(s, { type: 'undo' });
      expect(s.history.present).toEqual(DEFAULT_DOC);
      s = reducer(s, { type: 'redo' });
      expect(s.history.present).toMatchObject(change);
    }
  });

  it('a slider drag (begin, previews, end) is one undo step', () => {
    let s = initialState();
    s = reducer(s, { type: 'begin' });
    for (let i = 1; i <= 20; i++) {
      s = reducer(s, docChange({ style: { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, slant: i } } }, 'preview'));
    }
    s = reducer(s, { type: 'end' });
    expect(s.history.past).toHaveLength(1);
    expect(reducer(s, { type: 'undo' }).history.present).toEqual(DEFAULT_DOC);
  });

  it('replaceDoc is one undo step', () => {
    const s = reducer(initialState(), { type: 'replaceDoc', doc: docWith('X') });
    expect(s.history.past).toHaveLength(1);
  });

  it('view changes are not undoable', () => {
    let s = reducer(initialState(), { type: 'view', change: { tool: 'hand', zoom: 2 } });
    expect(s.view).toMatchObject({ tool: 'hand', zoom: 2 });
    expect(s.history.past).toEqual([]);
    s = reducer(reducer(s, docChange({ text: 'A' })), { type: 'undo' });
    expect(s.view.tool).toBe('hand');
  });

  it('an unchanged doc returns the same state', () => {
    const s = initialState();
    expect(reducer(s, docChange({ text: DEFAULT_DOC.text }))).toBe(s);
  });

  const actionArb: fc.Arbitrary<Action> = fc.oneof(
    fc.string({ maxLength: 6 }).map((t): Action => ({ type: 'doc', change: { text: t } })),
    fc.string({ maxLength: 6 }).map((t): Action => ({ type: 'doc', change: { text: t }, mode: 'preview' })),
    fc.string({ maxLength: 6 }).map((t): Action => ({ type: 'replaceDoc', doc: docWith(t) })),
    fc.constant<Action>({ type: 'begin' }),
    fc.constant<Action>({ type: 'end' }),
    fc.constant<Action>({ type: 'undo' }),
    fc.constant<Action>({ type: 'redo' }),
    fc.constant<Action>({ type: 'view', change: { zoom: 2 } }),
  );

  it('property R10.1: any action sequence keeps past.length <= 100', () => {
    fc.assert(
      fc.property(fc.array(actionArb, { maxLength: 400 }), (actions) => {
        let s: StudioState = initialState();
        for (const a of actions) {
          s = reducer(s, a);
          if (s.history.past.length > H.HISTORY_LIMIT) return false;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });

  it('long run of 300 distinct commits stays capped at 100', () => {
    let s = initialState();
    for (let i = 0; i < 300; i++) s = reducer(s, docChange({ text: String(i) }));
    expect(s.history.past).toHaveLength(100);
  });
});

describe('persistence', () => {
  const memory = (): Storage & { data: Map<string, string> } => {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    } as unknown as Storage & { data: Map<string, string> };
  };

  it('property R11.3: any Doc survives the share-link round trip', () => {
    fc.assert(
      fc.property(docArb, (doc) => {
        const r = decodeShare(encodeShare(doc));
        expect(r.ok && r.doc).toEqual(doc);
        expect(r.ok && r.warnings).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });

  it('property R11.1/R11.2: any Doc survives the style-file round trip', () => {
    fc.assert(
      fc.property(docArb, (doc) => {
        const r = parseDocJson(docToJson(doc));
        expect(r.ok && r.doc).toEqual(doc);
        expect(r.ok && r.warnings).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });

  it('counterexample: Outline and Inline both on is read back with Inline off, with a warning', () => {
    const style: Style = { ...DEFAULT_STYLE, effects: { ...DEFAULT_STYLE.effects, outline: { on: true, wall: 10 }, inline: { on: true, width: 5, inset: 10 } } };
    const r = decodeShare(encodeShare({ ...DEFAULT_DOC, style }));
    expect(r.ok && r.doc.style.effects.inline.on).toBe(false);
    expect(r.ok && r.warnings.length).toBe(1);
  });

  it('share links are url safe and carry text with non-ASCII letters', () => {
    const doc: Doc = { ...DEFAULT_DOC, text: 'ÄÖÜ ñ 🎃 \n end' };
    const payload = encodeShare(doc);
    expect(payload).toMatch(/^[A-Za-z0-9_-]+$/);
    const r = decodeShare(payload);
    expect(r.ok && r.doc.text).toBe(doc.text);
  });

  it('shareUrl puts the doc behind #s= and replaces an old hash', () => {
    const url = shareUrl(DEFAULT_DOC, 'https://x.test/app/?a=1#s=old');
    expect(url.startsWith('https://x.test/app/?a=1#s=')).toBe(true);
    expect(url.includes('old')).toBe(false);
    expect(sharePayload(url.slice(url.indexOf('#')))).toBe(encodeShare(DEFAULT_DOC));
  });

  it('broken input gives a message and not a crash', () => {
    for (const bad of ['', 'not json', '[]', 'null', '{}', '{"style":5}']) {
      const r = parseDocJson(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(0);
    }
    for (const bad of ['!!!', '%%%', 'AAAA', '_']) {
      expect(decodeShare(bad).ok).toBe(false);
    }
  });

  it('an unknown starter falls back to Bungee with a warning', () => {
    const file = JSON.parse(docToJson({ ...DEFAULT_DOC, starter: 'poppins' }));
    file.starter = 'nope';
    const r = parseDocJson(JSON.stringify(file));
    expect(r.ok && r.doc.starter).toBe('bungee');
    expect(r.ok && r.warnings.some((w) => w.includes('nope'))).toBe(true);
  });

  it('files saved before the Fill tool keep their palette and get the default text and background colours', () => {
    const file = JSON.parse(docToJson(DEFAULT_DOC));
    file.colors = { primary: '#ff0000', secondary: '#00ff00' };
    const r = parseDocJson(JSON.stringify(file));
    expect(r.ok && r.doc.colors).toEqual({ primary: '#ff0000', secondary: '#00ff00', text: '#ffffff', background: null });
    expect(r.ok && r.warnings).toEqual([]);
  });
  it('a bad text or background colour resets the colours with a warning', () => {
    const file = JSON.parse(docToJson(DEFAULT_DOC));
    file.colors = { primary: '#ff0000', secondary: '#00ff00', text: '#000000', background: 'blue' };
    const r = parseDocJson(JSON.stringify(file));
    expect(r.ok && r.doc.colors).toEqual(DEFAULT_DOC.colors);
    expect(r.ok && r.warnings.some((w) => w.includes('colours'))).toBe(true);
  });
  it('out-of-range style values are clamped with a warning, bad colours reset', () => {
    const file = JSON.parse(docToJson(DEFAULT_DOC));
    file.style.shape.slant = 999;
    file.colors = { primary: 'red', secondary: '#fff' };
    delete file.box;
    const r = parseDocJson(JSON.stringify(file));
    expect(r.ok && r.doc.style.shape.slant).toBe(STYLE_RANGES.shape.slant.max);
    expect(r.ok && r.doc.colors).toEqual(DEFAULT_DOC.colors);
    expect(r.ok && r.doc.box).toEqual(DEFAULT_DOC.box);
    expect(r.ok && r.warnings.length).toBeGreaterThan(0);
  });

  it('autosave saves and restores the doc; broken or missing data gives null', () => {
    const st = memory();
    expect(loadAutosave(st)).toBeNull();
    const doc = docWith('SAVED');
    saveAutosave(doc, st);
    expect(loadAutosave(st)).toEqual(doc);
    st.setItem(AUTOSAVE_KEY, '{broken');
    expect(loadAutosave(st)).toBeNull();
  });

  it('autosave survives a storage that throws', () => {
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(() => saveAutosave(DEFAULT_DOC, bad)).not.toThrow();
    expect(loadAutosave(bad)).toBeNull();
  });

  it('#s= beats autosave (R11.3), autosave beats the default (R11.4)', () => {
    const st = memory();
    saveAutosave(docWith('AUTOSAVED'), st);
    const shared = docWith('SHARED');
    expect(chooseStartDoc('#s=' + encodeShare(shared), st)).toMatchObject({ source: 'share', doc: shared });
    expect(chooseStartDoc('', st)).toMatchObject({ source: 'autosave', doc: docWith('AUTOSAVED') });
    expect(chooseStartDoc('', memory())).toMatchObject({ source: 'default', doc: DEFAULT_DOC });
    expect(chooseStartDoc('', null).source).toBe('default');
  });

  it('a damaged #s= link reports a warning and falls back to autosave', () => {
    const st = memory();
    saveAutosave(docWith('AUTOSAVED'), st);
    const r = chooseStartDoc('#s=%%%', st);
    expect(r.source).toBe('autosave');
    expect(r.warnings.length).toBe(1);
  });
});
describe('sticker style in files and links (R9a.8, R9a.10)', () => {
  it('the default Doc has the default sticker style, and old files without one load it quietly', () => {
    expect(DEFAULT_DOC.sticker).toEqual(DEFAULT_STICKER);
    const file = JSON.parse(docToJson(DEFAULT_DOC));
    delete file.sticker;
    const r = parseDocJson(JSON.stringify(file));
    expect(r.ok && r.doc.sticker).toEqual(DEFAULT_STICKER);
    expect(r.ok && r.warnings).toEqual([]);
  });
  it('bad sticker parts fall back to the default with a warning, out-of-range numbers are clamped', () => {
    const file = JSON.parse(docToJson(DEFAULT_DOC));
    file.sticker = { shape: 'zigzag', fill: { kind: 'gradient', from: 'red' }, depth: { on: true, length: 999 } };
    const r = parseDocJson(JSON.stringify(file));
    expect(r.ok && r.doc.sticker.shape).toBe('straight');
    expect(r.ok && r.doc.sticker.fill.kind).toBe('gradient');
    expect(r.ok && r.doc.sticker.fill.from).toBe(DEFAULT_STICKER.fill.from);
    expect(r.ok && r.doc.sticker.depth.length).toBe(STICKER_RANGES.depth.length.max);
    expect(r.ok && r.warnings.length).toBe(3);
  });
  it('a sticker style that is not an object is replaced by the default with a warning', () => {
    const file = JSON.parse(docToJson(DEFAULT_DOC));
    file.sticker = 7;
    const r = parseDocJson(JSON.stringify(file));
    expect(r.ok && r.doc.sticker).toEqual(DEFAULT_STICKER);
    expect(r.ok && r.warnings.length).toBe(1);
  });
  it('changing only the sticker style is one undo step and leaves the font style alone', () => {
    let s = initialState();
    s = reducer(s, { type: 'doc', change: { sticker: { ...DEFAULT_STICKER, shape: 'wave' } } });
    expect(s.history.present.style).toBe(DEFAULT_DOC.style);
    s = reducer(s, { type: 'undo' });
    expect(s.history.present.sticker).toEqual(DEFAULT_STICKER);
  });
});
