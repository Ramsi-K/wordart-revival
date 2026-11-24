import { useEffect, useRef } from 'react';
import { useStudio } from '../state/StudioContext';

/** "It is now safe to close this tab." screen. Restart returns to the app with its state (R1.3). */
export function QuitScreen() {
  const { dispatch } = useStudio();
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), []);
  return (
    <div className="quit-screen" role="alert">
      <p>It is now safe to close this tab.</p>
      <button type="button" ref={btn} onClick={() => dispatch({ type: 'view', change: { quit: false } })}>
        Restart
      </button>
    </div>
  );
}
