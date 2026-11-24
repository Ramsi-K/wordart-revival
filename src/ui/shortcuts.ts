// Keyboard shortcuts (R14.3). One table: the matcher, the menus and the shortcuts dialog all read it.
export type Shortcut = {
  /** Display text, e.g. "Ctrl+Z". */
  keys: string;
  /** Action id from chrome/actions.ts. */
  action: string;
  label: string;
  matches: (e: KeyInfo) => boolean;
};
export type KeyInfo = { key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean };
const mod = (e: KeyInfo): boolean => e.ctrlKey || e.metaKey;
const letter = (e: KeyInfo, k: string): boolean => e.key.toLowerCase() === k;
export const SHORTCUTS: readonly Shortcut[] = [
  { keys: 'Ctrl+Z', action: 'edit.undo', label: 'Undo', matches: (e) => mod(e) && !e.shiftKey && !e.altKey && letter(e, 'z') },
  { keys: 'Ctrl+Y', action: 'edit.redo', label: 'Redo', matches: (e) => mod(e) && !e.shiftKey && !e.altKey && letter(e, 'y') },
  { keys: 'Ctrl+Shift+Z', action: 'edit.redo', label: 'Redo', matches: (e) => mod(e) && e.shiftKey && !e.altKey && letter(e, 'z') },
  { keys: 'Ctrl+S', action: 'file.save', label: 'Save style', matches: (e) => mod(e) && !e.shiftKey && !e.altKey && letter(e, 's') },
  { keys: 'Ctrl+O', action: 'file.open', label: 'Open style', matches: (e) => mod(e) && !e.shiftKey && !e.altKey && letter(e, 'o') },
  { keys: 'Ctrl+E', action: 'file.download', label: 'Download font (.otf)', matches: (e) => mod(e) && !e.shiftKey && !e.altKey && letter(e, 'e') },
  { keys: 'Escape', action: 'escape', label: 'Close the pop-out, menu or dialog', matches: (e) => e.key === 'Escape' },
  { keys: '+', action: 'view.zoomIn', label: 'Zoom in', matches: (e) => !mod(e) && !e.altKey && (e.key === '+' || e.key === '=') },
  { keys: '-', action: 'view.zoomOut', label: 'Zoom out', matches: (e) => !mod(e) && !e.altKey && (e.key === '-' || e.key === '_') },
];
/** The action a key press triggers, or null. */
export function matchShortcut(e: KeyInfo): string | null {
  return SHORTCUTS.find((s) => s.matches(e))?.action ?? null;
}
/** Display text of the first shortcut for an action, for menus. */
export function shortcutText(action: string): string | null {
  return SHORTCUTS.find((s) => s.action === action)?.keys ?? null;
}
const NON_TEXT_INPUTS = new Set(['checkbox', 'radio', 'button', 'range', 'submit', 'reset', 'color', 'file']);
/** True when typing goes into a text field, where shortcuts (except Escape) are ignored. */
export function isTypingTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || typeof el.tagName !== 'string') return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') return !NON_TEXT_INPUTS.has((el as HTMLInputElement).type);
  return false;
}
