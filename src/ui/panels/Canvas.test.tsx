// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useReducer, useMemo } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioContext } from '../state/StudioContext';
import { DEFAULT_DOC, DEFAULT_VIEW, initialState, reducer } from '../state/studio';
import type { Action, Doc, StudioState } from '../state/studio';
import { StudioApp } from '../StudioApp';
import { Canvas } from './Canvas';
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
let latest: StudioState;
let latestDispatch: (a: Action) => void;
function Harness({ doc = DEFAULT_DOC, view = {} }: { doc?: Doc; view?: Partial<typeof DEFAULT_VIEW> }) {
  const [state, dispatch] = useReducer(reducer, doc, (d) => {
    const s = initialState(d);
    return { ...s, view: { ...s.view, ...view } };
  });
  latest = state;
  latestDispatch = dispatch;
  const ctx = useMemo(() => ({ state, dispatch }), [state]);
  return (
    <StudioContext.Provider value={ctx}>
      <Canvas />
    </StudioContext.Provider>
  );
}
const box = () => screen.getByTestId('textbox');
describe('Canvas and text box (R6)', () => {
  it('shows the default text in the studio at / (R6.2)', () => {
    render(<StudioApp />);
    expect(screen.getByRole('textbox', { name: 'Preview text' }).textContent).toBe('MAKE SOME MISCHIEF');
  });
  it('draws the text in the text colour (white by default) on the Kiro purple background, with 8 handles (R6.3, R6.5)', () => {
    render(<Harness />);
    expect(screen.getByRole('textbox', { name: 'Preview text' }).style.color).toBe('rgb(255, 255, 255)');
    expect(screen.getByTestId('canvas-stage').style.background).toBe('rgb(122, 31, 162)');
    expect(box().querySelectorAll('.handle').length).toBe(8);
  });
  it('dragging the body moves the box as one undo step, inside the canvas (R6.3, R6.4)', () => {
    render(<Harness />);
    fireEvent.pointerDown(box(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerMove(box(), { clientX: 30, clientY: 20, pointerId: 1 });
    fireEvent.pointerMove(box(), { clientX: 5000, clientY: 40, pointerId: 1 });
    fireEvent.pointerUp(box(), { pointerId: 1 });
    const b = latest.history.present.box;
    expect(b.x).toBe(1200 - DEFAULT_DOC.box.w);
    expect(b.y).toBe(DEFAULT_DOC.box.y + 40);
    expect(latest.history.past.length).toBe(1);
  });
  it('dragging a handle resizes the box', () => {
    render(<Harness />);
    const h = box().querySelector('[data-handle="se"]') as HTMLElement;
    fireEvent.pointerDown(h, { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerMove(h, { clientX: -100, clientY: -50, pointerId: 1 });
    fireEvent.pointerUp(h, { pointerId: 1 });
    expect(latest.history.present.box).toEqual({ ...DEFAULT_DOC.box, w: DEFAULT_DOC.box.w - 100, h: DEFAULT_DOC.box.h - 50 });
    expect(latest.history.past.length).toBe(1);
  });
  it('does not move with the Hand tool and has no handles', () => {
    render(<Harness view={{ tool: 'hand' }} />);
    expect(box().querySelectorAll('.handle').length).toBe(0);
    fireEvent.pointerDown(box(), { clientX: 0, clientY: 0, button: 0, pointerId: 1 });
    fireEvent.pointerMove(box(), { clientX: 30, clientY: 20, pointerId: 1 });
    expect(latest.history.present.box).toEqual(DEFAULT_DOC.box);
  });
  it('the Zoom tool zooms in on click and out with Shift (R6.6)', () => {
    render(<Harness view={{ tool: 'zoom', zoom: 1 }} />);
    const vp = screen.getByTestId('canvas-viewport');
    fireEvent.pointerDown(vp, { clientX: 10, clientY: 10, button: 0, pointerId: 1 });
    expect(latest.view.zoom).toBe(1.5);
    fireEvent.pointerDown(vp, { clientX: 10, clientY: 10, button: 0, pointerId: 1, shiftKey: true });
    expect(latest.view.zoom).toBe(1);
  });
  it('zoom buttons stay within 25% to 400%', () => {
    render(<Harness />);
    for (let i = 0; i < 12; i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(latest.view.zoom).toBe(4);
    for (let i = 0; i < 12; i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(latest.view.zoom).toBe(0.25);
  });
  it('the Hand tool pans by dragging', () => {
    render(<Harness view={{ tool: 'hand', zoom: 2 }} />);
    const vp = screen.getByTestId('canvas-viewport');
    fireEvent.pointerDown(vp, { clientX: 100, clientY: 100, button: 0, pointerId: 1 });
    fireEvent.pointerMove(vp, { clientX: 60, clientY: 70, pointerId: 1 });
    expect(latest.view.pan).toEqual({ x: 40, y: 30 });
    fireEvent.pointerUp(vp, { pointerId: 1 });
  });
  it('Fit canvas resets the pan', () => {
    render(<Harness view={{ zoom: 2, pan: { x: 40, y: 40 } }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fit canvas' }));
    expect(latest.view.pan).toEqual({ x: 0, y: 0 });
  });
  it('Text tool edit keeps the case typed, as one undo step (R7.1)', () => {
    render(<Harness view={{ tool: 'text' }} />);
    const t = screen.getByRole('textbox', { name: 'Preview text' });
    fireEvent.focus(t);
    t.textContent = 'Trick or Treat 2026';
    fireEvent.keyDown(t, { key: 'Escape' });
    expect(latest.history.present.text).toBe('Trick or Treat 2026');
    expect(latest.history.past.length).toBe(1);
    expect(latest.view.notice).toBeNull();
  });
  it('a character outside the set stays out of the notice until typed, then the notice appears once (R7.4)', () => {
    render(<Harness view={{ tool: 'text' }} />);
    const t = screen.getByRole('textbox', { name: 'Preview text' });
    fireEvent.focus(t);
    t.textContent = '100%';
    fireEvent.input(t);
    const first = latest.view.notice;
    expect(first).toContain('Characters:');
    expect(first).toContain('abcdefghijklmnopqrstuvwxyz');
    latestDispatch({ type: 'view', change: { notice: null } });
    t.textContent = '50% off';
    fireEvent.input(t);
    fireEvent.keyDown(t, { key: 'Escape' });
    expect(latest.view.notice).toBeNull();
    expect(latest.history.present.text).toBe('50% off');
  });
  it('a document saved with capitals still opens with its text unchanged', () => {
    render(<Harness doc={{ ...DEFAULT_DOC, text: 'OLD SAVED TEXT' }} />);
    expect(screen.getByRole('textbox', { name: 'Preview text' }).textContent).toBe('OLD SAVED TEXT');
  });
  it('double-clicking the text with the Select tool switches to Text, focuses it and selects all of it (Ramsi, Day 4)', () => {
    render(<Harness />);
    expect(latest.view.tool).toBe('select');
    fireEvent.doubleClick(box());
    expect(latest.view.tool).toBe('text');
    const t = screen.getByRole('textbox', { name: 'Preview text' });
    expect(document.activeElement).toBe(t);
    expect(window.getSelection()?.toString()).toBe('MAKE SOME MISCHIEF');
  });
  it('Show original outline toggles the view flag', () => {
    render(<Harness />);
    fireEvent.click(screen.getByLabelText('Show original outline'));
    expect(latest.view.showOriginal).toBe(true);
  });
  it('loads the starter and applies the style without errors', async () => {
    render(<Harness />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    expect(screen.getByRole('textbox', { name: 'Preview text' }).textContent).toBe('MAKE SOME MISCHIEF');
  });
});
describe('Fill tool (R8.2, R8.3)', () => {
  const fillDoc: Doc = { ...DEFAULT_DOC, text: 'I', colors: { ...DEFAULT_DOC.colors, primary: '#ff0000', secondary: '#0000ff' } };
  const stage = () => screen.getByTestId('canvas-stage');
  // jsdom puts the stage at client (0, 0), so a canvas point is its client point times the zoom.
  const pourAt = (x: number, y: number, button = 0) =>
    fireEvent.pointerDown(screen.getByTestId('canvas-viewport'), {
      clientX: x * latest.view.zoom, clientY: y * latest.view.zoom, button, pointerId: 1,
    });
  const ready = async () => {
    render(<Harness doc={fillDoc} view={{ tool: 'fill', zoom: 1 }} />);
    await waitFor(() => expect(stage().dataset.letters).toBe('outlines'));
  };
  const centre = { x: fillDoc.box.x + fillDoc.box.w / 2, y: fillDoc.box.y + fillDoc.box.h / 2 };
  it('shows the paint-can cursor class over the canvas', () => {
    render(<Harness view={{ tool: 'fill' }} />);
    expect(screen.getByTestId('canvas-viewport').classList.contains('tool-fill')).toBe(true);
  });
  it('left click on a letter pours the primary colour into the text, one undo step', async () => {
    await ready();
    pourAt(centre.x, centre.y);
    expect(latest.history.present.colors).toEqual({ ...fillDoc.colors, text: '#ff0000' });
    expect(latest.history.past.length).toBe(1);
    expect(screen.getByRole('textbox', { name: 'Preview text' }).style.color).toBe('rgb(255, 0, 0)');
  });
  it('left click beside the letters, inside the text box, pours into the background (glyph hit test)', async () => {
    await ready();
    pourAt(fillDoc.box.x + 2, fillDoc.box.y + 2);
    expect(latest.history.present.colors).toEqual({ ...fillDoc.colors, background: '#ff0000' });
    expect(stage().style.background).toBe('rgb(255, 0, 0)');
  });
  it('right click pours the secondary colour and the browser menu is suppressed', async () => {
    await ready();
    pourAt(10, 10, 2);
    expect(latest.history.present.colors.background).toBe('#0000ff');
    pourAt(centre.x, centre.y, 2);
    expect(latest.history.present.colors.text).toBe('#0000ff');
    expect(latest.history.past.length).toBe(2);
    expect(fireEvent.contextMenu(screen.getByTestId('canvas-viewport'))).toBe(false);
  });
  it('each pour undoes on its own', async () => {
    await ready();
    pourAt(10, 10);
    pourAt(centre.x, centre.y, 2);
    act(() => latestDispatch({ type: 'undo' }));
    expect(latest.history.present.colors).toEqual({ ...fillDoc.colors, background: '#ff0000' });
    act(() => latestDispatch({ type: 'undo' }));
    expect(latest.history.present.colors).toEqual(fillDoc.colors);
  });
  it('clicks outside the canvas area do nothing', async () => {
    await ready();
    pourAt(5000, 5000);
    expect(latest.history.past.length).toBe(0);
  });
  it('other tools do not pour', () => {
    render(<Harness doc={fillDoc} view={{ tool: 'select', zoom: 1 }} />);
    pourAt(10, 10);
    expect(latest.history.present.colors).toEqual(fillDoc.colors);
  });
});
