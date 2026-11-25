// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BASS, BARS, BEATS_PER_BAR, MELODY, midiToHz } from '../music';
import { DialogHost } from './DialogHost';
import { QuitScreen } from './QuitScreen';
import { Harness } from './testHarness';
import type { Probe } from './testHarness';
import { TitleBar } from './TitleBar';
import { useStudio } from '../state/StudioContext';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Screen() {
  const { state } = useStudio();
  return state.view.quit ? (
    <QuitScreen />
  ) : (
    <>
      <TitleBar title="WordArt Revival — Font Playground · made by Ramsi K" />
      <DialogHost />
    </>
  );
}

function setup() {
  const probe: Probe = { current: null };
  render(
    <Harness probe={probe}>
      <Screen />
    </Harness>,
  );
  return probe;
}

class FakeAudio {
  static made = 0;
  static closed = 0;
  currentTime = 0;
  destination = {};
  constructor() {
    FakeAudio.made++;
  }
  resume() {
    return Promise.resolve();
  }
  close() {
    FakeAudio.closed++;
    return Promise.resolve();
  }
  createGain() {
    return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} };
  }
  createOscillator() {
    return { type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} };
  }
}

describe('Title bar (R1.3, R1.4)', () => {
  it('shows the app icon and three named buttons', () => {
    setup();
    const bar = document.querySelector('.title-bar');
    expect(bar?.querySelector('img.app-icon')?.getAttribute('src')).toBe('./favicon.svg');
    for (const name of ['Music', 'Fullscreen', 'Quit']) expect(screen.getByRole('button', { name })).toBeTruthy();
  });

  it('Music starts and stops the Web Audio loop and is off by default', async () => {
    FakeAudio.made = 0;
    FakeAudio.closed = 0;
    vi.stubGlobal('AudioContext', FakeAudio);
    (window as unknown as { AudioContext: unknown }).AudioContext = FakeAudio;
    const user = userEvent.setup();
    const probe = setup();
    const b = screen.getByRole('button', { name: 'Music' });
    expect(b.getAttribute('aria-pressed')).toBe('false');
    expect(FakeAudio.made).toBe(0);
    await user.click(b);
    expect(probe.current?.view.music).toBe(true);
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(FakeAudio.made).toBe(1);
    await user.click(b);
    expect(probe.current?.view.music).toBe(false);
    expect(FakeAudio.closed).toBe(1);
  });

  it('Music turns itself off when the browser has no Web Audio', async () => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = undefined;
    const user = userEvent.setup();
    const probe = setup();
    await user.click(screen.getByRole('button', { name: 'Music' }));
    expect(probe.current?.view.music).toBe(false);
    expect(probe.current?.view.notice).toMatch(/not available/);
  });

  it('Fullscreen asks the browser for fullscreen, and leaves it when already on', async () => {
    const request = vi.fn(() => Promise.resolve());
    const exit = vi.fn(() => Promise.resolve());
    document.documentElement.requestFullscreen = request;
    document.exitFullscreen = exit;
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Fullscreen' }));
    expect(request).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => document.documentElement });
    document.dispatchEvent(new Event('fullscreenchange'));
    await user.click(await screen.findByRole('button', { name: 'Fullscreen' }));
    expect(exit).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => null });
  });

  it('Quit asks first; No keeps the app, Yes shows the safe-to-close screen, Restart returns', async () => {
    const user = userEvent.setup();
    const probe = setup();
    await user.click(screen.getByRole('button', { name: 'Quit' }));
    expect(screen.getByText('Are you sure you want to quit WordArt Revival?')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'No' }));
    expect(probe.current?.view.quit).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();

    const text = probe.current?.history.present.text;
    await user.click(screen.getByRole('button', { name: 'Quit' }));
    await user.click(screen.getByRole('button', { name: 'Yes' }));
    expect(screen.getByText('It is now safe to close this tab.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Quit' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByRole('button', { name: 'Quit' })).toBeTruthy();
    expect(probe.current?.history.present.text).toBe(text);
  });
});

describe('music data', () => {
  it('fills 16 bars with audible notes and no audio files', () => {
    const total = BARS * BEATS_PER_BAR;
    for (const n of [...MELODY, ...BASS]) {
      expect(n.beat).toBeGreaterThanOrEqual(0);
      expect(n.beat + n.length).toBeLessThanOrEqual(total);
      expect(midiToHz(n.midi)).toBeGreaterThan(20);
    }
    expect(MELODY.length).toBe(64);
    expect(midiToHz(69)).toBe(440);
  });
});
