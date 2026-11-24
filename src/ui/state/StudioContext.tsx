import { createContext, useContext } from 'react';
import type { Dispatch } from 'react';
import type { Action, StudioState } from './studio';

export type StudioContextValue = { state: StudioState; dispatch: Dispatch<Action> };

export const StudioContext = createContext<StudioContextValue | null>(null);

export function useStudio(): StudioContextValue {
  const v = useContext(StudioContext);
  if (!v) throw new Error('useStudio must be used inside StudioApp');
  return v;
}
