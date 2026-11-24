// Undo and redo with transactions (studio-ui design, R10). Pure functions, no React.
export const HISTORY_LIMIT = 100;

export type History<T> = {
  past: T[];
  present: T;
  future: T[];
  /** Value at `begin()`, or null when no transaction is open. */
  tx: T | null;
};

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], tx: null };
}

const pushPast = <T>(past: T[], value: T): T[] => [...past, value].slice(-HISTORY_LIMIT);

/** New undo step. Clears redo. Setting the same value again does nothing. */
export function commit<T>(h: History<T>, next: T): History<T> {
  if (Object.is(next, h.present)) return h;
  return { past: pushPast(h.past, h.present), present: next, future: [], tx: h.tx };
}

/** Replaces the present without an undo step (a slider being dragged). */
export function preview<T>(h: History<T>, next: T): History<T> {
  return Object.is(next, h.present) ? h : { ...h, present: next };
}

/** Starts a transaction at the current present. Beginning twice keeps the first start. */
export function begin<T>(h: History<T>): History<T> {
  return h.tx === null ? { ...h, tx: h.present } : h;
}

/** Ends a transaction: one undo step if the present changed since `begin()`. */
export function end<T>(h: History<T>): History<T> {
  if (h.tx === null) return h;
  if (Object.is(h.tx, h.present)) return { ...h, tx: null };
  return { past: pushPast(h.past, h.tx), present: h.present, future: [], tx: null };
}

export function canUndo<T>(h: History<T>): boolean {
  return h.past.length > 0 || (h.tx !== null && !Object.is(h.tx, h.present));
}

export function canRedo<T>(h: History<T>): boolean {
  return h.future.length > 0;
}

/** Undo closes an open transaction first, so an unfinished drag is undone as one step. */
export function undo<T>(h: History<T>): History<T> {
  const e = end(h);
  if (e.past.length === 0) return e;
  const previous = e.past[e.past.length - 1];
  return { past: e.past.slice(0, -1), present: previous, future: [e.present, ...e.future], tx: null };
}

export function redo<T>(h: History<T>): History<T> {
  const e = end(h);
  if (e.future.length === 0) return e;
  const [next, ...rest] = e.future;
  return { past: pushPast(e.past, e.present), present: next, future: rest, tx: null };
}
