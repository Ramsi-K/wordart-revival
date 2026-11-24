// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StatusBar } from './StatusBar';
import { Harness } from './testHarness';
import type { Probe } from './testHarness';
import { Toolbox } from './Toolbox';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const setup = () => {
  const probe: Probe = { current: null };
  const user = userEvent.setup();
  render(
    <Harness probe={probe}>
      <Toolbox />
      <StatusBar />
    </Harness>,
  );
  return { probe, user };
};
const btn = (name: string) => screen.getByRole('button', { name });

describe('Toolbox (R5)', () => {
  it('has Select, Text, Hand, Zoom and Fill, each named with a tooltip (Ramsi, Day 4)', () => {
    setup();
    const bar = screen.getByRole('toolbar', { name: 'Toolbox tools' });
    const names = within(bar).getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual(['Select', 'Text', 'Hand', 'Zoom', 'Fill']);
    for (const n of names) expect(btn(n!).getAttribute('title')).toBeTruthy();
  });

  it('Select, Text, Hand, Zoom and Fill set view.tool and the active one shows pressed (R5.2)', async () => {
    const { probe, user } = setup();
    expect(btn('Select').getAttribute('aria-pressed')).toBe('true');
    for (const [name, tool] of [['Text', 'text'], ['Hand', 'hand'], ['Zoom', 'zoom'], ['Fill', 'fill'], ['Select', 'select']] as const) {
      await user.click(btn(name));
      expect(probe.current!.view.tool).toBe(tool);
      expect(btn(name).getAttribute('aria-pressed')).toBe('true');
      for (const other of ['Select', 'Text', 'Hand', 'Zoom', 'Fill'].filter((n) => n !== name)) {
        expect(btn(other).getAttribute('aria-pressed')).toBe('false');
      }
    }
  });

  it('the status bar says what the tool does (R5.2)', async () => {
    const { user } = setup();
    await user.hover(btn('Hand'));
    expect(screen.getByRole('status').textContent).toContain('drag to move the canvas');
    await user.hover(btn('Zoom'));
    expect(screen.getByRole('status').textContent).toContain('Shift+click');
  });

});
