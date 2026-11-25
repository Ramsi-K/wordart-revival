import { useEffect, useMemo, useState } from 'react';
import { CAPITALS, DIGITS, LOWERCASE, SYMBOLS } from '../../engine/charset';
import type { AlphabetTab } from '../state/studio';
import { exportFont } from '../../engine/export';
import type { FontModel, GlyphModel } from '../../engine/types';
import { STARTER_FONTS } from '../../fonts/catalog';
import { applyStyle, fitMetrics, isDefaultStyle, zonesFor } from '../../engine/style';
import type { Style } from '../../engine/style';
import { useStarter } from './useStarter';
export const EXPORT_DEBOUNCE_MS = 80;
let counter = 0;
let cache: { model: FontModel; style: Style; glyphs: Map<string, GlyphModel> } | null = null;
/**
 * The edited model for just `chars` (plus space). One glyph per character is kept for the current
 * starter and style, so the canvas and the Alphabet window share the work and switching tabs only
 * builds the characters not seen yet (spec 6 R6.2). Glyphs equal those of a full applyStyle.
 */
export function appliedModel(model: FontModel, style: Style, chars: string): FontModel {
  if (isDefaultStyle(style)) return model;
  if (!cache || cache.model !== model || cache.style !== style) cache = { model, style, glyphs: new Map() };
  const have = cache.glyphs;
  const missing = [...new Set(chars)].filter((ch) => !have.has(ch) && model.glyphs.some((g) => g.char === ch)).join('');
  if (missing !== '' || !have.has(' ')) {
    const part = applyStyle(model, style, { chars: missing, zones: zonesFor(model, style.base) });
    for (const g of part.glyphs) have.set(g.char, g);
  }
  const wanted = new Set(chars + ' ');
  const glyphs = model.glyphs.filter((g) => wanted.has(g.char)).map((g) => have.get(g.char) ?? g);
  return fitMetrics({ ...model, glyphs }, model.metrics);
}
/** The characters of each Alphabet tab, in display order. */
export const ALPHABET_TABS: Record<AlphabetTab, string> = { ABC: CAPITALS, abc: LOWERCASE, symbols: DIGITS + SYMBOLS };
/** Characters the Studio needs: the canvas text plus the open Alphabet tab. */
export function canvasChars(text: string, alphabetOpen: boolean, tab: AlphabetTab = 'ABC'): string {
  return [...new Set(text + (alphabetOpen ? ALPHABET_TABS[tab] : ''))].join('');
}
export type EditedFont = {
  /** The edited model (SVG paths for the Alphabet window), or null while the starter loads. */
  model: FontModel | null;
  /** CSS family of the live font built from `model`. The previous one stays until the next is ready. */
  family: string | null;
  /** CSS family of the unchanged starter, for "Show original outline". */
  originalFamily: string | null;
  error: string | null;
};
/** Add `bytes` as a FontFace. Returns the family, or null where FontFace does not exist (tests). */
async function addFace(family: string, bytes: ArrayBuffer): Promise<FontFace | null> {
  if (typeof FontFace === 'undefined') return null;
  const face = new FontFace(family, bytes);
  await face.load();
  document.fonts.add(face);
  return face;
}
/**
 * The edited font for the current style (design: Live font), built for `chars` only. The glyphs are
 * rebuilt on every style change; the `.otf` export and FontFace load are debounced (animation frame plus 80 ms).
 */
export function useEditedFont(starterId: string, style: Style, chars: string): EditedFont {
  const { starter, error } = useStarter(starterId);
  const model = useMemo(() => (starter ? appliedModel(starter.model, style, chars) : null), [starter, style, chars]);
  const [live, setLive] = useState<{ family: string | null; face: FontFace | null }>({ family: null, face: null });
  const [original, setOriginal] = useState<string | null>(null);
  useEffect(() => {
    if (!starter) return;
    let live = true;
    const family = `WROriginal${++counter}`;
    let face: FontFace | null = null;
    addFace(family, starter.bytes.slice(0)).then(
      (f) => {
        face = f;
        if (!live) {
          if (f) document.fonts.delete(f);
          return;
        }
        if (f) setOriginal(family);
      },
      () => undefined,
    );
    return () => {
      live = false;
      if (face) document.fonts.delete(face);
    };
  }, [starter]);
  useEffect(() => {
    if (!starter || !model) return;
    const info = STARTER_FONTS.find((s) => s.id === starterId);
    if (!info) return;
    let cancelled = false;
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      const family = `WRLive${++counter}`;
      let bytes: ArrayBuffer;
      try {
        bytes = exportFont(model, { familyName: family, postScriptName: family }, info);
      } catch {
        return;
      }
      addFace(family, bytes).then(
        (face) => {
          if (cancelled) {
            if (face) document.fonts.delete(face);
            return;
          }
          if (!face) return;
          setLive((prev) => {
            if (prev.face) document.fonts.delete(prev.face);
            return { family, face };
          });
        },
        () => undefined,
      );
    };
    const schedule = () => {
      timer = setTimeout(run, EXPORT_DEBOUNCE_MS);
    };
    if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(schedule);
    else schedule();
    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
    };
  }, [starter, model, starterId]);
  return { model, family: live.family, originalFamily: original, error };
}
