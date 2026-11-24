import { useEffect, useReducer } from 'react';
import { EFFECT_GROUPS, isGroupActive } from '../controls/effectGroups';
import { STICKER_GROUPS } from '../controls/stickerGroups';
import { StickerArt } from '../font/stickerSvg';
import { DEFAULT_STICKER } from '../font/stickerStyle';
import type { EffectGroup } from '../controls/effectGroups';
import { cachedIcon, computeIconsLazily } from '../font/icons';
import { useStarter } from '../font/useStarter';
import { useStudio } from '../state/StudioContext';
import { runAction, togglePopout } from './actions';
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
/** The Effects toolbar (R3.2 to R3.5): one live icon per group, plus Surprise me. */
export function EffectsToolbar() {
  const studio = useStudio();
  const { state } = studio;
  const { starter } = useStarter(state.history.present.starter);
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const hint = useHint('Surprise me: try a random look.');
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
  return (
    <div className="studio-toolbar effects-toolbar" role="toolbar" aria-label="Effects toolbar">
      {EFFECT_GROUPS.map((g) => (
        <EffectButton key={g.id} group={g} />
      ))}
      <span className="toolbar-separator" role="separator" aria-orientation="vertical" />
      {STICKER_GROUPS.map((g) => (
        <EffectButton key={g.id} group={g} />
      ))}
      <span className="toolbar-separator" role="separator" aria-orientation="vertical" />
      <button
        type="button"
        className="tool-button"
        aria-label="Surprise me"
        title="Surprise me: try a random look."
        data-action="effects.surprise"
        onClick={() => runAction('effects.surprise', studio)}
        {...hint}
      >
        <span aria-hidden="true">🎲</span>
      </button>
    </div>
  );
}
