// Test harness: the real reducer and context around chrome components (nothing mocked).
import { useMemo, useReducer } from 'react';
import type { ReactNode } from 'react';
import { StudioContext } from '../state/StudioContext';
import { initialState, reducer } from '../state/studio';
import type { StudioState } from '../state/studio';
export type Probe = { current: StudioState | null };
export function Harness({ start, probe, children }: { start?: StudioState; probe?: Probe; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, start ?? initialState());
  if (probe) probe.current = state;
  const ctx = useMemo(() => ({ state, dispatch }), [state]);
  return <StudioContext.Provider value={ctx}>{children}</StudioContext.Provider>;
}
