import { useMemo } from 'react';
import { GROUP_IDS, applyBase, capHeight, highlightEdges, measureZones, tagModel } from '../../engine/style';
import type { Zones } from '../../engine/style';
import type { GroupId } from '../../engine/style';
import type { GlyphModel, FontModel } from '../../engine/types';
import { DockPanel } from '../chrome/DockPanel';
import { ALPHABET_TABS, appliedModel } from '../font/useEditedFont';
import { useStarter } from '../font/useStarter';
import { useStudio } from '../state/StudioContext';
import { DEFAULT_BACKGROUND } from '../state/studio';
import type { AlphabetTab } from '../state/studio';
export const EDGE_COLOUR = '#ff3030';
export function glyphPath(g: GlyphModel): string {
  let d = '';
  for (const c of g.contours) {
    d += `M${c.start.x} ${c.start.y}`;
    for (const s of c.segments) {
      d += s.kind === 'line' ? `L${s.to.x} ${s.to.y}` : `C${s.c1.x} ${s.c1.y} ${s.c2.x} ${s.c2.y} ${s.to.x} ${s.to.y}`;
    }
    d += 'Z';
  }
  return d;
}
const isGroup = (g: string | null): g is GroupId => g !== null && (GROUP_IDS as readonly string[]).includes(g);
const TAB_LABELS: { id: AlphabetTab; label: string }[] = [
  { id: 'ABC', label: 'ABC' },
  { id: 'abc', label: 'abc' },
  { id: 'symbols', label: '123 & symbols' },
];
function Letter({ glyph, base, edges, model, fill, zones }: { glyph: GlyphModel; base: GlyphModel | undefined; edges: GroupId | null; model: FontModel; fill: string; zones: Zones | null }) {
  const { ascender, descender, unitsPerEm } = model.metrics;
  const pad = unitsPerEm * 0.1;
  const w = glyph.advanceWidth;
  const viewBox = `${-pad} ${-(ascender + pad)} ${w + 2 * pad} ${ascender - descender + 2 * pad}`;
  return (
    <svg className="alphabet-letter" viewBox={viewBox} role="img" aria-label={glyph.char} data-char={glyph.char}>
      <g transform="scale(1 -1)">
        <path d={glyphPath(glyph)} fill={fill} fillRule="nonzero" />
        {edges && base && zones &&
          highlightEdges(base, edges, zones).map((e, i) => (
            <path key={i} className="alphabet-edge" d={e.d} fill="none" stroke={EDGE_COLOUR} strokeOpacity={e.w}
              strokeWidth={unitsPerEm / 60} strokeLinecap="round" />
          ))}
      </g>
    </svg>
  );
}
/** Docked panel with three tabs (ABC, abc, 123 & symbols) in the current style and text colour (R7), bottom of the side column. */
export function AlphabetWindow() {
  const { state, dispatch } = useStudio();
  const { alphabet, edgeGroup } = state.view;
  const { starter: starterId, style, colors } = state.history.present;
  const { starter } = useStarter(starterId);
  const edited = useMemo(() => (starter ? appliedModel(starter.model, style, ALPHABET_TABS[alphabet.tab]) : null), [starter, style, alphabet.tab]);
  const group = isGroup(edgeGroup) ? edgeGroup : null;
  // Base stage output: the edges to highlight are those of the letter as the thickness stage sees it.
  const baseModel = useMemo(
    () => (starter && group ? applyBase(tagModel(starter.model), style.base, { cap: capHeight(starter.model), zones: measureZones(starter.model), scale: starter.model.metrics.unitsPerEm / 1000 }) : null),
    [starter, group, style.base],
  );
  // Zones of the Base output, as the thickness stage measures them.
  const baseZones = useMemo(() => (baseModel ? measureZones(baseModel) : null), [baseModel]);
  if (!alphabet.open) return null;
  const set = (change: Partial<typeof alphabet>) => dispatch({ type: 'view', change: { alphabet: { ...alphabet, ...change } } });
  return (
    <DockPanel title="Alphabet" className="alphabet-window" onClose={() => set({ open: false })}>
      <menu role="tablist" className="alphabet-tabs" aria-label="Alphabet tabs">
        {TAB_LABELS.map((t) => (
          <li key={t.id} role="tab" aria-selected={alphabet.tab === t.id} tabIndex={0}
            onClick={() => set({ tab: t.id })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                set({ tab: t.id });
              }
            }}>
            <a>{t.label}</a>
          </li>
        ))}
      </menu>
      <div className="alphabet-grid" style={{ background: colors.background ?? DEFAULT_BACKGROUND }}>
        {edited &&
          [...ALPHABET_TABS[alphabet.tab]].map((ch) => {
            const glyph = edited.glyphs.find((g) => g.char === ch);
            if (!glyph) return null;
            return (
              <Letter key={ch} glyph={glyph} model={edited} fill={colors.text}
                base={baseModel?.glyphs.find((g) => g.char === ch)} edges={group} zones={baseZones} />
            );
          })}
      </div>
    </DockPanel>
  );
}
