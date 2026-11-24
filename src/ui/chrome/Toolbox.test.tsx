// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ENVELOPE_IDS, HOLE_IDS } from '../../engine/style';
import { surprise } from '../../engine/style/surprise';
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
  it('has Select, Text, Hand, Zoom, Fill, Shapes, Holes and Surprise me, each named with a tooltip', () => {
    setup();
    const bar = screen.getByRole('toolbar', { name: 'Toolbox tools' });
    const names = within(bar).getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual(['Select', 'Text', 'Hand', 'Zoom', 'Fill', 'Shapes', 'Holes', 'Surprise me']);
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

  it('Shapes opens a dropdown with every envelope; choosing one sets base.envelope as one undo step', async () => {
    const { probe, user } = setup();
    await user.click(btn('Shapes'));
    const menu = screen.getByRole('group', { name: 'Shapes choices' });
    expect(within(menu).getAllByRole('button')).toHaveLength(ENVELOPE_IDS.length);
    await user.click(within(menu).getByRole('button', { name: 'Heart' }));
    expect(probe.current!.history.present.style.base.envelope).toBe('heart');
    expect(probe.current!.history.past).toHaveLength(1);
    expect(screen.queryByRole('group', { name: 'Shapes choices' })).toBeNull();
    expect(probe.current!.view.tool).toBe('select');
  });

  it('Holes opens a dropdown with every hole shape; choosing one sets base.hole and keeps the envelope', async () => {
    const { probe, user } = setup();
    await user.click(btn('Shapes'));
    await user.click(btn('Circle'));
    await user.click(btn('Holes'));
    const menu = screen.getByRole('group', { name: 'Holes choices' });
    expect(within(menu).getAllByRole('button')).toHaveLength(HOLE_IDS.length);
    await user.click(within(menu).getByRole('button', { name: 'Star' }));
    const base = probe.current!.history.present.style.base;
    expect(base.hole).toBe('star');
    expect(base.envelope).toBe('circle');
  });

  it('a dropdown closes on Escape and on a click outside', async () => {
    const { user } = setup();
    await user.click(btn('Shapes'));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Shapes choices' })).toBeNull();
    await user.click(btn('Holes'));
    await user.click(document.body);
    expect(screen.queryByRole('group', { name: 'Holes choices' })).toBeNull();
  });

  it('Surprise me applies surprise(seed) of the seed it was given', async () => {
    const NOW = 1_700_000_000_000;
    vi.spyOn(Date, 'now').mockReturnValue(NOW);
    const { probe, user } = setup();
    await user.click(btn('Surprise me'));
    const doc = probe.current!.history.present;
    expect(probe.current!.history.past).toHaveLength(1);
    // The counter makes the seed NOW + n for a small n; one of them must match exactly.
    const match = Array.from({ length: 200 }, (_, n) => surprise((NOW + n) >>> 0)).some(
      (r) => r.starter === doc.starter && JSON.stringify(r.style) === JSON.stringify(doc.style),
    );
    expect(match).toBe(true);
  });
});
