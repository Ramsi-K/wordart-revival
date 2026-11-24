import { describe, expect, it } from 'vitest';
import { DEFAULT_STYLE } from '../../engine/style/style';
import { DEFAULT_STICKER, STICKER_SHAPES } from '../font/stickerStyle';
import { DEFAULT_DOC } from '../state/studio';
import { ALL_GROUPS, EFFECT_GROUPS, findGroup, getAt, isGroupActive, readField, resetGroupDoc, setArmedColour, writeField } from './effectGroups';
import { SHAPE_CHOICES, STICKER_GROUPS } from './stickerGroups';
function leaves(node: unknown, path: string[] = []): string[] {
  if (typeof node !== 'object' || node === null) return [path.join('.')];
  return Object.entries(node).flatMap(([k, v]) => leaves(v, [...path, k]));
}
describe('sticker groups (R9a.6)', () => {
  it('has Shape, Fill, Outline, Depth and Shadow, found by id next to the effect groups', () => {
    expect(STICKER_GROUPS.map((g) => g.label)).toEqual(['Sticker shape', 'Sticker fill', 'Sticker outline', 'Sticker 3D depth', 'Sticker shadow']);
    expect(ALL_GROUPS).toHaveLength(EFFECT_GROUPS.length + STICKER_GROUPS.length);
    for (const g of STICKER_GROUPS) expect(findGroup(g.id)).toBe(g);
  });
  it('every sticker style value has exactly one control', () => {
    const paths = STICKER_GROUPS.flatMap((g) => g.fields.filter((f) => f.root === 'sticker').map((f) => f.path)).sort();
    expect(paths).toEqual(leaves(DEFAULT_STICKER).sort());
  });
  it('offers all 13 shapes with a unique name', () => {
    expect(SHAPE_CHOICES.map((c) => c.id)).toEqual([...STICKER_SHAPES]);
    expect(new Set(SHAPE_CHOICES.map((c) => c.label)).size).toBe(13);
  });
  it('each demo style changes only its own group and the font style stays alone', () => {
    for (const g of STICKER_GROUPS) {
      const demo = g.stickerDemo!(DEFAULT_STICKER);
      expect(STICKER_GROUPS.filter((o) => isGroupActive(o, DEFAULT_STYLE, demo)).map((o) => o.id), g.id).toEqual([g.id]);
    }
    for (const g of EFFECT_GROUPS) expect(isGroupActive(g, DEFAULT_STYLE, DEFAULT_STICKER)).toBe(false);
  });
  it('writeField changes the sticker or the colours and reset puts the group back', () => {
    const outline = findGroup('sticker-outline')!;
    const on = outline.fields[0];
    const doc = { ...DEFAULT_DOC, ...writeField(DEFAULT_DOC, on, true) };
    expect(readField(doc, on)).toBe(true);
    expect(doc.style).toBe(DEFAULT_DOC.style);
    const text = findGroup('sticker-fill')!.fields.find((f) => f.root === 'colors')!;
    expect(writeField(DEFAULT_DOC, text, '#123456').colors?.text).toBe('#123456');
    expect({ ...doc, ...resetGroupDoc(outline, doc) }.sticker).toEqual(DEFAULT_STICKER);
    expect(getAt(DEFAULT_STICKER, 'outline.on')).toBe(false);
  });
  it('a waiting colour swatch is set by id', () => {
    expect(setArmedColour(DEFAULT_DOC, 'sticker.fill.from', '#00ff00').sticker?.fill.from).toBe('#00ff00');
    expect(setArmedColour(DEFAULT_DOC, 'colors.text', '#00ff00').colors?.text).toBe('#00ff00');
    expect(setArmedColour(DEFAULT_DOC, 'style.x', '#00ff00')).toEqual({});
  });
});
