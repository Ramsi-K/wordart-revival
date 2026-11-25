// The action table: menus, shortcuts (and later toolbar buttons) all call these (design: Menus and dialogs).
import type { Dispatch } from 'react';
/** Ramsi's itch.io profile (Help menu and About). */
export const AUTHOR_URL = 'https://ramsi-k.itch.io/';
import { canRedo, canUndo } from '../state/history';
import type { Action, StudioState } from '../state/studio';
import { DEFAULT_STYLE } from '../../engine/style/style';
import { surprise } from '../../engine/style/surprise';
import { STARTER_FONTS } from '../../fonts/catalog';
import { stepZoom, zoomPan } from '../panels/boxes';
import { buildSticker } from '../font/build';
import { surpriseSticker } from '../font/stickerSurprise';
import { DEFAULT_STICKER, isDefaultSticker } from '../font/stickerStyle';
import { docToJson } from '../state/persist';
import { downloadBlob } from './download';
import { EFFECT_GROUPS, findGroup, resetGroupDoc } from '../controls/effectGroups';
export type ActionCtx = { state: StudioState; dispatch: Dispatch<Action> };
export type ActionDef = {
  id: string;
  label: string;
  /** Status bar text (R13.1). */
  hint: string;
  run: (ctx: ActionCtx) => void;
  enabled?: (s: StudioState) => boolean;
  /** Menu check mark. */
  checked?: (s: StudioState) => boolean;
};
const view = (ctx: ActionCtx, change: Parameters<typeof viewAction>[0]) => ctx.dispatch(viewAction(change));
function viewAction(change: Extract<Action, { type: 'view' }>['change']): Action {
  return { type: 'view', change };
}
/** Dialog id for features whose real dialog lands in a later task. */
export const PENDING_PREFIX = 'pending:';
const zoomBy = (c: ActionCtx, dir: 1 | -1) => {
  const z = stepZoom(c.state.view.zoom, dir);
  view(c, { zoom: z, pan: zoomPan(c.state.view.pan, { x: 0, y: 0 }, c.state.view.zoom, z) });
};
export const isDefaultStyle = (s: StudioState): boolean =>
  JSON.stringify(s.history.present.style) === JSON.stringify(DEFAULT_STYLE);
/** Opens the pop-out of an effect group. A group that is pinned is closed instead (its window is already open). */
export function openGroup(c: ActionCtx, id: string): void {
  if (c.state.view.pinned.some((p) => p.id === id)) view(c, { pinned: c.state.view.pinned.filter((p) => p.id !== id) });
  else view(c, { openPopout: id });
}
/** Toolbar icon click: opens the pop-out, or closes it when it is already open. */
export function togglePopout(c: ActionCtx, id: string): void {
  if (c.state.view.openPopout === id) view(c, { openPopout: null });
  else openGroup(c, id);
}
let surpriseCounter = 0;
/** Message box dialog ids: `error:<text>`, `warning:<text>`, `info:<text>` (DialogHost). */
export const messageDialog = (icon: 'error' | 'warning' | 'info', text: string): string => `${icon}:${text}`;
/** Save style (R11.1): download the style file under the current file name. */
export function saveStyle(c: ActionCtx, fileName = c.state.view.fileName): void {
  const name = fileName + '.json';
  downloadBlob(new Blob([docToJson(c.state.history.present)], { type: 'application/json' }), name);
  view(c, { fileName, notice: `Saved ${name}` });
}
/** Export sticker image (R12.2): built from the edited outlines, then downloaded as PNG. */
function exportSticker(c: ActionCtx): void {
  const name = c.state.view.fileName + '-sticker.png';
  view(c, { notice: 'Making your sticker…' });
  buildSticker(c.state.history.present).then(
    (blob) => {
      downloadBlob(blob, name);
      view(c, { notice: `Saved ${name}` });
    },
    (e: unknown) => view(c, { notice: null, dialog: messageDialog('error', `The sticker could not be made: ${e instanceof Error ? e.message : String(e)}`) }),
  );
}
const ACTION_LIST: ActionDef[] = [
  {
    id: 'file.new', label: 'New', hint: 'Open the WordArt Gallery and start from a look.',
    run: (c) => view(c, { dialog: 'gallery' }),
  },
  {
    id: 'file.open', label: 'Open style…', hint: 'Open a saved style file.',
    run: (c) => view(c, { openTick: c.state.view.openTick + 1 }), // OpenStyleInput shows the file picker
  },
  { id: 'file.save', label: 'Save style', hint: 'Save this style as a file.', run: (c) => saveStyle(c) },
  { id: 'file.saveAs', label: 'Save style as…', hint: 'Save this style under a new name.', run: (c) => view(c, { dialog: 'saveAs' }) },
  { id: 'file.share', label: 'Share link', hint: 'Copy a link that contains this style.', run: (c) => view(c, { dialog: 'share' }) },
  {
    id: 'file.download', label: 'Download font (.otf)', hint: 'Download your font as an installable .otf file.',
    run: (c) => view(c, { dialog: 'nameFont' }),
  },
  { id: 'file.sticker', label: 'Export sticker image', hint: 'Save the canvas text as a PNG sticker.', run: exportSticker },
  {
    id: 'edit.undo', label: 'Undo', hint: 'Undo the last change.',
    run: (c) => c.dispatch({ type: 'undo' }), enabled: (s) => canUndo(s.history),
  },
  {
    id: 'edit.redo', label: 'Redo', hint: 'Redo the change you undid.',
    run: (c) => c.dispatch({ type: 'redo' }), enabled: (s) => canRedo(s.history),
  },
  {
    id: 'edit.text', label: 'Edit preview text', hint: 'Type your own words on the canvas.',
    run: (c) => view(c, { tool: 'text' }),
  },
  {
    id: 'edit.resetEffect', label: 'Reset selected effect', hint: 'Put the open effect back to its default.',
    run: (c) => {
      const g = findGroup(c.state.view.openPopout);
      if (g) c.dispatch({ type: 'doc', change: resetGroupDoc(g, c.state.history.present) });
    },
    enabled: (s) => findGroup(s.view.openPopout) !== undefined,
  },
  {
    id: 'edit.resetAll', label: 'Reset all', hint: 'Put every effect back to its default.',
    run: (c) => c.dispatch({ type: 'doc', change: { style: DEFAULT_STYLE } }),
    enabled: (s) => !isDefaultStyle(s),
  },
  {
    id: 'view.zoomIn', label: 'Zoom in', hint: 'Make the canvas bigger.',
    run: (c) => zoomBy(c, 1), enabled: (s) => stepZoom(s.view.zoom, 1) !== s.view.zoom,
  },
  {
    id: 'view.zoomOut', label: 'Zoom out', hint: 'Make the canvas smaller.',
    run: (c) => zoomBy(c, -1), enabled: (s) => stepZoom(s.view.zoom, -1) !== s.view.zoom,
  },
  {
    id: 'view.fit', label: 'Fit canvas', hint: 'Fit the whole canvas in the window.',
    run: (c) => view(c, { fitTick: c.state.view.fitTick + 1 }),
  },
  {
    id: 'view.original', label: 'Show original outline', hint: 'Draw the starter font behind your letters.',
    run: (c) => view(c, { showOriginal: !c.state.view.showOriginal }), checked: (s) => s.view.showOriginal,
  },
  {
    id: 'view.alphabet', label: 'Show Alphabet window', hint: 'Show or hide the Alphabet window.',
    run: (c) => view(c, { alphabet: { ...c.state.view.alphabet, open: !c.state.view.alphabet.open } }),
    checked: (s) => s.view.alphabet.open,
  },
  {
    id: 'view.status', label: 'Status bar', hint: 'Show or hide the status bar.',
    run: (c) => view(c, { statusBar: !c.state.view.statusBar }), checked: (s) => s.view.statusBar,
  },
  ...STARTER_FONTS.map(
    (f): ActionDef => ({
      id: 'font.choose.' + f.id, label: f.displayName, hint: `Use ${f.displayName} as the starter font.`,
      run: (c) => c.dispatch({ type: 'doc', change: { starter: f.id } }),
      checked: (s) => s.history.present.starter === f.id,
    }),
  ),
  {
    id: 'font.name', label: 'Name your font…', hint: 'Choose the name of the font you download.',
    run: (c) => view(c, { dialog: 'nameFont:name' }),
  },
  {
    id: 'font.info', label: 'Font information and credits', hint: 'Who made the starter fonts and under which license.',
    run: (c) => view(c, { dialog: 'about' }),
  },
  ...EFFECT_GROUPS.map(
    (g): ActionDef => ({
      id: 'effects.' + g.id, label: g.label, hint: g.hint,
      run: (c) => openGroup(c, g.id),
    }),
  ),
  {
    id: 'effects.surprise', label: 'Surprise font', hint: 'Try random letter shapes.',
    run: (c) => {
      const r = surprise((Date.now() + surpriseCounter++) >>> 0);
      c.dispatch({ type: 'doc', change: { starter: r.starter, style: r.style } });
    },
  },
  {
    id: 'sticker.reset', label: 'Reset WordArt', hint: 'Go back to plain letters.',
    run: (c) => c.dispatch({ type: 'doc', change: { sticker: DEFAULT_STICKER } }),
    enabled: (s) => !isDefaultSticker(s.history.present.sticker),
  },
  {
    id: 'sticker.surprise', label: 'Surprise WordArt', hint: 'Try a random WordArt look.',
    run: (c) => {
      const r = surpriseSticker((Date.now() + surpriseCounter++) >>> 0);
      const doc = c.state.history.present;
      c.dispatch({ type: 'doc', change: { sticker: r.sticker, colors: { ...doc.colors, text: r.textColor } } });
    },
  },
  {
    id: 'help.how', label: 'How to use', hint: 'How to style a font and download it.',
    run: (c) => view(c, { dialog: 'howto' }),
  },
  {
    id: 'help.install', label: 'Install your font', hint: 'How to install the .otf file on Windows and macOS.',
    run: (c) => view(c, { dialog: 'install' }),
  },
  {
    id: 'help.shortcuts', label: 'Keyboard shortcuts', hint: 'List the keyboard shortcuts.',
    run: (c) => view(c, { dialog: 'shortcuts' }),
  },
  {
    id: 'help.itch', label: "Visit Ramsi's itch.io page", hint: 'Open ramsi-k.itch.io in a new tab.',
    run: (c) => {
      window.open(AUTHOR_URL, '_blank', 'noopener');
      view(c, { notice: "Opened Ramsi's itch.io page in a new tab." });
    },
  },
  {
    id: 'help.about', label: 'About and credits', hint: 'About WordArt Revival and its credits.',
    run: (c) => view(c, { dialog: 'about' }),
  },
  {
    id: 'escape', label: 'Close', hint: 'Close the dialog or pop-out.',
    run: (c) => {
      if (c.state.view.dialog !== null) view(c, { dialog: null });
      else if (c.state.view.openPopout !== null) view(c, { openPopout: null });
    },
  },
];
export const ACTIONS: ReadonlyMap<string, ActionDef> = new Map(ACTION_LIST.map((a) => [a.id, a]));
export function isEnabled(id: string, s: StudioState): boolean {
  const a = ACTIONS.get(id);
  return !!a && (a.enabled ? a.enabled(s) : true);
}
/** Run an action if it exists and is enabled. Returns whether it ran. */
export function runAction(id: string, ctx: ActionCtx): boolean {
  const a = ACTIONS.get(id);
  if (!a || !isEnabled(id, ctx.state)) return false;
  a.run(ctx);
  return true;
}
