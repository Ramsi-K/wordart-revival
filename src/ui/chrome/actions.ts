// The action table: menus, shortcuts (and later toolbar buttons) all call these (design: Menus and dialogs).
import type { Dispatch } from 'react';
import { canRedo, canUndo } from '../state/history';
import { DEFAULT_DOC } from '../state/studio';
import type { Action, StudioState } from '../state/studio';
import { DEFAULT_STYLE } from '../../engine/style/style';
import { surprise } from '../../engine/style/surprise';
import { STARTER_FONTS } from '../../fonts/catalog';
import { stepZoom, zoomPan } from '../panels/boxes';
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
/** Dialog id for features whose real dialog lands in a later task (file actions, task 5; and so on). */
export const PENDING_PREFIX = 'pending:';
const pending = (id: string, label: string, hint: string, enabled?: ActionDef['enabled']): ActionDef => ({
  id, label, hint, enabled,
  run: (c) => view(c, { dialog: PENDING_PREFIX + id }),
});
const zoomBy = (c: ActionCtx, dir: 1 | -1) => {
  const z = stepZoom(c.state.view.zoom, dir);
  view(c, { zoom: z, pan: zoomPan(c.state.view.pan, { x: 0, y: 0 }, c.state.view.zoom, z) });
};
export const isDefaultStyle = (s: StudioState): boolean =>
  JSON.stringify(s.history.present.style) === JSON.stringify(DEFAULT_STYLE);
/** Effects menu entries (R2.6). Greyed until task 6 builds the pop-outs; task 6's effect group list replaces them. */
export const EFFECT_ENTRIES: readonly { id: string; label: string }[] = [
  { id: 'base', label: 'Base shapes' }, { id: 'holes', label: 'Hole shapes' },
  { id: 'thickness', label: 'Thickness groups' }, { id: 'stretch', label: 'Stretch' },
  { id: 'slant', label: 'Slant' }, { id: 'wave', label: 'Wave' }, { id: 'curve', label: 'Curve' },
  { id: 'bounce', label: 'Bounce' }, { id: 'gap', label: 'Gap' }, { id: 'melt', label: 'Melt' },
  { id: 'twist', label: 'Twist' }, { id: 'rough', label: 'Rough' }, { id: 'pixel', label: 'Pixel' },
  { id: 'flip', label: 'Flip' }, { id: 'corners', label: 'Corners' }, { id: 'outline', label: 'Outline' },
  { id: 'inline', label: 'Inline' },
];
let surpriseCounter = 0;
const ACTION_LIST: ActionDef[] = [
  {
    id: 'file.new', label: 'New', hint: 'Start again from the plain starter font.',
    run: (c) => c.dispatch({ type: 'replaceDoc', doc: { ...DEFAULT_DOC, starter: c.state.history.present.starter } }),
  },
  pending('file.open', 'Open style…', 'Open a saved style file.'),
  pending('file.save', 'Save style', 'Save this style as a file.'),
  pending('file.saveAs', 'Save style as…', 'Save this style under a new name.'),
  pending('file.share', 'Share link', 'Copy a link that contains this style.'),
  pending('file.download', 'Download font (.otf)', 'Download your font as an installable .otf file.'),
  pending('file.sticker', 'Export sticker image', 'Save the canvas text as a PNG sticker.'),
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
  pending('edit.resetEffect', 'Reset selected effect', 'Put the open effect back to its default.', (s) => s.view.openPopout !== null),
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
  pending('font.name', 'Name your font…', 'Choose the name of the font you download.'),
  {
    id: 'font.info', label: 'Font information and credits', hint: 'Who made the starter fonts and under which license.',
    run: (c) => view(c, { dialog: 'about' }),
  },
  ...EFFECT_ENTRIES.map(
    (e): ActionDef => ({
      id: 'effects.' + e.id, label: e.label, hint: `Open the ${e.label} controls.`,
      run: (c) => view(c, { openPopout: e.id }),
      enabled: () => false, // no pop-out exists yet (task 6), so choosing one would show nothing
    }),
  ),
  {
    id: 'effects.surprise', label: 'Surprise me', hint: 'Try a random look.',
    run: (c) => {
      const r = surprise((Date.now() + surpriseCounter++) >>> 0);
      c.dispatch({ type: 'doc', change: { starter: r.starter, style: r.style } });
    },
  },
  pending('help.how', 'How to use', 'How to style a font and download it.'),
  pending('help.install', 'Install your font', 'How to install the .otf file on Windows and macOS.'),
  {
    id: 'help.shortcuts', label: 'Keyboard shortcuts', hint: 'List the keyboard shortcuts.',
    run: (c) => view(c, { dialog: 'shortcuts' }),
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
