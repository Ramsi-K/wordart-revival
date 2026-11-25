import { useEffect, useMemo, useReducer } from 'react';
import './styles.css';
import { DialogHost } from './chrome/DialogHost';
import { DockPanel } from './chrome/DockPanel';
import { GalleryGrid } from './chrome/GalleryDialog';
import { MenuBar } from './chrome/MenuBar';
import { runAction } from './chrome/actions';
import { EffectsToolbar, StickerToolbar } from './chrome/EffectsToolbar';
import { PinnedWindows } from './chrome/Popout';
import { ALL_GROUPS } from './controls/effectGroups';
import { FileToolbar, OpenStyleInput } from './chrome/Toolbar';
import { Toolbox } from './chrome/Toolbox';
import { StatusBar } from './chrome/StatusBar';
import { useShortcuts } from './chrome/useShortcuts';
import { TitleBar } from './chrome/TitleBar';
import { QuitScreen } from './chrome/QuitScreen';
import { AlphabetWindow } from './panels/AlphabetWindow';
import { Canvas } from './panels/Canvas';
import { Palette } from './panels/Palette';
import { StudioContext, useStudio } from './state/StudioContext';
import { chooseStartDoc, saveAutosave, sharePayload } from './state/persist';
import type { StartDoc } from './state/persist';
import { initialState, reducer } from './state/studio';

export const APP_TITLE = 'WordArt Revival — Font Playground · made by Ramsi K';
export const AUTOSAVE_DELAY_MS = 500;

function readStart(): StartDoc {
  let storage: Storage | null = null;
  try {
    storage = window.localStorage;
  } catch {
    storage = null;
  }
  return chooseStartDoc(window.location.hash, storage);
}

/** Outer Windows 98 style program window. Panels are filled in by later tasks. */
export function StudioApp() {
  const start = useMemo(readStart, []);
  const [state, dispatch] = useReducer(reducer, start.doc, initialState);
  const ctx = useMemo(() => ({ state, dispatch }), [state]);
  return (
    <StudioContext.Provider value={ctx}>
      <Shell warning={start.warnings[0]} />
    </StudioContext.Provider>
  );
}
function Shell({ warning }: { warning?: string }) {
  const studio = useStudio();
  const { state } = studio;
  useShortcuts();
  const doc = state.history.present;

  // A loaded share link is removed from the address bar so later edits do not leave a stale link.
  useEffect(() => {
    if (sharePayload(window.location.hash) !== null) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  // Autosave, debounced (R11.4).
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        saveAutosave(doc, window.localStorage);
      } catch {
        // localStorage unavailable
      }
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [doc]);

  if (state.view.quit) return <QuitScreen />;
  return (
    <>
      <div className="window studio" role="application" aria-label="WordArt Revival">
        <TitleBar title={APP_TITLE} />
        <div className="window-body studio-body">
          <MenuBar />
          <FileToolbar />
          <EffectsToolbar />
          <StickerToolbar />
          <div className="studio-main">
            <aside className="studio-toolbox" aria-label="Toolbox">
              <Toolbox />
            </aside>
            <main className="studio-canvas" aria-label="Canvas">
              <Canvas />
            </main>
            <aside className="studio-side" aria-label="Gallery and alphabet">
              <DockPanel title="WordArt Gallery" className="gallery-dock">
                <GalleryGrid />
              </DockPanel>
              <AlphabetWindow />
            </aside>
          </div>
          <div className="studio-bottom">
            <div className="studio-palette">
              <Palette />
            </div>
            <button type="button" className="download-button" onClick={() => runAction('file.download', studio)}>
              Download font
            </button>
            <button type="button" className="download-button sticker-download" onClick={() => runAction('file.sticker', studio)}>
              Download sticker (.png)
            </button>
          </div>
          <StatusBar fallback={warning} />
        </div>
      </div>
      <PinnedWindows groups={ALL_GROUPS} />
      <DialogHost />
      <OpenStyleInput />
    </>
  );
}
