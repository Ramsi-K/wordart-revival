import { describe, expect, it } from 'vitest';
import { applyFinish } from './finish';
import { DEFAULT_STYLE } from './style';
import type { FontModel } from '../types';

describe('applyFinish', () => {
  it('P1: returns its input object while every effect is off', () => {
    const model = { glyphs: [] } as unknown as FontModel;
    expect(applyFinish(model, DEFAULT_STYLE.effects, { cap: 700, zones: { cap: 700, xHeight: 700, ascender: 700, descender: 0 }, scale: 1 })).toBe(model);
  });
});
