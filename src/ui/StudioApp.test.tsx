// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioApp } from './StudioApp';
import { AUTOSAVE_KEY, encodeShare, parseDocJson } from './state/persist';
import { DEFAULT_DOC } from './state/studio';

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('StudioApp persistence wiring', () => {
  it('autosaves the doc after the debounce (R11.4)', () => {
    vi.useFakeTimers();
    render(<StudioApp />);
    expect(window.localStorage.getItem(AUTOSAVE_KEY)).toBeNull();
    act(() => void vi.advanceTimersByTime(600));
    const r = parseDocJson(window.localStorage.getItem(AUTOSAVE_KEY) ?? '');
    expect(r.ok && r.doc).toEqual(DEFAULT_DOC);
  });

  it('loads a #s= link over autosave, then clears the hash (R11.3)', () => {
    window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ style: {}, text: 'OLD' }));
    window.history.replaceState(null, '', '/#s=' + encodeShare({ ...DEFAULT_DOC, text: 'SHARED' }));
    vi.useFakeTimers();
    render(<StudioApp />);
    expect(window.location.hash).toBe('');
    act(() => void vi.advanceTimersByTime(600));
    const r = parseDocJson(window.localStorage.getItem(AUTOSAVE_KEY) ?? '');
    expect(r.ok && r.doc.text).toBe('SHARED');
  });

  it('shows a warning in the status bar for a damaged link', () => {
    window.history.replaceState(null, '', '/#s=%%%');
    render(<StudioApp />);
    expect(screen.getByRole('status').textContent).toContain('damaged');
  });
});
