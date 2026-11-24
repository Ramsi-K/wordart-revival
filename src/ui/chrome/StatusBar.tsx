import { useStudio } from '../state/StudioContext';
export const DEFAULT_HINT = 'Style an alphabet. Download a real font.';
/** Status bar (R13.1): the hint under the pointer, else the last file notice, else `fallback`, else the default line. */
export function StatusBar({ fallback }: { fallback?: string }) {
  const { state } = useStudio();
  if (!state.view.statusBar) return null;
  return (
    <div className="status-bar" role="status">
      <p className="status-bar-field">{state.view.hover ?? state.view.notice ?? fallback ?? DEFAULT_HINT}</p>
    </div>
  );
}
/** Props that make an element show `hint` in the status bar while hovered or focused. */
export function useHint(hint: string) {
  const { dispatch } = useStudio();
  const set = (h: string | null) => dispatch({ type: 'view', change: { hover: h } });
  return {
    onMouseEnter: () => set(hint),
    onMouseLeave: () => set(null),
    onFocus: () => set(hint),
    onBlur: () => set(null),
  };
}
