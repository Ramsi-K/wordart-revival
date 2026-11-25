// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EFFECT_GROUPS } from '../controls/effectGroups';
import { STICKER_GROUPS } from '../controls/stickerGroups';
import { DEFAULT_STICKER } from '../font/stickerStyle';
import { canUndo } from '../state/history';
import { StudioApp } from '../StudioApp';
import { DEFAULT_DOC, initialState, reducer } from '../state/studio';
import type { Action } from '../state/studio';
import { MenuBar } from './MenuBar';
import { EffectsToolbar, StickerToolbar } from './EffectsToolbar';
import { PinnedWindows } from './Popout';
import { Harness } from './testHarness';
import type { Probe } from './testHarness';
// Only the network is mocked: the font bytes come from public/fonts.
beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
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
const setup = () => {
  const probe: Probe = { current: null };
  const user = userEvent.setup();
  render(
    <Harness probe={probe}>
      <MenuBar />
      <EffectsToolbar />
      <StickerToolbar />
      <PinnedWindows groups={EFFECT_GROUPS} />
    </Harness>,
  );
  return { probe, user };
};
const icon = (name: string) => screen.getByRole('button', { name });
const slantRange = () => within(screen.getByRole('group', { name: 'Slant controls' })).getByRole('slider');
describe('Effects toolbar (R3.2 to R3.4)', () => {
  it('Font row: starter font, one icon per font effect, Surprise font; WordArt row: sticker icons, Surprise WordArt (Ramsi, Day 4)', () => {
    setup();
    const bar = screen.getByRole('toolbar', { name: 'Font toolbar' });
    expect(within(bar).getByRole('combobox', { name: 'Starter font' })).toBeTruthy();
    for (const g of EFFECT_GROUPS) expect(within(bar).getByRole('button', { name: g.label }).getAttribute('title')).toContain(g.label);
    expect(within(bar).getByRole('button', { name: 'Surprise font' })).toBeTruthy();
    expect(within(bar).getAllByRole('button')).toHaveLength(EFFECT_GROUPS.length + 1);
    const wa = screen.getByRole('toolbar', { name: 'WordArt toolbar' });
    for (const g of STICKER_GROUPS) expect(within(wa).getByRole('button', { name: g.label })).toBeTruthy();
    expect(within(wa).getAllByRole('button')).toHaveLength(STICKER_GROUPS.length + 2);
  });
  it('Surprise WordArt changes only the sticker style and text colour, as one undo step', async () => {
    const { probe, user } = setup();
    const before = probe.current!.history.present;
    await user.click(icon('Surprise WordArt'));
    const after = probe.current!.history.present;
    expect(probe.current!.history.past).toHaveLength(1);
    expect(after.style).toEqual(before.style);
    expect(after.starter).toBe(before.starter);
    expect(after.sticker).not.toEqual(before.sticker);
  });
  it('Reset WordArt removes all WordArt styling as one undo step and keeps the font (Ramsi, Day 4)', async () => {
    const { probe, user } = setup();
    expect((icon('Reset WordArt') as HTMLButtonElement).disabled).toBe(true);
    await user.click(icon('Surprise WordArt'));
    const styled = probe.current!.history.present;
    await user.click(icon('Reset WordArt'));
    const after = probe.current!.history.present;
    expect(after.sticker).toEqual(DEFAULT_STICKER);
    expect(after.style).toEqual(styled.style);
    expect(after.starter).toBe(styled.starter);
    expect(probe.current!.history.past).toHaveLength(2);
  });
  it('choosing a starter font in the Font row is one undo step', async () => {
    const { probe, user } = setup();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Starter font' }), 'creepster');
    expect(probe.current!.history.present.starter).toBe('creepster');
    expect(probe.current!.history.past).toHaveLength(1);
  });
  it('shows a live "A" path once the starter font has loaded', async () => {
    render(<StudioApp />);
    const bar = screen.getByRole('toolbar', { name: 'Font toolbar' });
    await vi.waitFor(() => expect(bar.querySelectorAll('.effect-slot:not([data-sticker]) svg path').length).toBe(EFFECT_GROUPS.length), { timeout: 20000 });
  });
  it('Surprise font changes the style as one undo step', async () => {
    const { probe, user } = setup();
    await user.click(icon('Surprise font'));
    expect(canUndo(probe.current!.history)).toBe(true);
    expect(probe.current!.history.past).toHaveLength(1);
  });
  it('the effect pops open under its icon, shows pressed, and the dot appears when it is not at default', async () => {
    const { probe, user } = setup();
    expect(icon('Slant').getAttribute('aria-pressed')).toBe('false');
    await user.click(icon('Slant'));
    expect(probe.current!.view.openPopout).toBe('slant');
    expect(icon('Slant').getAttribute('aria-pressed')).toBe('true');
    expect(icon('Slant').closest('.effect-slot')!.contains(screen.getByRole('group', { name: 'Slant controls' }))).toBe(true);
    expect(within(icon('Slant')).queryByRole('img', { name: 'in use' })).toBeNull();
    fireEvent.change(slantRange(), { target: { value: '12' } });
    expect(within(icon('Slant')).getByRole('img', { name: 'in use' })).toBeTruthy();
  });
});
describe('pop-out open, pin, Escape (R4.2, R4.3)', () => {
  it('clicking the icon again, another icon, outside, or pressing Escape closes an unpinned pop-out', async () => {
    const { probe, user } = setup();
    await user.click(icon('Wave'));
    await user.click(icon('Wave'));
    expect(probe.current!.view.openPopout).toBeNull();
    await user.click(icon('Wave'));
    await user.click(icon('Curve'));
    expect(probe.current!.view.openPopout).toBe('curve');
    expect(screen.getAllByRole('group', { name: /controls$/ })).toHaveLength(1);
    await user.click(document.body);
    expect(probe.current!.view.openPopout).toBeNull();
  });
  it('Pin turns the pop-out into a floating window that survives Escape and outside clicks; several can be pinned', async () => {
    const { probe, user } = setup();
    await user.click(icon('Slant'));
    await user.click(screen.getByRole('button', { name: 'Pin' }));
    expect(probe.current!.view.openPopout).toBeNull();
    expect(probe.current!.view.pinned.map((p) => p.id)).toEqual(['slant']);
    expect(screen.getByRole('dialog', { name: 'Slant' })).toBeTruthy();
    await user.click(icon('Curve'));
    await user.click(screen.getByRole('button', { name: 'Pin' }));
    await user.click(document.body);
    expect(probe.current!.view.pinned.map((p) => p.id)).toEqual(['slant', 'curve']);
    expect(icon('Slant').getAttribute('aria-pressed')).toBe('true');
    // The pinned window's close button closes it.
    await user.click(within(screen.getByRole('dialog', { name: 'Slant' })).getByRole('button', { name: 'Close' }));
    expect(probe.current!.view.pinned.map((p) => p.id)).toEqual(['curve']);
  });
  it('a pinned window can be dragged by its title bar', () => {
    const { probe } = setup();
    act(() => void 0);
    fireEvent.click(icon('Slant'));
    fireEvent.click(screen.getByRole('button', { name: 'Pin' }));
    const title = screen.getByRole('dialog', { name: 'Slant' }).querySelector('.title-bar')!;
    const before = probe.current!.view.pinned[0];
    fireEvent.pointerDown(title, { clientX: 100, clientY: 100, button: 0 });
    fireEvent.pointerMove(title, { clientX: 130, clientY: 120 });
    fireEvent.pointerUp(title);
    const after = probe.current!.view.pinned[0];
    expect([after.x - before.x, after.y - before.y]).toEqual([30, 20]);
  });
  it('Escape in the app closes an unpinned pop-out but not a pinned one', async () => {
    window.localStorage.clear();
    const user = userEvent.setup();
    render(<StudioApp />);
    await user.click(icon('Slant'));
    expect(screen.queryByRole('group', { name: 'Slant controls' })).not.toBeNull();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Slant controls' })).toBeNull();
    await user.click(icon('Slant'));
    await user.click(screen.getByRole('button', { name: 'Pin' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Slant' })).not.toBeNull();
  });
  it('the Effects menu opens the same pop-out as the icon (R2.6)', async () => {
    const { probe, user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'Effects' }));
    await user.click(document.querySelector<HTMLElement>('[data-action="effects.melt"].menu-item, .menu-item[data-action="effects.melt"]')!);
    expect(probe.current!.view.openPopout).toBe('melt');
    expect(screen.getByRole('group', { name: 'Melt controls' })).toBeTruthy();
  });
});
describe('controls (R4.1, R4.4, R4.5, R10.2)', () => {
  it('a drag is one undo step: many previews, one step, and undo restores the start', async () => {
    const { probe, user } = setup();
    await user.click(icon('Slant'));
    const range = slantRange();
    fireEvent.pointerDown(range);
    for (const v of ['3', '6', '9', '12', '15']) {
      fireEvent.change(range, { target: { value: v } });
      expect(probe.current!.history.present.style.shape.slant).toBe(Number(v)); // live while dragging (R4.5)
    }
    expect(probe.current!.history.past).toHaveLength(0);
    fireEvent.pointerUp(range);
    expect(probe.current!.history.past).toHaveLength(1);
    expect(probe.current!.history.present.style.shape.slant).toBe(15);
    await user.click(document.body);
    act(() => void 0);
    const sent: Action[] = [{ type: 'undo' }];
    expect(sent.reduce(reducer, probe.current!).history.present.style.shape.slant).toBe(0);
  });
  it('keyboard changes on a slider end as one step when the key is released', async () => {
    const { probe, user } = setup();
    await user.click(icon('Slant'));
    const range = slantRange();
    fireEvent.change(range, { target: { value: '1' } });
    fireEvent.change(range, { target: { value: '2' } });
    expect(probe.current!.history.past).toHaveLength(0);
    fireEvent.keyUp(range, { key: 'ArrowRight' });
    expect(probe.current!.history.past).toHaveLength(1);
    expect(probe.current!.history.present.style.shape.slant).toBe(2);
  });
  it('the number box sets the value, clamped to the range', async () => {
    const { probe, user } = setup();
    await user.click(icon('Slant'));
    const box = screen.getByRole('spinbutton', { name: 'Slant value' });
    fireEvent.change(box, { target: { value: '99' } });
    expect(probe.current!.history.present.style.shape.slant).toBe(35);
    fireEvent.blur(box);
    expect(probe.current!.history.past).toHaveLength(1);
  });
  it('Reset returns only that effect to its default, as one step', async () => {
    const { probe, user } = setup();
    await user.click(icon('Slant'));
    fireEvent.change(slantRange(), { target: { value: '10' } });
    fireEvent.pointerUp(slantRange());
    await user.click(icon('Curve'));
    fireEvent.change(within(screen.getByRole('group', { name: 'Curve controls' })).getByRole('slider'), { target: { value: '50' } });
    fireEvent.pointerUp(within(screen.getByRole('group', { name: 'Curve controls' })).getByRole('slider'));
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    const s = probe.current!.history.present.style;
    expect([s.shape.curve, s.shape.slant]).toEqual([0, 10]);
    expect(probe.current!.history.past).toHaveLength(3);
  });
  it('Edit → Reset selected effect resets the open pop-out', async () => {
    const { probe, user } = setup();
    await user.click(icon('Slant'));
    fireEvent.change(slantRange(), { target: { value: '10' } });
    fireEvent.pointerUp(slantRange());
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    await user.click(document.querySelector<HTMLElement>('[data-action="edit.resetEffect"]')!);
    expect(probe.current!.history.present.style.shape.slant).toBe(0);
  });
  it('chips, toggles and Reroll are one step each; Outline and Inline exclude each other', async () => {
    const { probe, user } = setup();
    await user.click(icon('Base shapes'));
    await user.click(screen.getByRole('button', { name: 'Heart' }));
    expect(probe.current!.history.present.style.base.envelope).toBe('heart');
    await user.click(icon('Outline'));
    await user.click(screen.getByRole('checkbox', { name: 'Outline' }));
    await user.click(icon('Inline'));
    await user.click(screen.getByRole('checkbox', { name: 'Inline' }));
    const fx = probe.current!.history.present.style.effects;
    expect([fx.outline.on, fx.inline.on]).toEqual([false, true]);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    await user.click(icon('Melt'));
    await user.click(screen.getByRole('button', { name: /Reroll/ }));
    expect(probe.current!.history.present.style.effects.melt.seed).toBe(2 ** 30);
    expect(probe.current!.history.past).toHaveLength(4);
    vi.restoreAllMocks();
  });
  it('Pixel is limited by the starter font and a small value means off', async () => {
    const start = initialState({ ...DEFAULT_DOC, starter: 'sourcesans3' });
    const probe: Probe = { current: null };
    const user = userEvent.setup();
    render(
      <Harness start={start} probe={probe}>
        <EffectsToolbar />
      </Harness>,
    );
    await user.click(icon('Pixel'));
    const range = within(screen.getByRole('group', { name: 'Pixel controls' })).getByRole('slider');
    expect(range.getAttribute('max')).toBe('60');
    const box = screen.getByRole('spinbutton', { name: /Pixel size/ });
    fireEvent.change(box, { target: { value: '5' } });
    expect(probe.current!.history.present.style.effects.pixel.grid).toBe(0);
    fireEvent.change(box, { target: { value: '500' } });
    expect(probe.current!.history.present.style.effects.pixel.grid).toBe(60);
  });
});
