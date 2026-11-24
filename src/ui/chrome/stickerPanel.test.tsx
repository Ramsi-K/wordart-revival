// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_STICKER } from '../font/stickerStyle';
import { Palette } from '../panels/Palette';
import { DEFAULT_DOC, initialState } from '../state/studio';
import { EffectsToolbar } from './EffectsToolbar';
import { Harness } from './testHarness';
import type { Probe } from './testHarness';
beforeEach(() => {
  vi.stubGlobal('fetch', async (url: string) => {
    const m = /fonts\/([^/]+)\/([^/]+)$/.exec(String(url));
    if (!m) return new Response(null, { status: 404 });
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', m[1], m[2]));
    return new Response(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function setup() {
  const probe: Probe = { current: null };
  const user = userEvent.setup();
  render(
    <Harness start={initialState(DEFAULT_DOC)} probe={probe}>
      <EffectsToolbar />
      <Palette />
    </Harness>,
  );
  return { probe, user, doc: () => probe.current!.history.present };
}
describe('Sticker pop-outs (R9a.6)', () => {
  it('Shape: choosing an arch is one undo step and leaves the font style alone', async () => {
    const { probe, user, doc } = setup();
    await user.click(screen.getByRole('button', { name: 'Sticker shape' }));
    const pop = screen.getByRole('group', { name: 'Sticker shape controls' });
    await user.click(within(pop).getByRole('button', { name: 'Arch Up' }));
    expect(doc().sticker.shape).toBe('archUp');
    expect(doc().style).toBe(DEFAULT_DOC.style);
    expect(probe.current!.history.past).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Sticker shape' }).querySelector('.effect-dot')).not.toBeNull();
  });
  it('Outline: the toggle turns it on and Reset puts the group back', async () => {
    const { user, doc } = setup();
    await user.click(screen.getByRole('button', { name: 'Sticker outline' }));
    const pop = screen.getByRole('group', { name: 'Sticker outline controls' });
    await user.click(within(pop).getByRole('checkbox', { name: 'Outline' }));
    expect(doc().sticker.outline.on).toBe(true);
    await user.click(within(pop).getByRole('button', { name: 'Reset' }));
    expect(doc().sticker).toEqual(DEFAULT_STICKER);
  });
  it('Fill: click a colour swatch, then a palette colour, and the gradient colour changes', async () => {
    const { probe, user, doc } = setup();
    await user.click(screen.getByRole('button', { name: 'Sticker fill' }));
    const pop = screen.getByRole('group', { name: 'Sticker fill controls' });
    await user.click(within(pop).getByRole('button', { name: 'Gradient colour 1' }));
    expect(probe.current!.view.armedColour).toBe('sticker.fill.from');
    await user.click(screen.getByRole('button', { name: 'Red' }));
    expect(doc().sticker.fill.from).toBe('#ff0000');
    expect(probe.current!.view.armedColour).toBeNull();
    expect(probe.current!.view.tool).toBe('select'); // the palette click was used for the swatch, not the Fill tool
  });
});
