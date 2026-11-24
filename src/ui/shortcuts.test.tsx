// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as fc from 'fast-check';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACTIONS } from './chrome/actions';
import { Harness } from './chrome/testHarness';
import type { Probe } from './chrome/testHarness';
import { useShortcuts } from './chrome/useShortcuts';
import { isTypingTarget, matchShortcut, SHORTCUTS, shortcutText } from './shortcuts';
import { initialState, reducer } from './state/studio';
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const key = (k: string, extra: Partial<Parameters<typeof matchShortcut>[0]> = {}) => ({
  key: k, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...extra,
});
describe('shortcut table (R14.3)', () => {
  it.each([
    [key('z', { ctrlKey: true }), 'edit.undo'],
    [key('Z', { ctrlKey: true }), 'edit.undo'],
    [key('z', { metaKey: true }), 'edit.undo'],
    [key('y', { ctrlKey: true }), 'edit.redo'],
    [key('z', { ctrlKey: true, shiftKey: true }), 'edit.redo'],
    [key('s', { ctrlKey: true }), 'file.save'],
    [key('o', { ctrlKey: true }), 'file.open'],
    [key('e', { ctrlKey: true }), 'file.download'],
    [key('Escape'), 'escape'],
    [key('+', { shiftKey: true }), 'view.zoomIn'],
    [key('='), 'view.zoomIn'],
    [key('-'), 'view.zoomOut'],
  ])('%j gives %s', (e, action) => {
    expect(matchShortcut(e)).toBe(action);
  });
  it('plain letters and unrelated keys give nothing', () => {
    for (const k of ['z', 'y', 's', 'a', 'Enter', 'F5']) expect(matchShortcut(key(k))).toBeNull();
    expect(matchShortcut(key('s', { ctrlKey: true, shiftKey: true }))).toBeNull();
  });
  it('every shortcut names an existing action', () => {
    for (const s of SHORTCUTS) expect(ACTIONS.has(s.action), s.action).toBe(true);
  });
  it('shows shortcut text for menus', () => {
    expect(shortcutText('edit.undo')).toBe('Ctrl+Z');
    expect(shortcutText('file.new')).toBeNull();
  });
  it('matchShortcut never throws and only returns known actions for any key press', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 12 }), fc.boolean(), fc.boolean(), fc.boolean(), fc.boolean(),
        (k, ctrlKey, metaKey, shiftKey, altKey) => {
          const r = matchShortcut({ key: k, ctrlKey, metaKey, shiftKey, altKey });
          return r === null || ACTIONS.has(r);
        },
      ),
    );
  });
  it('recognises text fields as typing targets', () => {
    const el = (html: string) => {
      const d = document.createElement('div');
      d.innerHTML = html;
      return d.firstElementChild!;
    };
    expect(isTypingTarget(el('<input type="text">'))).toBe(true);
    expect(isTypingTarget(el('<input>'))).toBe(true);
    expect(isTypingTarget(el('<textarea></textarea>'))).toBe(true);
    expect(isTypingTarget(el('<input type="range">'))).toBe(false);
    expect(isTypingTarget(el('<input type="checkbox">'))).toBe(false);
    expect(isTypingTarget(el('<button></button>'))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
function Keys() {
  useShortcuts();
  return <input aria-label="field" />;
}
function busy() {
  let s = initialState();
  s = reducer(s, { type: 'doc', change: { text: 'ONE' } });
  s = reducer(s, { type: 'doc', change: { text: 'TWO' } });
  return s;
}
describe('shortcuts in the app', () => {
  const setup = (start = busy()) => {
    const probe: Probe = { current: null };
    render(
      <Harness start={start} probe={probe}>
        <Keys />
      </Harness>,
    );
    return { probe, user: userEvent.setup() };
  };
  it('Ctrl+Z undoes and Ctrl+Y redoes', async () => {
    const { probe, user } = setup();
    await user.keyboard('{Control>}z{/Control}');
    expect(probe.current!.history.present.text).toBe('ONE');
    await user.keyboard('{Control>}y{/Control}');
    expect(probe.current!.history.present.text).toBe('TWO');
    await user.keyboard('{Control>}z{/Control}{Control>}{Shift>}z{/Shift}{/Control}');
    expect(probe.current!.history.present.text).toBe('TWO');
  });
  it('Ctrl+S saves the style, Ctrl+O asks for a file and Ctrl+E opens the font name dialog', async () => {
    // File access is mocked: the download is captured instead of saved.
    const saved: string[] = [];
    URL.createObjectURL = () => 'blob:test';
    URL.revokeObjectURL = () => undefined;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(this.download);
    });
    const { probe, user } = setup();
    await user.keyboard('{Control>}s{/Control}');
    expect(saved).toEqual(['wordart-style.json']);
    await user.keyboard('{Control>}o{/Control}');
    expect(probe.current!.view.openTick).toBe(1);
    await user.keyboard('{Control>}e{/Control}');
    expect(probe.current!.view.dialog).toBe('nameFont');
  });
  it('+ and - zoom, but not inside a text field', async () => {
    const { probe, user } = setup();
    await user.keyboard('+');
    expect(probe.current!.view.zoom).toBe(1.5);
    await user.keyboard('-');
    expect(probe.current!.view.zoom).toBe(1);
    await user.click(screen.getByRole('textbox', { name: 'field' }));
    await user.keyboard('+');
    expect(probe.current!.view.zoom).toBe(1);
  });
  it('shortcuts are ignored while typing, but Escape still closes a pop-out', async () => {
    const start = reducer(busy(), { type: 'view', change: { openPopout: 'wave' } });
    const { probe, user } = setup(start);
    await user.click(screen.getByRole('textbox', { name: 'field' }));
    await user.keyboard('{Control>}z{/Control}');
    expect(probe.current!.history.present.text).toBe('TWO');
    await user.keyboard('{Escape}');
    expect(probe.current!.view.openPopout).toBeNull();
  });
  it('Escape closes a dialog before a pop-out and other shortcuts wait while a dialog is open', async () => {
    let start = reducer(busy(), { type: 'view', change: { openPopout: 'wave', dialog: 'shortcuts' } });
    start = reducer(start, { type: 'view', change: { zoom: 1 } });
    const { probe, user } = setup(start);
    await user.keyboard('{Control>}z{/Control}');
    expect(probe.current!.history.present.text).toBe('TWO');
    await user.keyboard('{Escape}');
    expect(probe.current!.view.dialog).toBeNull();
    expect(probe.current!.view.openPopout).toBe('wave');
    await user.keyboard('{Escape}');
    expect(probe.current!.view.openPopout).toBeNull();
  });
});
