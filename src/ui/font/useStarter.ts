import { useEffect, useState } from 'react';
import { loadFont } from '../../engine/load';
import { CAPITALS } from '../../engine/charset';
import type { FontModel } from '../../engine/types';
import { STARTER_FONTS } from '../../fonts/catalog';
import { starterFontUrl } from '../../fonts/url';
export type LoadedStarter = { model: FontModel; bytes: ArrayBuffer };
const cache = new Map<string, Promise<LoadedStarter>>();
/** Fetch and parse a starter font once; later calls share the same promise. */
export function loadStarter(id: string): Promise<LoadedStarter> {
  const hit = cache.get(id);
  if (hit) return hit;
  const starter = STARTER_FONTS.find((s) => s.id === id);
  if (!starter) return Promise.reject(new Error(`Unknown starter font: ${id}`));
  const p = fetch(starterFontUrl(starter))
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load ${starter.displayName} (${r.status})`);
      return r.arrayBuffer();
    })
    .then((bytes) => ({ model: loadFont(bytes, id, CAPITALS), bytes }));
  // A failed load is not cached, so a retry can succeed.
  p.catch(() => cache.delete(id));
  cache.set(id, p);
  return p;
}
export type StarterState = { starter: LoadedStarter | null; error: string | null };
/** The parsed starter font for `id`, or null while it loads. */
export function useStarter(id: string): StarterState {
  const [state, setState] = useState<StarterState & { id: string }>({ id, starter: null, error: null });
  useEffect(() => {
    let live = true;
    loadStarter(id).then(
      (starter) => live && setState({ id, starter, error: null }),
      (e: unknown) => live && setState({ id, starter: null, error: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      live = false;
    };
  }, [id]);
  return state.id === id ? state : { starter: null, error: null };
}
