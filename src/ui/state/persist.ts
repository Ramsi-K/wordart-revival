// Style files, share links and autosave (design: Persistence and sharing, R11). Pure apart from the
// storage object that callers pass in.
import { readSticker } from '../font/stickerStyle';
import { readStyle } from '../../engine/style/style';
import { STARTER_FONTS } from '../../fonts/catalog';
import { DEFAULT_DOC } from './studio';
import type { Doc } from './studio';

export const APP_ID = 'wordart-revival';
export const AUTOSAVE_KEY = 'wordart-revival:doc';
export const SHARE_PREFIX = '#s=';

export type DocResult =
  | { ok: true; doc: Doc; warnings: string[] }
  | { ok: false; error: string };

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const HEX = /^#[0-9a-fA-F]{6}$/;

/** The JSON object saved in style files and share links. `box` is an addition to R11.1 (see design.md). */
export function docToFile(doc: Doc): Record<string, unknown> {
  return {
    app: APP_ID, version: 1, starter: doc.starter, style: doc.style, sticker: doc.sticker,
    text: doc.text, colors: doc.colors, box: doc.box,
  };
}

export function docToJson(doc: Doc): string {
  return JSON.stringify(docToFile(doc));
}

function readBox(v: unknown, warnings: string[]): Doc['box'] {
  if (v === undefined) return DEFAULT_DOC.box;
  if (isObject(v)) {
    const { x, y, w, h } = v;
    if ([x, y, w, h].every((n) => typeof n === 'number' && Number.isFinite(n)) && (w as number) > 0 && (h as number) > 0) {
      return { x: x as number, y: y as number, w: w as number, h: h as number };
    }
  }
  warnings.push('The text box position is not valid, using the default.');
  return DEFAULT_DOC.box;
}

/** Builds a Doc from parsed JSON. Bad parts fall back to defaults with a warning. */
export function docFromFile(json: unknown): DocResult {
  if (!isObject(json)) return { ok: false, error: 'This is not a WordArt Revival style file.' };
  const warnings: string[] = [];
  if (json.style === undefined) return { ok: false, error: 'This file has no style in it.' };
  const style = readStyle(json.style);
  if (!style.ok) return { ok: false, error: style.error };
  warnings.push(...style.warnings);

  const sticker = readSticker(json.sticker, warnings);
  let starter = DEFAULT_DOC.starter;
  if (typeof json.starter === 'string' && STARTER_FONTS.some((f) => f.id === json.starter)) {
    starter = json.starter;
  } else {
    warnings.push(`Unknown starter font ${JSON.stringify(json.starter)}, using Bungee.`);
  }

  let text = DEFAULT_DOC.text;
  if (typeof json.text === 'string') text = json.text;
  else warnings.push('The preview text is missing, using the default.');

  let colors = DEFAULT_DOC.colors;
  const c = json.colors;
  const isHex = (v: unknown): v is string => typeof v === 'string' && HEX.test(v);
  // Files from before the Fill tool have no text or background colour: those use the defaults quietly.
  if (
    isObject(c) && isHex(c.primary) && isHex(c.secondary) &&
    (c.text === undefined || isHex(c.text)) &&
    (c.background === undefined || c.background === null || isHex(c.background))
  ) {
    colors = {
      primary: c.primary, secondary: c.secondary,
      text: isHex(c.text) ? c.text : DEFAULT_DOC.colors.text,
      background: isHex(c.background) ? c.background : null,
    };
  } else {
    warnings.push('The colours are missing or not valid, using the default colours.');
  }

  return { ok: true, doc: { starter, style: style.style, sticker, text, colors, box: readBox(json.box, warnings) }, warnings };
}

export function parseDocJson(text: string): DocResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  return docFromFile(json);
}

// ---- Share link: base64url of the UTF-8 JSON ----
export function encodeShare(doc: Doc): string {
  const bytes = new TextEncoder().encode(docToJson(doc));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeShare(payload: string): DocResult {
  try {
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return parseDocJson(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return { ok: false, error: 'This share link is damaged and could not be opened.' };
  }
}

export function shareUrl(doc: Doc, pageUrl: string): string {
  return pageUrl.split('#')[0] + SHARE_PREFIX + encodeShare(doc);
}

/** The payload of a `#s=` hash, or null. */
export function sharePayload(hash: string): string | null {
  return hash.startsWith(SHARE_PREFIX) && hash.length > SHARE_PREFIX.length ? hash.slice(SHARE_PREFIX.length) : null;
}

// ---- Autosave ----
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function saveAutosave(doc: Doc, storage: KeyValueStorage): void {
  try {
    storage.setItem(AUTOSAVE_KEY, docToJson(doc));
  } catch {
    // Private mode or a full disk: autosave is best effort.
  }
}

export function loadAutosave(storage: KeyValueStorage): Doc | null {
  try {
    const raw = storage.getItem(AUTOSAVE_KEY);
    if (raw === null) return null;
    const r = parseDocJson(raw);
    return r.ok ? r.doc : null;
  } catch {
    return null;
  }
}

export type StartDoc = { doc: Doc; source: 'share' | 'autosave' | 'default'; warnings: string[] };

/** What to show at start: a `#s=` link wins over autosave, autosave over the default (R11.3, R11.4). */
export function chooseStartDoc(hash: string, storage: KeyValueStorage | null): StartDoc {
  const warnings: string[] = [];
  const payload = sharePayload(hash);
  if (payload !== null) {
    const r = decodeShare(payload);
    if (r.ok) return { doc: r.doc, source: 'share', warnings: r.warnings };
    warnings.push(r.error);
  }
  const saved = storage ? loadAutosave(storage) : null;
  if (saved) return { doc: saved, source: 'autosave', warnings };
  return { doc: DEFAULT_DOC, source: 'default', warnings };
}

