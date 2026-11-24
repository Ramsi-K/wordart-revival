import { useEffect, useRef } from 'react';
import { isTypingTarget, matchShortcut } from '../shortcuts';
import { useStudio } from '../state/StudioContext';
import { runAction } from './actions';
/** Window-level keyboard shortcuts (R14.3). Ignored while typing in a text field, except Escape. */
export function useShortcuts() {
  const studio = useStudio();
  const latest = useRef(studio);
  latest.current = studio;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const id = matchShortcut(e);
      if (!id) return;
      if (id !== 'escape' && (isTypingTarget(e.target) || latest.current.state.view.dialog !== null)) return;
      if (runAction(id, latest.current)) e.preventDefault();
      else if (id !== 'escape' && (e.ctrlKey || e.metaKey)) e.preventDefault(); // keep the browser's Save/Open out of it
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
