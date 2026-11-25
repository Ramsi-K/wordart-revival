import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PointerEvent } from 'react';
import { letterAt } from '../font/sticker';
import { canvasChars, useEditedFont } from '../font/useEditedFont';
import { useStudio } from '../state/StudioContext';
import { CANVAS_SIZE, DEFAULT_BACKGROUND } from '../state/studio';
import { clampZoom, fitZoom, stepZoom, zoomPan } from './boxes';
import { TextBox } from './TextBox';
/** Canvas area: the cream canvas, text box, zoom and pan (R6). */
export function Canvas() {
  const { state, dispatch } = useStudio();
  const { starter, style, box, text, colors, sticker } = state.history.present;
  const { tool, zoom, pan, showOriginal, fitTick } = state.view;
  // The zoom controls render in the File toolbar row when it is on screen, else above the canvas.
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById('viewbar-slot')), []);
  // Only the characters on screen are built: the canvas text plus the open Alphabet tab (R6.2).
  const chars = useMemo(() => canvasChars(text, state.view.alphabet.open, state.view.alphabet.tab), [text, state.view.alphabet.open, state.view.alphabet.tab]);
  const { model, family, originalFamily } = useEditedFont(starter, style, chars);
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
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
  // Fill tool (R8.3): the letters take the text colour, the rest of the canvas the background colour.
  // Letters are hit-tested with the edited glyph outlines; the box bounds stand in while they load.
  const pour = (e: PointerEvent<HTMLDivElement>) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return;
    const x = (e.clientX - r.left) / zoom;
    const y = (e.clientY - r.top) / zoom;
    if (x < 0 || y < 0 || x > CANVAS_SIZE.w || y > CANVAS_SIZE.h) return;
    const bx = x - box.x, by = y - box.y;
    const inBox = bx >= 0 && by >= 0 && bx <= box.w && by <= box.h;
    const onLetters = inBox && (model ? letterAt(model, text, box, bx, by, sticker.shape) : true);
    const colour = e.button === 2 ? colors.secondary : colors.primary;
    const next = onLetters ? { ...colors, text: colour } : { ...colors, background: colour };
    // Pouring on the letters makes the fill solid in that colour (R9a.7).
    const solid = onLetters && sticker.fill.kind !== 'solid' ? { ...sticker, fill: { ...sticker.fill, kind: 'solid' as const } } : sticker;
    if (next.text !== colors.text || next.background !== colors.background || solid !== sticker) {
      dispatch({ type: 'doc', change: { colors: next, sticker: solid } });
    }
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (tool === 'fill') {
      if (e.button === 0 || e.button === 2) pour(e);
      return;
    }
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
  const viewbar = (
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
  );
  return (
    <div className="canvas-area">
      {slot ? createPortal(viewbar, slot) : viewbar}
      <div
        ref={viewport}
        className={`canvas-viewport tool-${tool}`}
        data-testid="canvas-viewport"
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onContextMenu={(e) => tool === 'fill' && e.preventDefault()}
      >
        <div className="canvas-sizer" style={{ width: CANVAS_SIZE.w * zoom, height: CANVAS_SIZE.h * zoom }}>
          <div
            ref={stage}
            className="canvas-stage"
            style={{
              width: CANVAS_SIZE.w, height: CANVAS_SIZE.h, transform: `scale(${zoom})`,
              background: colors.background ?? DEFAULT_BACKGROUND,
            }}
            data-testid="canvas-stage"
            data-letters={model ? 'outlines' : 'box'}
          >
            <TextBox family={family} originalFamily={originalFamily} model={model} />
          </div>
        </div>
      </div>
    </div>
  );
}
