import { describe, expect, it } from 'vitest';
import { readStyle } from '../engine/style/style';
import { STARTER_FONTS } from '../fonts/catalog';
import golden from '../../.kiro/specs/style-engine/golden/cathedral/style.json';
import { readSticker } from './font/stickerStyle';
import { PRESETS, blankDoc, presetDoc } from './presets';
import { DEFAULT_DOC } from './state/studio';
import { docToJson, parseDocJson } from './state/persist';
describe('presets (R9.2, R9.5)', () => {
  it('has the 4 golden examples and Ramsi\'s 8 presets, in the order of R9', () => {
    expect(PRESETS.map((p) => p.name)).toEqual([
      'Future Racer Arcade', 'Cathedral', 'The Hollow', 'Cosmic Candy', 'MARSH MELT', 'MIDNIGHT MARQUEE', 'PHANTOM WIRE',
      'INKSTORM', 'LICORICE TWIST', 'ARCADE AFTERLIFE', 'MIRROR REALM', 'LOVE POTION',
    ]);
  });
  it('every preset passes readStyle with no warnings and its sticker style reads back unchanged', () => {
    for (const p of PRESETS) {
      const r = readStyle(p.style);
      expect(r.ok, p.name).toBe(true);
      expect(r.ok && r.warnings, p.name).toEqual([]);
      expect(STARTER_FONTS.some((f) => f.id === p.starter), p.name).toBe(true);
      const warnings: string[] = [];
      expect(readSticker(JSON.parse(JSON.stringify(p.sticker)), warnings), p.name).toEqual(p.sticker);
      expect(warnings, p.name).toEqual([]);
    }
  });
  it('each preset has its own sticker shape, and the looks differ from each other', () => {
    expect(new Set(PRESETS.map((p) => p.sticker.shape)).size).toBe(12);
    const looks = PRESETS.map((p) => JSON.stringify([p.sticker, p.textColor, p.background]));
    expect(new Set(looks).size).toBe(12);
    const kinds = new Set(PRESETS.map((p) => p.sticker.fill.kind));
    expect(kinds).toEqual(new Set(['solid', 'gradient']));
    for (const key of ['depth', 'shadow'] as const) {
      expect(PRESETS.some((p) => p.sticker[key].on), key).toBe(true);
      expect(PRESETS.some((p) => !p.sticker[key].on), key).toBe(true);
    }
  });
  it('the golden presets use the golden style files themselves', () => {
    expect(PRESETS[1].style).toBe(golden.style);
  });
  it('choosing a preset sets font, styles and background and survives a file round trip; Blank is plain', () => {
    const cur = { ...DEFAULT_DOC, text: 'HELLO', box: { x: 10, y: 20, w: 400, h: 200 } };
    for (const p of PRESETS) {
      const d = presetDoc(p, cur);
      expect(d.starter).toBe(p.starter);
      expect(d.sticker).toEqual(p.sticker);
      expect(d.colors.background).toBe(p.background);
      expect(d.text).toBe('HELLO');
      const r = parseDocJson(docToJson(d));
      expect(r.ok && r.doc, p.name).toEqual(d);
      expect(r.ok && r.warnings, p.name).toEqual([]);
    }
    expect(blankDoc({ ...cur, starter: 'poppins' })).toEqual({ ...DEFAULT_DOC, starter: 'poppins' });
  });
});
