// Studio state: the undoable Doc, the non-undoable View and one reducer (design: State).
import { DEFAULT_STYLE } from '../../engine/style/style';
import type { Style } from '../../engine/style/style';
import { DEFAULT_STICKER } from '../font/stickerStyle';
import type { StickerStyle } from '../font/stickerStyle';
import * as H from './history';
import type { History } from './history';

export type Doc = {
  starter: string; // catalog id
  style: Style;
  /** Sticker style (R9a): canvas and sticker image only, never the font file. */
  sticker: StickerStyle;
  text: string;
  /** Palette swatches (primary, secondary) and the poured colours (R8). `background` is null until one is poured. */
  colors: Colors;
  box: { x: number; y: number; w: number; h: number }; // canvas units
};

export type Colors = { primary: string; secondary: string; text: string; background: string | null };
/** Background shown while none has been poured (R8.4): Kiro purple, to match the Kiro icon. */
export const DEFAULT_BACKGROUND = '#7a1fa2';
export type Tool = 'select' | 'text' | 'hand' | 'zoom' | 'fill';
export type DialogId = string;

/** The tabs of the Alphabet panel (spec 6 R7.2). */
export type AlphabetTab = 'ABC' | 'abc' | 'symbols';
export type View = {
  tool: Tool;
  zoom: number;
  pan: { x: number; y: number };
  openPopout: string | null; // effect group id
  pinned: { id: string; x: number; y: number }[];
  alphabet: { open: boolean; x: number; y: number; tab: AlphabetTab };
  showOriginal: boolean;
  statusBar: boolean;
  hover: string | null;
  edgeGroup: string | null; // thickness group whose edges the Alphabet window highlights (R7.3)
  dialog: DialogId | null;
  music: boolean;
  quit: boolean;
  fitTick: number; // incremented by View → Fit canvas; the canvas refits when it changes
  openTick: number; // incremented by File → Open; the file picker opens when it changes
  fileName: string; // style file name without .json (Save, Save as)
  fontName: string; // font family name typed in the name dialog; empty until chosen
  armedColour: string | null; // sticker colour field waiting for a palette click (R9a.6)
  notice: string | null; // short result line for the status bar (Saved…, Downloaded…); not undoable
};

export type StudioState = { history: History<Doc>; view: View };

export const CANVAS_SIZE = { w: 1200, h: 700 } as const;

export const DEFAULT_DOC: Doc = {
  starter: 'bungee',
  style: DEFAULT_STYLE,
  sticker: DEFAULT_STICKER,
  text: 'MAKE SOME MISCHIEF',
  colors: { primary: '#7a1fa2', secondary: '#ffffff', text: '#ffffff', background: null },
  box: { x: 100, y: 200, w: 1000, h: 300 },
};

export const DEFAULT_VIEW: View = {
  tool: 'select',
  zoom: 1,
  pan: { x: 0, y: 0 },
  openPopout: null,
  pinned: [],
  alphabet: { open: true, x: 60, y: 140, tab: 'ABC' },
  showOriginal: false,
  statusBar: true,
  hover: null,
  edgeGroup: null,
  dialog: null,
  music: false,
  quit: false,
  fitTick: 0,
  openTick: 0,
  fileName: 'wordart-style',
  fontName: '',
  armedColour: null,
  notice: null,
};

export type Action =
  /** Change part of the Doc. `commit` (default) is one undo step; `preview` has none (mid-drag). */
  | { type: 'doc'; change: Partial<Doc>; mode?: 'commit' | 'preview' }
  /** Replace the whole Doc as one undo step (gallery, open file). */
  | { type: 'replaceDoc'; doc: Doc }
  | { type: 'begin' }
  | { type: 'end' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'view'; change: Partial<View> };

export function initialState(doc: Doc = DEFAULT_DOC): StudioState {
  return { history: H.createHistory(doc), view: DEFAULT_VIEW };
}

export function reducer(state: StudioState, action: Action): StudioState {
  const { history, view } = state;
  switch (action.type) {
    case 'doc': {
      const keys = Object.keys(action.change) as (keyof Doc)[];
      if (keys.every((k) => Object.is(action.change[k], history.present[k]))) return state;
      const next: Doc = { ...history.present, ...action.change };
      const h = action.mode === 'preview' ? H.preview(history, next) : H.commit(history, next);
      return h === history ? state : { history: h, view };
    }
    case 'replaceDoc': {
      const h = H.commit(history, action.doc);
      return h === history ? state : { history: h, view };
    }
    case 'begin':
      return { history: H.begin(history), view };
    case 'end':
      return { history: H.end(history), view };
    case 'undo':
      return { history: H.undo(history), view };
    case 'redo':
      return { history: H.redo(history), view };
    case 'view':
      // Changing the open pop-out drops a sticker colour swatch that was waiting for a palette click.
      return {
        history,
        view: {
          ...view, ...action.change,
          ...('openPopout' in action.change && action.change.openPopout !== view.openPopout && !('armedColour' in action.change) ? { armedColour: null } : {}),
        },
      };
  }
}
