import { useEffect, useReducer } from 'react';
import { EFFECT_GROUPS, isGroupActive } from '../controls/effectGroups';
import { STICKER_GROUPS } from '../controls/stickerGroups';
import { StickerArt } from '../font/stickerSvg';
import { DEFAULT_STICKER } from '../font/stickerStyle';
import type { EffectGroup } from '../controls/effectGroups';
import { cachedIcon, computeIconsLazily } from '../font/icons';
import { useStarter } from '../font/useStarter';
import { STARTER_FONTS } from '../../fonts/catalog';
import { useStudio } from '../state/StudioContext';
import { isEnabled, runAction, togglePopout } from './actions';
import { Popout } from './Popout';
import { useHint } from './StatusBar';
function EffectIcon({ group, starter }: { group: EffectGroup; starter: string }) {
  const art = cachedIcon(starter, group.id);
  if (!art) {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <text x="12" y="19" textAnchor="middle" fontSize="18" fontWeight="bold" fontFamily="Arial, sans-serif" fill="#808080">A</text>
      </svg>
    );
  }
  return (
    <svg width="24" height="24" viewBox={art.viewBox} aria-hidden="true">
      <g transform="scale(1 -1)">
        <path d={art.d} fill="#000" fillRule="nonzero" />
      </g>
    </svg>
  );
}
/** Icon of a sticker group: the letters "AB" with only that sticker effect on, in the current starter font. */
function StickerIcon({ group, starter }: { group: EffectGroup; starter: string }) {
  const { starter: loaded } = useStarter(starter);
  if (!loaded || !group.stickerDemo) return <EffectIcon group={group} starter={starter} />;
  return (
    <span className="sticker-icon" aria-hidden="true">
      <StickerArt model={loaded.model} text="AB" box={{ w: 72, h: 48 }} margin={8} sticker={group.stickerDemo(DEFAULT_STICKER)} textColor="#000000" />
    </span>
  );
}
function EffectButton({ group }: { group: EffectGroup }) {
  const studio = useStudio();
  const { state } = studio;
  const starter = state.history.present.starter;
  const hint = useHint(`${group.label}: ${group.hint}`);
  const open = state.view.openPopout === group.id;
  const pinned = state.view.pinned.some((p) => p.id === group.id);
  const on = isGroupActive(group, state.history.present.style, state.history.present.sticker);
  return (
    <div className={`effect-slot${open ? ' open' : ''}`} data-group={group.id} data-sticker={group.stickerDemo ? 'true' : undefined}>
      <button
        type="button"
        className="tool-button effect-button"
        aria-label={group.label}
        aria-pressed={open || pinned}
        aria-haspopup="true"
        aria-expanded={open}
        title={`${group.label}: ${group.hint}`}
        data-action={`effects.${group.id}`}
        onClick={() => togglePopout(studio, group.id)}
        {...hint}
      >
        {group.stickerDemo ? <StickerIcon group={group} starter={starter} /> : <EffectIcon group={group} starter={starter} />}
        {on && <span className="effect-dot" role="img" aria-label="in use" />}
      </button>
      {open && <Popout group={group} />}
    </div>
  );
}
/** Hook shared by both effect rows: lazy icons, and a click outside the open pop-out closes it (R4.3). */
function useEffectRow() {
  const studio = useStudio();
  const { state } = studio;
  const { starter } = useStarter(state.history.present.starter);
  const [, bump] = useReducer((n: number) => n + 1, 0);
  // Icons are computed lazily in idle time, per starter font (R15.2).
  useEffect(() => (starter ? computeIconsLazily(starter.model, bump) : undefined), [starter]);
  // A click outside the open pop-out closes it (R4.3). Clicking another icon opens that one instead.
  const open = state.view.openPopout;
  const dispatch = studio.dispatch;
  useEffect(() => {
    if (open === null) return;
    const onDown = (e: Event) => {
      const t = e.target as Element | null;
      // The menu bar counts as inside, so Edit → Reset selected effect still has its pop-out. So does the palette, which gives colours to the pop-out's swatches.
      if (t?.closest?.('.effect-slot.open, .studio-menubar, .palette')) return;
      dispatch({ type: 'view', change: { openPopout: null } });
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, dispatch]);
  return studio;
}
function SurpriseButton({ action, label, hint: text }: { action: string; label: string; hint: string }) {
  const studio = useStudio();
  const hint = useHint(`${label}: ${text}`);
  return (
    <button
      type="button"
      className="tool-button surprise-button"
      aria-label={label}
      title={`${label}: ${text}`}
      data-action={action}
      onClick={() => runAction(action, studio)}
      {...hint}
    >
      {/* A drawn dice: the pixel UI font cannot show the emoji (it came out as a black blob). */}
      <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3" fill="#fff" stroke="#000" strokeWidth="1.5" />
        {[[8, 8], [16, 8], [12, 12], [8, 16], [16, 16]].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.8" fill="#000" />
        ))}
      </svg>
    </button>
  );
}
/** Reset WordArt (Ramsi, Day 4): back to plain text in one undo step; the font and colours stay. */
function ResetWordArtButton() {
  const studio = useStudio();
  const hint = useHint('Reset WordArt: remove all WordArt styling. The font stays.');
  return (
    <button
      type="button"
      className="tool-button surprise-button"
      aria-label="Reset WordArt"
      title="Reset WordArt: remove all WordArt styling. The font stays."
      data-action="sticker.reset"
      disabled={!isEnabled('sticker.reset', studio.state)}
      onClick={() => runAction('sticker.reset', studio)}
      {...hint}
    >
      {/* A plain "A" with a curved reset arrow. */}
      <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
        <text x="10" y="18" textAnchor="middle" fontSize="15" fontWeight="bold" fontFamily="Arial, sans-serif" fill="#000">A</text>
        <path d="M17.5 5.5a6 6 0 1 1-2-1.6" fill="none" stroke="#000080" strokeWidth="1.8" strokeLinecap="round" transform="translate(1 1) scale(0.9)" />
        <path d="M14 2.5l3 1.5-1.8 2.8" fill="none" stroke="#000080" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
/** Font row (Ramsi, Day 4): starter font, every letter effect, and Surprise font. All of it goes into the .otf. */
export function EffectsToolbar() {
  const studio = useEffectRow();
  const starter = studio.state.history.present.starter;
  return (
    <div className="studio-toolbar effects-toolbar" role="toolbar" aria-label="Font toolbar">
      <span className="toolbar-label">Font</span>
      <select
        className="starter-select"
        aria-label="Starter font"
        value={starter}
        onChange={(e) => studio.dispatch({ type: 'doc', change: { starter: e.target.value } })}
      >
        {STARTER_FONTS.map((f) => (
          <option key={f.id} value={f.id}>{f.displayName}</option>
        ))}
      </select>
      {EFFECT_GROUPS.map((g) => (
        <EffectButton key={g.id} group={g} />
      ))}
      <SurpriseButton action="effects.surprise" label="Surprise font" hint="random letter shapes, the WordArt styling stays." />
    </div>
  );
}
/** Sticker row (Ramsi, Day 4): the WordArt styling, and Surprise WordArt. None of it goes into the font. */
export function StickerToolbar() {
  useEffectRow();
  return (
    <div className="studio-toolbar effects-toolbar sticker-toolbar" role="toolbar" aria-label="WordArt toolbar">
      <span className="toolbar-label">WordArt</span>
      {STICKER_GROUPS.map((g) => (
        <EffectButton key={g.id} group={g} />
      ))}
      <SurpriseButton action="sticker.surprise" label="Surprise WordArt" hint="random WordArt styling, the font stays." />
      <ResetWordArtButton />
    </div>
  );
}
