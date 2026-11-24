import { useRef } from 'react';
import type { PointerEvent, ReactNode } from 'react';
export type WindowPos = { x: number; y: number };
const MIN_VISIBLE = 60;
/** Keeps at least part of the title bar on screen. */
export function clampPos(p: WindowPos, viewport: { w: number; h: number }): WindowPos {
  return {
    x: Math.min(Math.max(p.x, MIN_VISIBLE - 200), Math.max(0, viewport.w - MIN_VISIBLE)),
    y: Math.min(Math.max(p.y, 0), Math.max(0, viewport.h - 30)),
  };
}
/** A small 98.css window with a draggable title bar and a close button (pinned pop-outs, Alphabet window). */
export function FloatingWindow({
  title, pos, onMove, onClose, children, className = '',
}: {
  title: string;
  pos: WindowPos;
  onMove: (p: WindowPos) => void;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const drag = useRef<{ px: number; py: number; start: WindowPos } | null>(null);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, start: pos };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    onMove(clampPos({ x: d.start.x + e.clientX - d.px, y: d.start.y + e.clientY - d.py }, { w: window.innerWidth, h: window.innerHeight }));
  };
  const up = () => {
    drag.current = null;
  };
  return (
    <div className={`window floating-window ${className}`} role="dialog" aria-label={title} style={{ left: pos.x, top: pos.y }}>
      <div className="title-bar" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="title-bar-text">{title}</div>
        <div className="title-bar-controls">
          <button type="button" aria-label="Close" onClick={onClose} />
        </div>
      </div>
      <div className="window-body">{children}</div>
    </div>
  );
}
