import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { shortcutText } from '../shortcuts';
import { useStudio } from '../state/StudioContext';
import { ACTIONS, isEnabled, runAction } from './actions';
import { MENUS } from './menus';
/** Menu bar built from the MENUS table (R2). Alt focuses it; arrows move; Enter runs; Escape closes. */
export function MenuBar() {
  const { state, dispatch } = useStudio();
  const [open, setOpen] = useState<number | null>(null);
  // Index of the keyboard-focused item inside the open menu, -1 when none.
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const items = useRef<Map<string, HTMLButtonElement>>(new Map());
  const count = MENUS.length;
  const usable = (m: number, i: number): boolean => {
    const it = MENUS[m].items[i];
    return it !== 'separator' && isEnabled(it.action, state);
  };
  /** Next usable item index from `from` in `dir`, wrapping; -1 if none. */
  const step = (m: number, from: number, dir: 1 | -1): number => {
    const n = MENUS[m].items.length;
    for (let k = 1; k <= n; k++) {
      const i = (((from + dir * k) % n) + n) % n;
      if (usable(m, i)) return i;
    }
    return -1;
  };
  const close = (refocus: boolean) => {
    const m = open;
    setOpen(null);
    setActive(-1);
    dispatch({ type: 'view', change: { hover: null } });
    if (refocus && m !== null) buttons.current[m]?.focus();
  };
  const openMenu = (m: number, keyboard: boolean) => {
    setOpen(m);
    setActive(keyboard ? step(m, -1, 1) : -1);
    buttons.current[m]?.focus();
  };
  // Move DOM focus to the active item.
  useEffect(() => {
    if (open !== null && active >= 0) items.current.get(`${open}:${active}`)?.focus();
  }, [open, active]);
  // Click elsewhere closes.
  useEffect(() => {
    if (open === null) return;
    const down = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        setOpen(null);
        setActive(-1);
      }
    };
    document.addEventListener('mousedown', down);
    return () => document.removeEventListener('mousedown', down);
  }, [open]);
  // Alt on its own moves focus to the bar.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Alt' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.shiftKey && state.view.dialog === null) {
        e.preventDefault();
        buttons.current[0]?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.view.dialog]);
  const activate = (action: string) => {
    close(true);
    runAction(action, { state, dispatch });
  };
  const onBarKey = (e: KeyboardEvent<HTMLButtonElement>, m: number) => {
    const move = (to: number) => {
      e.preventDefault();
      if (open !== null) openMenu(to, true);
      else buttons.current[to]?.focus();
    };
    switch (e.key) {
      case 'ArrowRight': return move((m + 1) % count);
      case 'ArrowLeft': return move((m + count - 1) % count);
      case 'ArrowDown':
      case 'ArrowUp':
      case 'Enter':
      case ' ':
        e.preventDefault();
        return openMenu(m, true);
      case 'Escape':
        if (open !== null) {
          e.preventDefault();
          e.stopPropagation();
          close(true);
        }
    }
  };
  const onItemKey = (e: KeyboardEvent<HTMLButtonElement>, m: number, i: number) => {
    const handled = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    switch (e.key) {
      case 'ArrowDown': handled(); return setActive(step(m, i, 1));
      case 'ArrowUp': handled(); return setActive(step(m, i, -1));
      case 'Home': handled(); return setActive(step(m, -1, 1));
      case 'End': handled(); return setActive(step(m, 0, -1));
      case 'ArrowRight': handled(); return openMenu((m + 1) % count, true);
      case 'ArrowLeft': handled(); return openMenu((m + count - 1) % count, true);
      case 'Escape': handled(); return close(true);
      case 'Tab': return close(false);
      case 'Enter':
      case ' ': {
        handled();
        const it = MENUS[m].items[i];
        if (it !== 'separator') activate(it.action);
      }
    }
  };
  return (
    <div ref={root} className="studio-menubar" role="menubar" aria-label="Menu bar">
      {MENUS.map((menu, m) => (
        <div key={menu.id} className="menu">
          <button
            type="button"
            ref={(el) => void (buttons.current[m] = el)}
            className="menu-title"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={open === m}
            onClick={() => (open === m ? close(false) : openMenu(m, false))}
            onMouseEnter={() => open !== null && open !== m && openMenu(m, false)}
            onKeyDown={(e) => onBarKey(e, m)}
          >
            {menu.label}
          </button>
          {open === m && (
            <div className="menu-list" role="menu" aria-label={menu.label}>
              {menu.items.map((it, i) => {
                if (it === 'separator') return <hr key={`s${i}`} role="separator" />;
                const def = ACTIONS.get(it.action);
                if (!def) return null;
                const enabled = isEnabled(def.id, state);
                const checked = def.checked?.(state);
                const keys = shortcutText(def.id);
                return (
                  <button
                    key={def.id}
                    type="button"
                    ref={(el) => {
                      if (el) items.current.set(`${m}:${i}`, el);
                      else items.current.delete(`${m}:${i}`);
                    }}
                    className="menu-item"
                    role={checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
                    aria-checked={checked}
                    aria-disabled={!enabled}
                    tabIndex={-1}
                    data-action={def.id}
                    onClick={() => enabled && activate(def.id)}
                    onKeyDown={(e) => onItemKey(e, m, i)}
                    onMouseEnter={() => {
                      dispatch({ type: 'view', change: { hover: def.hint } });
                      if (enabled) setActive(i);
                    }}
                    onFocus={() => dispatch({ type: 'view', change: { hover: def.hint } })}
                  >
                    <span className="menu-check">{checked ? '✓' : ''}</span>
                    <span className="menu-label">{def.label}</span>
                    <span className="menu-keys">{keys ?? ''}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
