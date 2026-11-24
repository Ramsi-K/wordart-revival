import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ENVELOPE_CHOICES, HOLE_CHOICES } from '../controls/effectGroups';
import type { Choice } from '../controls/effectGroups';
import { ShapePicture } from '../controls/shapePictures';
import { useStudio } from '../state/StudioContext';
import type { Tool } from '../state/studio';
import { runAction } from './actions';
import { useHint } from './StatusBar';

const TOOL_ICONS: Record<Tool, ReactNode> = {
  select: <path d="M4 2v15l4-4 3 6 2.5-1.2-3-5.8H16z" fill="#fff" />,
  text: <text x="11" y="17" textAnchor="middle" fontSize="16" fontWeight="bold" fontFamily="Arial, sans-serif" fill="#000" stroke="none">A</text>,
  hand: <path d="M7 11V5.5a1.2 1.2 0 012.4 0V10V4a1.2 1.2 0 012.4 0v6V5a1.2 1.2 0 012.4 0v6V8a1.2 1.2 0 012.4 0v6c0 3-2 5-5 5s-4-1-6-4l-1.5-3a1.2 1.2 0 012-1.3z" fill="#fff" />,
  zoom: (
    <>
      <circle cx="9" cy="9" r="5.5" fill="#fff" />
      <path d="M13 13l6 6" strokeWidth="2.5" />
    </>
  ),
  fill: (
    <>
      <path d="M3 10l6-6 8 8-6 6z" fill="#fff" />
      <path d="M3 10h14" />
      <path d="M17 12c1.5 2 2.5 3.5 2.5 4.5a1.3 1.3 0 01-2.6 0c0-1 .1-2.5.1-4.5z" fill="#000" />
    </>
  ),
};

const TOOLS: { id: Tool; label: string; hint: string }[] = [
  { id: 'select', label: 'Select', hint: 'Select: move and resize the text box.' },
  { id: 'text', label: 'Text', hint: 'Text: click the text box and type your own words.' },
  { id: 'hand', label: 'Hand', hint: 'Hand: drag to move the canvas around.' },
  { id: 'zoom', label: 'Zoom', hint: 'Zoom: click to zoom in, Shift+click to zoom out.' },
  { id: 'fill', label: 'Fill', hint: 'Fill: click the letters or the background to pour a colour. Right click pours the second colour.' },
];

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" stroke="#000" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
      {children}
    </svg>
  );
}

function ToolButton({ tool }: { tool: (typeof TOOLS)[number] }) {
  const studio = useStudio();
  const hint = useHint(tool.hint);
  return (
    <button
      type="button"
      className="tool-button toolbox-button"
      aria-label={tool.label}
      aria-pressed={studio.state.view.tool === tool.id}
      title={tool.hint}
      data-action={`tool.${tool.id}`}
      onClick={() => studio.dispatch({ type: 'view', change: { tool: tool.id } })}
      {...hint}
    >
      <Icon>{TOOL_ICONS[tool.id]}</Icon>
    </button>
  );
}

type Kind = 'envelope' | 'hole';
const KINDS: Record<Kind, { label: string; hint: string; path: 'envelope' | 'hole'; choices: readonly Choice[]; face: string[] }> = {
  envelope: {
    label: 'Shapes', hint: 'Shapes: pour the letters into a shape, such as a circle or a heart.',
    path: 'envelope', choices: ENVELOPE_CHOICES, face: ['circle', 'triangle', 'diamond', 'heart'],
  },
  hole: {
    label: 'Holes', hint: 'Holes: change the holes inside letters such as A, B and O.',
    path: 'hole', choices: HOLE_CHOICES, face: ['circle', 'square', 'star', 'heart'],
  },
};

/** One button showing a small grid of shapes, like Paint's shape tool. It opens a grid of choices (R5.1). */
function ShapeDropdown({ kind }: { kind: Kind }) {
  const studio = useStudio();
  const cfg = KINDS[kind];
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const hint = useHint(cfg.hint);
  const current = studio.state.history.present.style.base[cfg.path];
  useEffect(() => {
    if (!open) return;
    const onDown = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const choose = (id: string) => {
    const { style } = studio.state.history.present;
    studio.dispatch({ type: 'doc', change: { style: { ...style, base: { ...style.base, [cfg.path]: id } } } });
    setOpen(false);
  };
  return (
    <div className={`toolbox-slot${open ? ' open' : ''}`} ref={ref}>
      <button
        type="button"
        className="tool-button toolbox-button"
        aria-label={cfg.label}
        aria-pressed={open}
        aria-haspopup="true"
        aria-expanded={open}
        title={cfg.hint}
        data-action={`tool.${kind}`}
        onClick={() => setOpen(!open)}
        {...hint}
      >
        <span className="shape-face" aria-hidden="true">
          {cfg.face.map((id) => (
            <ShapePicture key={id} kind={kind} id={id} />
          ))}
        </span>
      </button>
      {open && (
        <div className="toolbox-dropdown" role="group" aria-label={`${cfg.label} choices`}>
          {cfg.choices.map((c) => (
            <button
              key={c.id}
              type="button"
              className="tool-button"
              aria-label={c.label}
              aria-pressed={current === c.id}
              title={c.label}
              onClick={() => choose(c.id)}
              onMouseEnter={() => studio.dispatch({ type: 'view', change: { hover: `${cfg.label}: ${c.label}` } })}
              onMouseLeave={() => studio.dispatch({ type: 'view', change: { hover: null } })}
            >
              <ShapePicture kind={kind} id={c.id} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The left toolbox (R5): Select, Text, Hand, Zoom, Fill, Shapes, Holes and Surprise me. */
export function Toolbox() {
  const studio = useStudio();
  const hint = useHint('Surprise me: try a random look.');
  return (
    <div className="toolbox" role="toolbar" aria-label="Toolbox tools" aria-orientation="vertical">
      {TOOLS.map((t) => (
        <ToolButton key={t.id} tool={t} />
      ))}
      <ShapeDropdown kind="envelope" />
      <ShapeDropdown kind="hole" />
      <button
        type="button"
        className="tool-button toolbox-button"
        aria-label="Surprise me"
        title="Surprise me: try a random look."
        data-action="toolbox.surprise"
        onClick={() => runAction('effects.surprise', studio)}
        {...hint}
      >
        <span aria-hidden="true">🎲</span>
      </button>
    </div>
  );
}
