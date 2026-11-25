// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { DEFAULT_STICKER } from '../font/stickerStyle';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_STYLE } from '../../engine/style/style';
import { STARTER_FONTS } from '../../fonts/catalog';
import { reducer, initialState, DEFAULT_DOC } from '../state/studio';
import type { Action, StudioState } from '../state/studio';
import { EFFECT_GROUPS } from '../controls/effectGroups';
import { ACTIONS, isEnabled, runAction } from './actions';
import { DialogHost } from './DialogHost';
import { MenuBar } from './MenuBar';
import { MENUS } from './menus';
import { StatusBar } from './StatusBar';
import { Harness } from './testHarness';
import type { Probe } from './testHarness';
// File and network access are mocked: Save downloads nothing, the sticker gets no font.
beforeEach(() => {
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => undefined;
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const setup = (start?: StudioState) => {
  const probe: Probe = { current: null };
  const user = userEvent.setup();
  render(
    <Harness start={start} probe={probe}>
      <MenuBar />
      <DialogHost />
      <StatusBar />
    </Harness>,
  );
  return { probe, user };
};
/** A state where undo, redo, Reset all and Reset selected effect are all available. */
function busyState(starter: string, popout = 'slant'): StudioState {
  let s = initialState({ ...DEFAULT_DOC, starter });
  const act = (a: Action) => (s = reducer(s, a));
  act({ type: 'doc', change: { text: 'ONE' } });
  act({ type: 'doc', change: { style: { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, slant: 10 } } } });
  act({ type: 'doc', change: { sticker: { ...DEFAULT_STICKER, shape: 'archUp' } } });
  act({ type: 'doc', change: { text: 'TWO' } });
  act({ type: 'undo' });
  act({ type: 'view', change: { openPopout: popout } });
  return s;
}
const menuItem = (name: string | RegExp): HTMLElement => {
  const all = [...screen.getAllByRole('menu')[0].querySelectorAll<HTMLElement>('.menu-item')];
  const hit = all.find((el) => {
    const label = el.querySelector('.menu-label')?.textContent ?? '';
    return typeof name === 'string' ? label === name : name.test(label);
  });
  if (!hit) throw new Error('no menu item ' + String(name));
  return hit;
};
describe('menu table (R2)', () => {
  it('has the six menus in order', () => {
    expect(MENUS.map((m) => m.label)).toEqual(['File', 'Edit', 'View', 'Font', 'Effects', 'Help']);
  });
  it('lists the items R2.2 to R2.7 name', () => {
    const labels = (id: string) =>
      MENUS.find((m) => m.id === id)!.items.flatMap((i) => (i === 'separator' ? [] : [ACTIONS.get(i.action)!.label]));
    expect(labels('file')).toEqual([
      'New', 'Open style…', 'Save style', 'Save style as…', 'Share link', 'Download font (.otf)', 'Export sticker image',
    ]);
    expect(labels('edit')).toEqual(['Undo', 'Redo', 'Edit preview text', 'Reset selected effect', 'Reset all']);
    expect(labels('view')).toEqual([
      'Zoom in', 'Zoom out', 'Fit canvas', 'Show original outline', 'Show Alphabet window', 'Status bar',
    ]);
    expect(labels('font')).toEqual([...STARTER_FONTS.map((f) => f.displayName), 'Name your font…', 'Font information and credits']);
    expect(labels('effects')).toHaveLength(20);
    expect(labels('effects').slice(17)).toEqual(['Surprise font', 'Surprise WordArt', 'Reset WordArt']);
    expect(labels('help')).toEqual(['How to use', 'Install your font', 'Keyboard shortcuts', "Visit Ramsi's itch.io page", 'About and credits']);
  });
  it('every menu item names an action that exists, with a hint', () => {
    for (const m of MENUS) {
      for (const it of m.items) {
        if (it === 'separator') continue;
        const a = ACTIONS.get(it.action);
        expect(a, it.action).toBeDefined();
        expect(a!.hint.length, it.action).toBeGreaterThan(0);
      }
    }
  });
});
/** In a busy state no item may be greyed, so none is silently dead. */
const allItems = MENUS.flatMap((m) => m.items.flatMap((i) => (i === 'separator' ? [] : [{ menu: m.label, action: i.action }])));
describe('every item does something (R2.8, table-driven)', () => {
  const items = allItems;
  const snapshot = (s: StudioState) => JSON.stringify(s);
  // Choosing the font already in use is a no-op by nature, so each item gets two starting states.
  // A different pop-out is open in each, so every Effects item opens something in one of them.
  const starts = () => [busyState('poppins'), busyState('bungee', 'wave')];
  it.each(items)('action $action changes the state when enabled', ({ action }) => {
    const changed = starts().some((s) => {
      const sent: Action[] = [];
      expect(runAction(action, { state: s, dispatch: (a) => void sent.push(a) })).toBe(true);
      return snapshot(sent.reduce(reducer, s)) !== snapshot(s);
    });
    expect(changed).toBe(true);
  });
  it.each(items)('$menu menu: clicking "$action" in the open menu changes the state', async ({ menu, action }) => {
    const changes: boolean[] = [];
    for (const start of starts()) {
      const { probe, user } = setup(start);
      const before = snapshot(probe.current!);
      await user.click(screen.getByRole('menuitem', { name: menu }));
      const el = document.querySelector<HTMLElement>(`[data-action="${action}"]`)!;
      expect(el.getAttribute('aria-disabled')).toBe('false');
      await user.click(el);
      changes.push(snapshot(probe.current!) !== before);
      expect(screen.queryByRole('menu')).toBeNull(); // the menu closes after a choice
      cleanup();
    }
    expect(changes.some(Boolean)).toBe(true);
  });
});
describe('greyed items (R2.8)', () => {
  it('Effects items open their pop-out', async () => {
    const { probe, user } = setup(busyState('bungee'));
    await user.click(screen.getByRole('menuitem', { name: 'Effects' }));
    for (const g of EFFECT_GROUPS) expect(document.querySelector(`[data-action="effects.${g.id}"]`)!.getAttribute('aria-disabled')).toBe('false');
    await user.click(document.querySelector<HTMLElement>('[data-action="effects.melt"]')!);
    expect(probe.current!.view.openPopout).toBe('melt');
  });
  it('no item is greyed in a busy state, so no item is silently dead', () => {
    const s = busyState('bungee');
    expect(allItems.filter((i) => !isEnabled(i.action, s))).toEqual([]);
  });
  it('shows Undo, Redo, Reset selected effect and Reset all greyed on a fresh state, and clicking does nothing', async () => {
    const { probe, user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    for (const name of ['Undo', 'Redo', 'Reset selected effect', 'Reset all']) {
      expect(menuItem(new RegExp('^' + name)).getAttribute('aria-disabled'), name).toBe('true');
    }
    const doc = () => JSON.stringify(probe.current!.history);
    const before = doc();
    await user.click(menuItem(/^Undo/));
    await user.click(menuItem(/^Reset all/));
    expect(doc()).toBe(before);
    expect(probe.current!.view.dialog).toBeNull();
    expect(screen.queryByRole('menu')).not.toBeNull();
  });
  it('enables them when they apply', async () => {
    const { user } = setup(busyState('bungee'));
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    for (const name of ['Undo', 'Redo', 'Reset selected effect', 'Reset all']) {
      expect(menuItem(new RegExp('^' + name)).getAttribute('aria-disabled'), name).toBe('false');
    }
  });
  it('checks the chosen starter font and the toggles', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'Font' }));
    expect(menuItem('Bungee').getAttribute('aria-checked')).toBe('true');
    expect(menuItem('Poppins').getAttribute('aria-checked')).toBe('false');
    await user.click(menuItem('Poppins'));
    await user.click(screen.getByRole('menuitem', { name: 'Font' }));
    expect(menuItem('Poppins').getAttribute('aria-checked')).toBe('true');
  });
});
describe('menu keyboard navigation (R2.1, R14.2)', () => {
  it('Alt focuses the bar, Down opens the menu on its first item, arrows move, Enter selects', async () => {
    const { probe, user } = setup();
    await user.keyboard('{Alt}');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'File' }));
    await user.keyboard('{ArrowRight}{ArrowRight}'); // Edit, View
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'View' }));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(menuItem(/^Zoom in/));
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}'); // Zoom out, Fit canvas
    expect(probe.current!.view.fitTick).toBe(1);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'View' }));
  });
  it('Up and Down wrap around, Home and End jump', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'Help' }));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(menuItem(/^How to use/));
    await user.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(menuItem(/^About and credits/));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(menuItem(/^How to use/));
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(menuItem(/^About and credits/));
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(menuItem(/^How to use/));
  });
  it('arrow keys skip greyed items and separators', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    await user.keyboard('{ArrowDown}');
    // Undo and Redo are greyed on a fresh state, so the first stop is Edit preview text.
    expect(document.activeElement).toBe(menuItem(/^Edit preview text/));
    // Everything else in Edit is greyed, so Down stays on the only usable item.
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(menuItem(/^Edit preview text/));
  });
  it('Left and Right switch menus while one is open, wrapping at the ends', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'Help' }));
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(screen.getByRole('menu', { name: 'File' })).toBeTruthy();
    expect(document.activeElement).toBe(menuItem(/^New/));
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('menu', { name: 'Help' })).toBeTruthy();
  });
  it('Escape closes the menu and returns focus to its title', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'File' }));
    await user.keyboard('{ArrowDown}{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'File' }));
  });
  it('a click elsewhere closes the menu', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'File' }));
    expect(screen.queryByRole('menu')).not.toBeNull();
    await user.click(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });
  it('hovering another title switches the open menu', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'File' }));
    await user.hover(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(screen.getByRole('menu', { name: 'Edit' })).toBeTruthy();
  });
  it('shows the highlighted item hint in the status bar, then the default line', async () => {
    const { user } = setup();
    expect(screen.getByRole('status').textContent).toBe('Style an alphabet. Download a real font.');
    await user.click(screen.getByRole('menuitem', { name: 'Font' }));
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('status').textContent).toContain('starter font');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('status').textContent).toBe('Style an alphabet. Download a real font.');
  });
  it('items have accessible names and shortcut text', async () => {
    const { user } = setup(busyState('bungee'));
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(within(menuItem(/^Undo/)).getByText('Ctrl+Z')).toBeTruthy();
  });
});
describe('dialogs opened from the menus (R13.2)', () => {
  it('Keyboard shortcuts lists the shortcuts and Escape closes it', async () => {
    const { probe, user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'Help' }));
    await user.click(menuItem(/^Keyboard shortcuts/));
    const d = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(d.textContent).toContain('Ctrl+Z');
    expect(d.textContent).toContain('Ctrl+E');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(probe.current!.view.dialog).toBeNull();
  });
  it('About lists every starter font credit and Kiro', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('menuitem', { name: 'Help' }));
    await user.click(menuItem(/^About and credits/));
    const text = screen.getByRole('dialog').textContent ?? '';
    expect(text).toContain('Made with Kiro for Kiroween 2026');
    expect(text).toContain('98.css');
    for (const f of STARTER_FONTS) expect(text).toContain(f.copyright);
  });
});
