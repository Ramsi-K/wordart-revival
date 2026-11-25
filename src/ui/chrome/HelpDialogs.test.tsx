// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { CAPITALS, DIGITS, LOWERCASE, SYMBOLS } from '../../engine/charset';
import { STARTER_FONTS } from '../../fonts/catalog';
import { SHORTCUTS } from '../shortcuts';
import { DialogHost } from './DialogHost';
import { MenuBar } from './MenuBar';
import { Harness } from './testHarness';
import type { Probe } from './testHarness';

afterEach(cleanup);

async function openHelp(item: RegExp) {
  const probe: Probe = { current: null };
  const user = userEvent.setup();
  render(
    <Harness probe={probe}>
      <MenuBar />
      <DialogHost />
    </Harness>,
  );
  await user.click(screen.getByRole('menuitem', { name: 'Help' }));
  await user.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: item }));
  return { probe, user };
}

describe('Help dialogs (R13.2)', () => {
  it('How to use is a dialog that says colours and sticker styles never reach the font file (R8.5, R8.8)', async () => {
    await openHelp(/^How to use/);
    const d = screen.getByRole('dialog', { name: 'How to use' });
    expect(d.textContent).toMatch(/Colours and sticker styles are for the canvas and the sticker image only, so the downloaded font never contains them/);
  });

  it('Install your font explains Windows and macOS', async () => {
    await openHelp(/^Install your font/);
    const d = screen.getByRole('dialog', { name: 'Install your font' });
    expect(d.textContent).toContain('.otf');
    expect(d.textContent).toContain('Windows');
    expect(d.textContent).toContain('macOS');
    expect(d.textContent).toContain('Font Book');
  });

  it.each([/^How to use/, /^Install your font/])('%s lists the character set the font contains (R7.3)', async (item) => {
    await openHelp(item);
    const text = screen.getByRole('dialog').textContent ?? '';
    for (const part of [CAPITALS, LOWERCASE, DIGITS, SYMBOLS.split('').join(' ')]) expect(text).toContain(part);
    expect(text).toContain('26 capitals');
    expect(text).toContain('26 lowercase letters');
    expect(text).toContain('10 digits');
  });
  it('Keyboard shortcuts is generated from the shortcut table', async () => {
    await openHelp(/^Keyboard shortcuts/);
    const d = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    for (const s of SHORTCUTS) expect(within(d).getAllByText(s.keys).length).toBeGreaterThan(0);
  });

  it('About names Ramsi K and links her itch.io page, apart from the font credits', async () => {
    await openHelp(/^About and credits/);
    const d = screen.getByRole('dialog', { name: 'About WordArt Revival' });
    expect(d.querySelector('.about-author')?.textContent).toContain('Made by Ramsi K');
    expect(within(d).getByRole('link', { name: 'ramsi-k.itch.io' }).getAttribute('href')).toBe('https://ramsi-k.itch.io/');
    expect([...d.querySelectorAll('.credits-list li')].some((li) => li.textContent?.includes('Ramsi'))).toBe(false);
  });
  it('About lists 98.css, Kiroween and every starter font credit with its license', async () => {
    await openHelp(/^About and credits/);
    const d = screen.getByRole('dialog', { name: 'About WordArt Revival' });
    expect(d.textContent).toContain('Made with Kiro for Kiroween 2026');
    expect(d.textContent).toContain('98.css');
    const items = [...d.querySelectorAll('.credits-list li')];
    expect(items).toHaveLength(STARTER_FONTS.length);
    STARTER_FONTS.forEach((f, i) => {
      expect(items[i].textContent).toContain(f.displayName);
      expect(items[i].textContent).toContain(f.copyright);
      expect(items[i].textContent).toContain('SIL Open Font License 1.1');
    });
  });

  it.each([/^How to use/, /^Install your font/, /^Keyboard shortcuts/, /^About and credits/])('%s closes with Escape and with OK', async (item) => {
    const { probe, user } = await openHelp(item);
    expect(screen.getByRole('dialog')).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(probe.current!.view.dialog).toBeNull();
    await user.click(screen.getByRole('menuitem', { name: 'Help' }));
    await user.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: item }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
