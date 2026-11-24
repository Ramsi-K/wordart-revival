import { useEffect, useRef, useState } from 'react';
import { createMusicPlayer } from '../music';
import type { MusicPlayer } from '../music';
import { useStudio } from '../state/StudioContext';
import { AppIcon } from './AppIcon';
import { messageDialog } from './actions';

/** Title bar with the app icon and three working buttons: Music, Fullscreen, Quit (R1.3, R1.4). */
export function TitleBar({ title }: { title: string }) {
  const { state, dispatch } = useStudio();
  const player = useRef<MusicPlayer | null>(null);
  const [fullscreen, setFullscreen] = useState(() => document.fullscreenElement != null);
  const music = state.view.music;

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement != null);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // The view flag is the source of truth; the player follows it.
  useEffect(() => {
    if (!music) {
      player.current?.stop();
      return;
    }
    player.current ??= createMusicPlayer();
    if (!player.current.start()) dispatch({ type: 'view', change: { music: false, notice: 'Music is not available in this browser.' } });
    return () => player.current?.stop();
  }, [music, dispatch]);

  const toggleFullscreen = () => {
    const p = document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.();
    // A refused request (some browsers, embeds without permission) gets a message box, not just a status line
    // that the button's own hover hint would cover (Ramsi, Day 4: the button seemed to do nothing).
    const refused = () =>
      dispatch({ type: 'view', change: { dialog: messageDialog('info', 'Your browser did not allow fullscreen here. Press F11 to go fullscreen instead.') } });
    if (!p) refused();
    else p.catch(refused);
  };

  const hint = (text: string) => ({
    onMouseEnter: () => dispatch({ type: 'view', change: { hover: text } }),
    onMouseLeave: () => dispatch({ type: 'view', change: { hover: null } }),
  });

  return (
    <div className="title-bar">
      <AppIcon />
      <div className="title-bar-text">{title}</div>
      <div className="title-bar-controls title-buttons">
        <button
          type="button"
          aria-label="Music"
          aria-pressed={music}
          title={music ? 'Music: on' : 'Music: off'}
          onClick={() => dispatch({ type: 'view', change: { music: !music } })}
          {...hint('Play or stop the music')}
        >
          ♪
        </button>
        <button
          type="button"
          aria-label="Fullscreen"
          aria-pressed={fullscreen}
          title={fullscreen ? 'Leave fullscreen' : 'Fullscreen'}
          onClick={toggleFullscreen}
          {...hint('Fullscreen on or off')}
        >
          {fullscreen ? '❐' : '⛶'}
        </button>
        <button
          type="button"
          aria-label="Quit"
          title="Quit"
          onClick={() => dispatch({ type: 'view', change: { dialog: 'quit' } })}
          {...hint('Quit WordArt Revival')}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
