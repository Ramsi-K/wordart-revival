// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as opentype from 'opentype.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogHost } from '../chrome/DialogHost';
import { StatusBar } from '../chrome/StatusBar';
import { Harness } from '../chrome/testHarness';
import type { Probe } from '../chrome/testHarness';
import { DEFAULT_DOC, initialState, reducer } from '../state/studio';

// Only file and network access are mocked.
let downloads: { name: string; blob: Blob }[];
beforeEach(() => {
  downloads = [];
  const blobs = new Map<string, Blob>();
  let n = 0;
  vi.stubGlobal('URL', Object.assign(URL, {
    createObjectURL: (b: Blob) => {
      const url = `blob:test/${++n}`;
      blobs.set(url, b);
      return url;
    },
    revokeObjectURL: () => undefined,
  }));
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push({ name: this.download, blob: blobs.get(this.href)! });
  });
  vi.stubGlobal('fetch', async (url: string) => {
    const m = /fonts\/([^/]+)\/([^/]+)$/.exec(String(url));
    if (!m) return new Response(null, { status: 404 });
    const b = readFileSync(join(process.cwd(), 'public', 'fonts', m[1], m[2]));
    return new Response(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup(starter: string, dialog = 'nameFont') {
  const probe: Probe = { current: null };
  const start = reducer(initialState({ ...DEFAULT_DOC, starter }), { type: 'view', change: { dialog } });
  render(
    <Harness start={start} probe={probe}>
      <DialogHost />
      <StatusBar />
    </Harness>,
  );
  return { probe, user: userEvent.setup(), input: () => screen.getByRole('textbox', { name: 'Font name' }) };
}
const download = () => screen.getByRole('button', { name: 'Download' });

describe('NameFontDialog (R12.1, spec 1 R3.3 and R3.4 messages)', () => {
  it.each([
    ['abrilfatface', 'Abril Spooky', 'contains the reserved font name "Abril"'],
    ['abrilfatface', 'Ab ril Night', 'contains the reserved font name "Abril"'],
    ['creepster', 'My Creepster', 'contains the reserved font name "Creepster"'],
    ['sourcesans3', 'Open Source', 'contains the reserved font name "Source"'],
    ['bungee', 'bungee', 'must differ from the starter font name "Bungee"'],
    ['bungee', 'A name that is far too long for a font', 'at most 31 characters'],
  ])('%s: "%s" shows "%s" and cannot be downloaded', async (starter, typed, message) => {
    const { user, input } = setup(starter);
    await user.clear(input());
    await user.type(input(), typed);
    expect(screen.getByRole('alert').textContent).toContain(message);
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(download()).toHaveProperty('disabled', true);
    await user.keyboard('{Enter}');
    expect(downloads).toEqual([]);
  });

  it('suggests a name that passes and shows the file name', () => {
    setup('bungee');
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Font name' }).value).toBe('Bungee Remix');
    expect(screen.getByText('File name: BungeeRemix-Regular.otf')).toBeTruthy();
    cleanup();
    setup('abrilfatface');
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Font name' }).value).toBe('WordArt Revival Custom');
  });

  it('downloads an .otf that re-parses with A-Z and the chosen name, then closes', async () => {
    const { user, input, probe } = setup('bungee');
    await user.clear(input());
    await user.type(input(), 'Pumpkin Party');
    await user.click(download());
    await waitFor(() => expect(downloads).toHaveLength(1), { timeout: 20000 });
    expect(downloads[0].name).toBe('PumpkinParty-Regular.otf');
    const font = opentype.parse(await downloads[0].blob.arrayBuffer());
    const names = font.names.windows ?? font.names.unicode;
    expect(names.fontFamily.en).toBe('Pumpkin Party');
    for (let c = 65; c <= 90; c++) expect(font.charToGlyphIndex(String.fromCharCode(c)), String.fromCharCode(c)).toBeGreaterThan(0);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(probe.current!.view.fontName).toBe('Pumpkin Party');
    expect(screen.getByRole('status').textContent).toBe('Downloaded PumpkinParty-Regular.otf');
  });

  it('Name your font… only remembers the name, and the download dialog starts with it', async () => {
    const { user, input, probe } = setup('bungee', 'nameFont:name');
    await user.clear(input());
    await user.type(input(), 'Ghost Town{Enter}');
    expect(downloads).toEqual([]);
    expect(probe.current!.view.fontName).toBe('Ghost Town');
    cleanup();
    const start = reducer(initialState(), { type: 'view', change: { dialog: 'nameFont', fontName: 'Ghost Town' } });
    render(
      <Harness start={start}>
        <DialogHost />
      </Harness>,
    );
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Font name' }).value).toBe('Ghost Town');
  });
});
