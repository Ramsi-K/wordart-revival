import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { StickerArt } from '../font/stickerSvg';
import { isDefaultSticker } from '../font/stickerStyle';
import type { FontModel } from '../../engine/types';
import { CHARSET } from '../../engine/charset';
import { useStudio } from '../state/StudioContext';
import { HANDLES, fitFontSize, moveBox, resizeBox } from './boxes';
import type { Box, Handle } from './boxes';
export const LINE_HEIGHT = 1.1;
type Drag = { kind: 'move' | Handle; px: number; py: number; start: Box };
type Props = { family: string | null; originalFamily: string | null; model: FontModel | null };
/** The text box: shows the live font, grows or shrinks the text to fill the box, moves and resizes (R6.3, R6.4). */
export function TextBox({ family, originalFamily, model }: Props) {
  const { state, dispatch } = useStudio();
  const doc = state.history.present;
  const { box, text, colors, sticker } = doc;
  const { tool, zoom, showOriginal } = state.view;
  const textRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [size, setSize] = useState(100);
  const [editing, setEditing] = useState(false);
  const canEdit = tool === 'text';
  const isEditing = editing && canEdit;
  // Any sticker style other than the plain one is drawn from the glyph outlines as SVG (R9a); while typing, the plain text shows.
  const art = model !== null && !isEditing && !isDefaultSticker(sticker);
  // Binary search the largest font size at which the wrapped text still fits the box.
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const fits = (s: number) => {
      el.style.fontSize = `${s}px`;
      return el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth;
    };
    const best = fitFontSize(fits);
    el.style.fontSize = `${best}px`;
    setSize(best);
  }, [text, box.w, box.h, family, isEditing]);
  const begin = (e: PointerEvent, kind: Drag['kind']) => {
    if (tool !== 'select' || e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { kind, px: e.clientX, py: e.clientY, start: box };
    dispatch({ type: 'begin' });
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.px) / zoom;
    const dy = (e.clientY - d.py) / zoom;
    const next = d.kind === 'move' ? moveBox(d.start, dx, dy) : resizeBox(d.start, d.kind, dx, dy);
    dispatch({ type: 'doc', change: { box: next }, mode: 'preview' });
  };
  const end = () => {
    if (!drag.current) return;
    drag.current = null;
    dispatch({ type: 'end' });
  };
  // The first time a character outside the set is typed, the status bar says which ones fonts can contain (R7.4).
  const warned = useRef(false);
  const warnOutsideSet = (value: string) => {
    if (warned.current || ![...value].some((ch) => ch !== ' ' && !CHARSET.includes(ch))) return;
    warned.current = true;
    dispatch({ type: 'view', change: { notice: `Characters: fonts can contain ${CHARSET.replace(/ /g, '')}.` } });
  };
  const commitText = (el: HTMLElement) => {
    setEditing(false);
    const next = (el.innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim();
    warnOutsideSet(next);
    if (next !== text) dispatch({ type: 'doc', change: { text: next } });
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Escape or Enter finishes editing; the text is one line that wraps to fit the box.
    if ((e.key === 'Escape' || e.key === 'Enter') && isEditing) {
      e.preventDefault();
      e.stopPropagation();
      commitText(e.currentTarget);
      e.currentTarget.blur();
    }
  };
  // Double-click the text with any tool to edit it, like WordArt's Edit Text: switch to the Text
  // tool, focus the text and select all of it so typing replaces it (Ramsi, Day 4).
  const [selectAllNext, setSelectAllNext] = useState(false);
  const startEditing = () => {
    if (tool !== 'text') dispatch({ type: 'view', change: { tool: 'text' } });
    setSelectAllNext(true);
  };
  useEffect(() => {
    const el = textRef.current;
    if (!selectAllNext || !canEdit || !el) return;
    setSelectAllNext(false);
    // The text may already have focus from the first click, so onFocus would not fire again.
    setEditing(true);
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }, [selectAllNext, canEdit]);
  const frame: CSSProperties = { left: box.x, top: box.y, width: box.w, height: box.h };
  const textStyle: CSSProperties = {
    fontSize: size,
    lineHeight: LINE_HEIGHT,
  };
  return (
    <div
      className={`textbox tool-${tool}`}
      style={frame}
      data-testid="textbox"
      onPointerDown={(e) => begin(e, 'move')}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onDoubleClick={startEditing}
    >
      {art && (
        <div className="textbox-art" data-testid="textbox-art">
          <StickerArt model={model} text={text} box={box} sticker={sticker} textColor={colors.text} />
        </div>
      )}
      {showOriginal && originalFamily && (
        <div
          className="textbox-text textbox-original"
          style={{ ...textStyle, fontFamily: `'${originalFamily}'` }}
          aria-hidden="true"
          data-testid="original-outline"
        >
          {text}
        </div>
      )}
      <div
        ref={textRef}
        className="textbox-text"
        style={{
          ...textStyle,
          fontFamily: family ? `'${family}', sans-serif` : 'sans-serif',
          color: colors.text,
          opacity: family && !art ? 1 : 0,
        }}
        contentEditable={isEditing || canEdit ? 'plaintext-only' : false}
        suppressContentEditableWarning
        spellCheck={false}
        role="textbox"
        aria-label="Preview text"
        tabIndex={canEdit ? 0 : -1}
        onFocus={() => canEdit && setEditing(true)}
        onBlur={(e) => isEditing && commitText(e.currentTarget)}
        onInput={(e) => warnOutsideSet(e.currentTarget.textContent ?? '')}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => canEdit && e.stopPropagation()}
      >
        {text}
      </div>
      {tool === 'select' &&
        HANDLES.map((h) => (
          <div
            key={h}
            className={`handle handle-${h}`}
            data-handle={h}
            onPointerDown={(e) => begin(e, h)}
          />
        ))}
    </div>
  );
}
