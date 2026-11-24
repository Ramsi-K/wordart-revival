import { useEffect, useRef } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { parseDocJson } from '../state/persist';
import { useStudio } from '../state/StudioContext';
import { ACTIONS, isEnabled, messageDialog, runAction } from './actions';
import { useHint } from './StatusBar';

// Small 16 x 16 icons drawn here (no Microsoft assets).
const ICONS: Record<string, ReactNode> = {
  'file.new': <path d="M3 1h7l3 3v11H3z M10 1v3h3" fill="#fff" stroke="#000" />,
  'file.open': (
    <>
      <path d="M1 4h5l1 1h6v9H1z" fill="#ffd966" stroke="#000" />
      <path d="M1 14l2-6h12l-2 6z" fill="#e6b422" stroke="#000" />
    </>
  ),
  'file.save': (
    <>
      <path d="M1.5 1.5h12l1 1v12h-13z" fill="#000080" stroke="#000" />
      <rect x="4" y="2" width="8" height="5" fill="#fff" />
      <rect x="4" y="10" width="8" height="4" fill="#c0c0c0" />
    </>
  ),
  'edit.undo': <path d="M6 3L2 7l4 4 M2 7h8a4 4 0 010 8H7" fill="none" stroke="#000" strokeWidth="1.6" />,
  'edit.redo': <path d="M10 3l4 4-4 4 M14 7H6a4 4 0 000 8h3" fill="none" stroke="#000" strokeWidth="1.6" />,
  'file.download': (
    <>
      <path d="M8 1v9 M4 6l4 4 4-4" fill="none" stroke="#000080" strokeWidth="1.8" />
      <path d="M1.5 11v3.5h13V11" fill="none" stroke="#000" />
    </>
  ),
};

/** The File toolbar row (R3.1): same actions as the File and Edit menu items. */
// Download font lives only in the big buttons at the bottom (Ramsi, Day 4).
export const FILE_TOOLBAR = ['file.new', 'file.open', 'file.save', 'edit.undo', 'edit.redo'] as const;

function ToolButton({ action }: { action: string }) {
  const studio = useStudio();
  const def = ACTIONS.get(action)!;
  const label = def.label.replace(/…$/, '');
  const hint = useHint(def.hint);
  return (
    <button
      type="button"
      className="tool-button"
      aria-label={label}
      title={`${label}: ${def.hint}`}
      data-action={action}
      disabled={!isEnabled(action, studio.state)}
      onClick={() => runAction(action, studio)}
      {...hint}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        {ICONS[action]}
      </svg>
    </button>
  );
}

export function FileToolbar() {
  return (
    <div className="studio-toolbar" role="toolbar" aria-label="File toolbar">
      {FILE_TOOLBAR.map((a) => (
        <span key={a} className="file-tool">
          {a === 'edit.undo' && <span className="toolbar-separator" role="separator" aria-orientation="vertical" />}
          <ToolButton action={a} />
        </span>
      ))}
      <span className="toolbar-separator" role="separator" aria-orientation="vertical" />
      {/* The canvas puts its zoom controls here (Ramsi, Day 4). */}
      <span id="viewbar-slot" className="viewbar-slot" />
    </div>
  );
}

/**
 * Hidden file picker for Open style (R11.2). File → Open bumps `view.openTick`; this opens the
 * picker, reads the file with `parseDocJson` (which uses `readStyle`) and loads it as one undo step.
 */
export function OpenStyleInput() {
  const { state, dispatch } = useStudio();
  const input = useRef<HTMLInputElement>(null);
  const tick = state.view.openTick;
  useEffect(() => {
    if (tick > 0) input.current?.click();
  }, [tick]);
  const onChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = ''; // the same file can be opened again
    if (!file) return;
    const r = parseDocJson(await file.text());
    if (!r.ok) {
      dispatch({ type: 'view', change: { dialog: messageDialog('error', `${file.name} could not be opened. ${r.error}`) } });
      return;
    }
    dispatch({ type: 'replaceDoc', doc: r.doc });
    const fileName = file.name.replace(/\.json$/i, '') || state.view.fileName;
    dispatch({
      type: 'view',
      change: {
        fileName,
        notice: `Opened ${file.name}`,
        dialog: r.warnings.length > 0 ? messageDialog('warning', `${file.name} opened with changes: ${r.warnings.join(' ')}`) : null,
      },
    });
  };
  return (
    <input
      ref={input}
      type="file"
      accept=".json,application/json"
      hidden
      data-testid="open-style-input"
      aria-label="Open style file"
      onChange={onChange}
    />
  );
}
