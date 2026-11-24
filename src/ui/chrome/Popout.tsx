import { useLayoutEffect, useRef, useState } from 'react';
import { EffectPanel } from '../controls/EffectPanel';
import type { EffectGroup } from '../controls/effectGroups';
import { useStudio } from '../state/StudioContext';
import { FloatingWindow } from './FloatingWindow';
/** The panel under a toolbar icon (R4). Pinning turns it into a floating window that stays open. */
export function Popout({ group }: { group: EffectGroup }) {
  const { state, dispatch } = useStudio();
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  // Slide left when the panel would run off the right edge of the window.
  useLayoutEffect(() => {
    const r = ref.current?.getBoundingClientRect();
    if (r && r.right > window.innerWidth) setShift(-Math.ceil(r.right - window.innerWidth) - 4);
  }, [group.id]);
  const pin = () => {
    const r = ref.current?.getBoundingClientRect();
    dispatch({
      type: 'view',
      change: {
        openPopout: null,
        pinned: [...state.view.pinned.filter((p) => p.id !== group.id), { id: group.id, x: Math.max(0, r?.left ?? 0), y: Math.max(0, r?.top ?? 0) }],
      },
    });
  };
  return (
    <div ref={ref} className="popout" role="group" aria-label={`${group.label} controls`} style={{ left: shift }}>
      <div className="popout-head">
        <strong>{group.label}</strong>
        <button type="button" className="pin-button" aria-label="Pin" title="Pin: keep this window open" onClick={pin}>
          📌
        </button>
      </div>
      <EffectPanel group={group} />
    </div>
  );
}
/** Pinned pop-outs: draggable floating windows (R4.2). Several can be open at once. */
export function PinnedWindows({ groups }: { groups: readonly EffectGroup[] }) {
  const { state, dispatch } = useStudio();
  const pinned = state.view.pinned;
  const set = (next: typeof pinned) => dispatch({ type: 'view', change: { pinned: next } });
  return (
    <>
      {pinned.map((p) => {
        const group = groups.find((g) => g.id === p.id);
        if (!group) return null;
        return (
          <FloatingWindow
            key={p.id}
            title={group.label}
            pos={p}
            onMove={(pos) => set(pinned.map((q) => (q.id === p.id ? { ...q, ...pos } : q)))}
            onClose={() => set(pinned.filter((q) => q.id !== p.id))}
          >
            <EffectPanel group={group} />
          </FloatingWindow>
        );
      })}
    </>
  );
}
