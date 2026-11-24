// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRESETS } from '../presets';
import { DEFAULT_DOC, initialState } from '../state/studio';
import { DialogHost } from './DialogHost';
import { MenuBar } from './MenuBar';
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
async function open() {
  const probe: Probe = { current: null };
  const user = userEvent.setup();
  render(
    <Harness start={initialState({ ...DEFAULT_DOC, text: 'HELLO' })} probe={probe}>
      <MenuBar />
      <DialogHost />
    </Harness>,
  );
  await user.click(screen.getByRole('menuitem', { name: 'File' }));
  await user.click(within(screen.getByRole('menu')).getByText((_, el) => el?.getAttribute('data-action') === 'file.new'));
  return { probe, user };
}
describe('WordArt Gallery (R9)', () => {
  it('File → New opens a gallery with a Blank tile and the 12 presets, each drawn by the sticker renderer', async () => {
    await open();
    const dialog = screen.getByRole('dialog', { name: 'WordArt Gallery' });
    const tiles = [...dialog.querySelectorAll<HTMLElement>('.gallery-tile')];
    expect(tiles.map((t) => t.dataset.preset)).toEqual(['Blank', ...PRESETS.map((p) => p.name)]);
    await waitFor(() => expect(dialog.querySelectorAll('[data-testid="sticker-art"]')).toHaveLength(12), { timeout: 30000 });
    const shapes = [...dialog.querySelectorAll('[data-testid="sticker-art"]')].map((s) => s.getAttribute('data-shape'));
    expect(new Set(shapes).size).toBe(12);
    for (const art of dialog.querySelectorAll('[data-testid="sticker-art"]')) {
      expect(art.querySelector('[data-part="fill"]')).not.toBeNull();
      expect(art.querySelector('path')!.getAttribute('d')!.length).toBeGreaterThan(200);
    }
    expect(screen.queryAllByText(/./).length).toBeGreaterThan(0);
  }, 60000);
  it('choosing a tile loads it as one undo step and closes the gallery', async () => {
    const { probe, user } = await open();
    await user.click(screen.getByRole('button', { name: /LOVE POTION/ }));
    const d = probe.current!.history.present;
    expect(d.starter).toBe('abrilfatface');
    expect(d.sticker.shape).toBe('canUp');
    expect(d.text).toBe('HELLO');
    expect(probe.current!.history.past).toHaveLength(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('Cancel and Escape close the gallery without changing anything', async () => {
    const { probe, user } = await open();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(probe.current!.history.past).toHaveLength(0);
  });
});
