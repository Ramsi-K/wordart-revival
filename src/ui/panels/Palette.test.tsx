// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Harness } from '../chrome/testHarness';
import type { Probe } from '../chrome/testHarness';
import { Palette, PALETTE } from './Palette';

afterEach(cleanup);
const setup = () => {
  const probe: Probe = { current: null };
  render(<Harness probe={probe}><Palette /></Harness>);
  return probe;
};
const sw = (name: string) => screen.getByRole('button', { name });

describe('Palette (R8)', () => {
  it('shows 28 distinct colours in two rows of 14 (R8.1)', () => {
    setup();
    expect(PALETTE).toHaveLength(28);
    expect(new Set(PALETTE.map((c) => c.hex)).size).toBe(28);
    expect(within(screen.getByRole('group', { name: 'Colour palette' })).getAllByRole('button')).toHaveLength(28);
    const grid = document.querySelector('.palette-grid') as HTMLElement;
    expect(grid.children).toHaveLength(28);
    expect(grid.children[0].getAttribute('aria-label')).toBe('Black');
    expect(grid.children[14].getAttribute('aria-label')).toBe('White');
  });
  it('left click sets primary, right click sets secondary (R8.1)', () => {
    const probe = setup();
    fireEvent.click(sw('Red'));
    expect(probe.current!.history.present.colors).toMatchObject({ primary: '#ff0000', secondary: '#ffffff' });
    fireEvent.contextMenu(sw('Blue'));
    expect(probe.current!.history.present.colors).toMatchObject({ primary: '#ff0000', secondary: '#0000ff' });
    expect(screen.getByTestId('primary-swatch').style.background).toBe('rgb(255, 0, 0)');
    expect(screen.getByTestId('secondary-swatch').style.background).toBe('rgb(0, 0, 255)');
  });
  it('clicking a colour switches to the Fill tool, left or right (R8.2)', () => {
    const probe = setup();
    expect(probe.current!.view.tool).toBe('select');
    fireEvent.click(sw('Yellow'));
    expect(probe.current!.view.tool).toBe('fill');
    fireEvent.click(sw('Yellow'));
    expect(probe.current!.view.tool).toBe('fill');
  });
  it('right click also switches to the Fill tool (R8.2)', () => {
    const probe = setup();
    fireEvent.contextMenu(sw('Teal'));
    expect(probe.current!.view.tool).toBe('fill');
  });
  it('picking a colour does not change the text or background colour (only Fill pours)', () => {
    const probe = setup();
    fireEvent.click(sw('Red'));
    fireEvent.contextMenu(sw('Blue'));
    const { text, background } = probe.current!.history.present.colors;
    expect({ text, background }).toEqual({ text: '#000000', background: null });
  });
  it('prevents the browser context menu on the palette', () => {
    setup();
    expect(fireEvent.contextMenu(sw('Green'))).toBe(false);
  });
  it('each colour change is one undo step (R10.1)', () => {
    const probe = setup();
    fireEvent.click(sw('Red'));
    fireEvent.contextMenu(sw('Blue'));
    expect(probe.current!.history.past).toHaveLength(2);
  });
});
