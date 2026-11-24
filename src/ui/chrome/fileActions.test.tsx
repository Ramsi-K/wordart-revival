// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_STYLE } from '../../engine/style/style';
import { DEFAULT_STICKER } from '../font/stickerStyle';
import { decodeShare, docToJson, sharePayload } from '../state/persist';
import { DEFAULT_DOC, initialState, reducer } from '../state/studio';
import type { Doc, StudioState } from '../state/studio';
import { DialogHost } from './DialogHost';
import { MenuBar } from './MenuBar';
import { StatusBar } from './StatusBar';
import { FILE_TOOLBAR, FileToolbar, OpenStyleInput } from './Toolbar';
import { Harness } from './testHarness';
import type { Probe } from './testHarness';
import { ACTIONS } from './actions';

// Only file and network access are mocked: downloads are captured, fonts come from public/fonts.
type Download = { name: string; blob: Blob };
let downloads: Download[];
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

const edited: Doc = {
  starter: 'poppins',
  style: { ...DEFAULT_STYLE, shape: { ...DEFAULT_STYLE.shape, slant: 12 } },
  sticker: { ...DEFAULT_STICKER, shape: 'archUp', outline: { on: true, color: '#112233', width: 4 } },
  text: 'HELLO THERE',
  colors: { primary: '#ff8800', secondary: '#000000', text: '#112233', background: '#ffeedd' },
  box: { x: 50, y: 60, w: 700, h: 250 },
};

function setup(start: StudioState = initialState(edited)) {
  const probe: Probe = { current: null };
  const user = userEvent.setup();
  render(
    <Harness start={start} probe={probe}>
      <MenuBar />
      <FileToolbar />
      <DialogHost />
      <OpenStyleInput />
      <StatusBar />
    </Harness>,
  );
  return { probe, user, doc: () => probe.current!.history.present };
}
const tool = (name: string) => screen.getByRole('button', { name });
const openInput = () => screen.getByTestId<HTMLInputElement>('open-style-input');
const fileMenu = async (user: ReturnType<typeof userEvent.setup>, action: string) => {
  await user.click(screen.getByRole('menuitem', { name: 'File' }));
  await user.click(within(screen.getByRole('menu')).getByText((_, el) => el?.getAttribute('data-action') === action));
};
const fileOf = async (d: Download) => new File([await d.blob.text()], d.name, { type: 'application/json' });

describe('File toolbar (R3.1)', () => {
  it('has New, Open, Save, Undo, Redo and Download font, each with a tooltip from its action', () => {
    setup();
    const bar = screen.getByRole('toolbar', { name: 'File toolbar' });
    const buttons = [...bar.querySelectorAll('button')];
    expect(buttons.map((b) => b.dataset.action)).toEqual([...FILE_TOOLBAR]);
    for (const b of buttons) expect(b.title).toContain(ACTIONS.get(b.dataset.action!)!.hint);
  });

  it('Undo and Redo are greyed when there is nothing to undo, and work when there is', async () => {
    const { user, doc } = setup(reducer(initialState(edited), { type: 'doc', change: { text: 'NEXT' } }));
    expect(tool('Redo')).toHaveProperty('disabled', true);
    await user.click(tool('Undo'));
    expect(doc().text).toBe('HELLO THERE');
    await user.click(tool('Redo'));
    expect(doc().text).toBe('NEXT');
  });
});

describe('style files through the UI (R11.1, R11.2)', () => {
  it('Save, New, then Open brings back the same doc as one undo step', async () => {
    const { user, doc, probe } = setup();
    await user.click(tool('Save style'));
    expect(downloads.map((d) => d.name)).toEqual(['wordart-style.json']);
    expect(await downloads[0].blob.text()).toBe(docToJson(edited));
    await user.unhover(tool('Save style')); // the hint under the pointer wins over the notice
    expect(screen.getByRole('status').textContent).toBe('Saved wordart-style.json');

    await user.click(tool('New'));
    await user.click(await screen.findByRole('button', { name: /Blank/ }));
    expect(doc()).toEqual({ ...DEFAULT_DOC, starter: 'poppins' });

    const clicked = vi.spyOn(openInput(), 'click');
    await user.click(tool('Open style'));
    expect(clicked).toHaveBeenCalledTimes(1);
    await user.upload(openInput(), await fileOf(downloads[0]));
    await waitFor(() => expect(doc()).toEqual(edited));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(probe.current!.view.fileName).toBe('wordart-style');
    await user.click(tool('Undo'));
    expect(doc()).toEqual({ ...DEFAULT_DOC, starter: 'poppins' });
  });

  it('Save style as… asks for a name, then Save keeps using it', async () => {
    const { user } = setup();
    await fileMenu(user, 'file.saveAs');
    const input = screen.getByRole('textbox', { name: 'File name' });
    await user.clear(input);
    await user.type(input, 'spooky/one.json{Enter}');
    expect(downloads.map((d) => d.name)).toEqual(['spookyone.json']);
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(tool('Save style'));
    expect(downloads.map((d) => d.name)).toEqual(['spookyone.json', 'spookyone.json']);
  });

  it('opening a broken file shows an error message box and changes nothing', async () => {
    const { user, doc } = setup();
    await user.upload(openInput(), new File(['{not json'], 'broken.json', { type: 'application/json' }));
    const box = await screen.findByRole('dialog');
    expect(box.textContent).toContain('broken.json could not be opened');
    expect(box.textContent).toContain('not valid JSON');
    expect(doc()).toEqual(edited);
  });

  it('opening a file with an unknown starter loads it and lists the warning', async () => {
    const { user, doc } = setup();
    const json = JSON.stringify({ ...JSON.parse(docToJson(edited)), starter: 'comic-sans' });
    await user.upload(openInput(), new File([json], 'old.json', { type: 'application/json' }));
    const box = await screen.findByRole('dialog');
    expect(box.textContent).toContain('Unknown starter font');
    expect(doc()).toEqual({ ...edited, starter: 'bungee' });
    await user.click(screen.getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

/** The clipboard is file access too: replace it for one test. */
const clipboard = (value: { writeText: (t: string) => Promise<void> }) =>
  Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
describe('Share link (R11.3)', () => {
  afterEach(() => {
    delete (navigator as { clipboard?: unknown }).clipboard;
  });
  it('copies a URL whose # part loads the same doc', async () => {
    const { user } = setup();
    const writeText = vi.fn(async () => undefined);
    clipboard({ writeText });
    await fileMenu(user, 'file.share');
    await screen.findByText('The link is copied to the clipboard.');
    const url = (writeText.mock.calls[0] as unknown as [string])[0];
    const r = decodeShare(sharePayload(new URL(url).hash)!);
    expect(r.ok && r.doc).toEqual(edited);
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Link to this style' }).value).toBe(url);
  });

  it('tells the user to copy by hand when the clipboard is refused', async () => {
    const { user } = setup();
    clipboard({ writeText: async () => Promise.reject(new Error('no')) });
    await fileMenu(user, 'file.share');
    await screen.findByText(/press Ctrl\+C/);
  });
});

describe('Export sticker image (R12.2)', () => {
  it('downloads a PNG named after the style file', async () => {
    const { user } = setup();
    await fileMenu(user, 'file.sticker');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')?.textContent ?? '').toBe('');
      expect(downloads).toHaveLength(1);
    }, { timeout: 20000 });
    expect(downloads[0].name).toBe('wordart-style-sticker.png');
    expect(downloads[0].blob.type).toBe('image/png');
    const head = new Uint8Array(await downloads[0].blob.arrayBuffer()).subarray(0, 8);
    expect([...head]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    await user.unhover(screen.getByRole('menubar'));
    expect(screen.getByRole('status').textContent).toBe('Saved wordart-style-sticker.png');
  });
});
