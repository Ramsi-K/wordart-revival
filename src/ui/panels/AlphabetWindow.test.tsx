// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioApp } from '../StudioApp';
import { Harness } from '../chrome/testHarness';
import type { Probe } from '../chrome/testHarness';
import { DEFAULT_DOC, initialState } from '../state/studio';
import { AlphabetWindow } from './AlphabetWindow';
import { EffectPanel } from '../controls/EffectPanel';
import { EFFECT_GROUPS } from '../controls/effectGroups';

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

const thickness = EFFECT_GROUPS.find((g) => g.id === 'thickness')!;

function setup() {
  const probe: Probe = { current: null };
  render(
    <Harness probe={probe}>
      <AlphabetWindow />
      <EffectPanel group={thickness} />
    </Harness>,
  );
  return probe;
}

describe('Alphabet window (R7)', () => {
  it('shows A to Z in the text colour (R7.1)', async () => {
    const probe = { current: null } as Probe;
    const start = initialState({ ...DEFAULT_DOC, colors: { primary: '#abcdef', secondary: '#ffffff', text: '#123456', background: null } });
    render(
      <Harness start={start} probe={probe}>
        <AlphabetWindow />
      </Harness>,
    );
    const win = screen.getByRole('region', { name: 'Alphabet' });
    await waitFor(() => expect(win.querySelectorAll('svg.alphabet-letter').length).toBe(26));
    const letters = Array.from(win.querySelectorAll('svg.alphabet-letter')).map((s) => s.getAttribute('data-char')).join('');
    expect(letters).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    const fill = win.querySelector('svg.alphabet-letter path')!.getAttribute('fill');
    expect(fill).toBe('#123456');
  });

  it('is open at /, closes with its button and View → Show Alphabet window brings it back (R7.2)', () => {
    render(<StudioApp />);
    expect(screen.getByRole('region', { name: 'Alphabet' })).toBeTruthy();
    fireEvent.click(within(screen.getByRole('region', { name: 'Alphabet' })).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('region', { name: 'Alphabet' })).toBeNull();
    fireEvent.click(screen.getByRole('menuitem', { name: 'View' }));
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Show Alphabet window' }));
    expect(screen.getByRole('region', { name: 'Alphabet' })).toBeTruthy();
  });

  it('is docked in the side column under the WordArt Gallery, not floating (Ramsi, Day 4)', () => {
    render(<StudioApp />);
    const side = screen.getByRole('complementary', { name: 'Gallery and alphabet' });
    const win = within(side).getByRole('region', { name: 'Alphabet' });
    expect(win.classList.contains('floating-window')).toBe(false);
    expect(win.querySelector('.title-bar')!.getAttribute('style')).toBeNull();
    expect(within(side).getByRole('region', { name: 'WordArt Gallery' })).toBeTruthy();
  });
  it('hovering a thickness row highlights that group\'s edges on the letters, and leaving removes them (R7.3)', async () => {
    const probe = setup();
    const win = screen.getByRole('region', { name: 'Alphabet' });
    await waitFor(() => expect(win.querySelectorAll('svg.alphabet-letter').length).toBe(26));
    expect(win.querySelectorAll('.alphabet-edge').length).toBe(0);
    const row = screen.getByLabelText('Horizontal strokes').closest('.field')!;
    fireEvent.mouseEnter(row);
    expect(probe.current!.view.edgeGroup).toBe('horizontal');
    await waitFor(() => expect(win.querySelectorAll('.alphabet-edge').length).toBeGreaterThan(0));
    // The letter E has horizontal bars; each highlighted piece is drawn on the letter itself.
    expect(win.querySelector('svg[data-char="E"] .alphabet-edge')).not.toBeNull();
    fireEvent.mouseLeave(row);
    expect(probe.current!.view.edgeGroup).toBeNull();
    await waitFor(() => expect(win.querySelectorAll('.alphabet-edge').length).toBe(0));
  });

  it('keyboard focus on a thickness slider also highlights, and different groups highlight different edges (R7.3, R14)', async () => {
    const probe = setup();
    const win = screen.getByRole('region', { name: 'Alphabet' });
    await waitFor(() => expect(win.querySelectorAll('svg.alphabet-letter').length).toBe(26));
    act(() => screen.getByLabelText('Vertical stems').focus());
    expect(probe.current!.view.edgeGroup).toBe('vertical');
    await waitFor(() => expect(win.querySelectorAll('.alphabet-edge').length).toBeGreaterThan(0));
    const vertical = Array.from(win.querySelectorAll('.alphabet-edge')).map((p) => p.getAttribute('d')).join('|');
    fireEvent.mouseEnter(screen.getByLabelText('Horizontal strokes').closest('.field')!);
    await waitFor(() => {
      const d = Array.from(win.querySelectorAll('.alphabet-edge')).map((p) => p.getAttribute('d')).join('|');
      expect(d).not.toBe(vertical);
    });
  });

  it('highlighting never changes the style or the undo history', async () => {
    const probe = setup();
    const before = probe.current!.history;
    fireEvent.mouseEnter(screen.getByLabelText('Curves').closest('.field')!);
    fireEvent.mouseLeave(screen.getByLabelText('Curves').closest('.field')!);
    expect(probe.current!.history).toBe(before);
  });
});
