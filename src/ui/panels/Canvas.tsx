import { useEffect, useLayoutEffect, useRef } from 'react';
import type { PointerEvent } from 'react';
import { useEditedFont } from '../font/useEditedFont';
import { useStudio } from '../state/StudioContext';
import { CANVAS_SIZE } from '../state/studio';
import { clampZoom, fitZoom, stepZoom, zoomPan } from './boxes';
import { TextBox } from './TextBox';
export const CAPTION = 'YOUR LETTERS. YOUR FONT.';
/** Canvas area: the cream canvas, text box, caption, zoom and pan (R6). */
export function Canvas() {
  const { state, dispatch } = useStudio();
  const { starter, style, box } = state.history.present;
  const { tool, zoom, pan, showOriginal, fitTick } = state.view;
  const { family, originalFamily } = useEditedFont(starter, style);
  const viewport = useRef<HTMLDivElement>(null);
  const handDrag = useRef<{ x: number; y: number; pan: { x: number; y: number } } | null>(null);
  const setZoom = (to: number, pointer?: { x: number; y: number }) => {
    const z = clampZoom(to);
    const p = pointer ?? { x: (viewport.current?.clientWidth ?? 0) / 2, y: (viewport.current?.clientHeight ?? 0) / 2 };
    dispatch({ type: 'view', change: { zoom: z, pan: zoomPan(pan, p, zoom, z) } });
  };
  const fit = () => {
    const v = viewport.current;
    dispatch({ type: 'view', change: { zoom: v ? fitZoom(v.clientWidth, v.clientHeight) : 1, pan: { x: 0, y: 0 } } });
  };
  // Pan state drives the scroll position; scroll bars write back to the pan state.
  useLayoutEffect(() => {
    const v = viewport.current;
    if (!v) return;
    if (v.scrollLeft !== pan.x) v.scrollLeft = pan.x;
    if (v.scrollTop !== pan.y) v.scrollTop = pan.y;
  }, [pan.x, pan.y, zoom]);
  // Fit the canvas once the viewport has a size.
  useEffect(() => {
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // View → Fit canvas (menu or shortcut) asks for a refit by bumping fitTick.
  useEffect(() => {
    if (fitTick > 0) fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitTick]);

  const onScroll = () => {
    const v = viewport.current;
    if (v && (v.scrollLeft !== pan.x || v.scrollTop !== pan.y)) {
      dispatch({ type: 'view', change: { pan: { x: v.scrollLeft, y: v.scrollTop } } });
    }
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (tool === 'hand') {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      handDrag.current = { x: e.clientX, y: e.clientY, pan };
    } else if (tool === 'zoom') {
      const r = e.currentTarget.getBoundingClientRect();
      setZoom(stepZoom(zoom, e.shiftKey ? -1 : 1), { x: e.clientX - r.left, y: e.clientY - r.top });
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = handDrag.current;
    if (!d) return;
    dispatch({
      type: 'view',
      change: { pan: { x: Math.max(0, d.pan.x - (e.clientX - d.x)), y: Math.max(0, d.pan.y - (e.clientY - d.y)) } },
    });
  };
  const onPointerUp = () => {
    handDrag.current = null;
  };
  const captionTop = Math.min(box.y + box.h + 8, CANVAS_SIZE.h - 32);
  return (
    <div className="canvas-area">
      <div className="canvas-viewbar" role="toolbar" aria-label="View">
        <button type="button" aria-label="Zoom out" onClick={() => setZoom(stepZoom(zoom, -1))}>
          −
        </button>
        <span className="canvas-zoom" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <button type="button" aria-label="Zoom in" onClick={() => setZoom(stepZoom(zoom, 1))}>
          +
        </button>
        <button type="button" onClick={fit}>
          Fit canvas
        </button>
        <input
          type="checkbox"
          id="show-original"
          checked={showOriginal}
          onChange={(e) => dispatch({ type: 'view', change: { showOriginal: e.target.checked } })}
        />
        <label htmlFor="show-original">Show original outline</label>
      </div>
      <div
        ref={viewport}
        className={`canvas-viewport tool-${tool}`}
        data-testid="canvas-viewport"
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="canvas-sizer" style={{ width: CANVAS_SIZE.w * zoom, height: CANVAS_SIZE.h * zoom }}>
          <div
            className="canvas-stage"
            style={{ width: CANVAS_SIZE.w, height: CANVAS_SIZE.h, transform: `scale(${zoom})` }}
            data-testid="canvas-stage"
          >
            <TextBox family={family} originalFamily={originalFamily} />
            <div
              className="canvas-caption"
              style={{ left: box.x, top: captionTop, width: box.w, color: '#555' }}
            >
              {CAPTION}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
