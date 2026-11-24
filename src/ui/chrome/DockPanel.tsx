import type { ReactNode } from 'react';
/**
 * A 98.css window docked in the side column next to the canvas (Ramsi, Day 4: no free-floating
 * panels). Same look as a FloatingWindow, but it stays in place, so it has no drag handle.
 */
export function DockPanel({
  title, onClose, children, className = '',
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`window dock-panel ${className}`} aria-label={title}>
      <div className="title-bar">
        <div className="title-bar-text">{title}</div>
        {onClose && (
          <div className="title-bar-controls">
            <button type="button" aria-label="Close" onClick={onClose} />
          </div>
        )}
      </div>
      <div className="window-body">{children}</div>
    </section>
  );
}
