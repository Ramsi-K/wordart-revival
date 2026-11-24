// WordArt Gallery (R9): a grid of preset tiles, each drawn by the engine and the sticker renderer.
import { useEffect, useMemo, useState } from 'react';
import { applyStyle } from '../../engine/style';
import type { FontModel } from '../../engine/types';
import { loadStarter } from '../font/useStarter';
import { StickerArt } from '../font/stickerSvg';
import { PRESETS, blankDoc, presetDoc, presetStyle } from '../presets';
import type { Preset } from '../presets';
import { useStudio } from '../state/StudioContext';
import { Dialog } from './Dialog';
import { useHint } from './StatusBar';
export const TILE_BOX = { w: 220, h: 90 } as const;
const tileCache = new Map<string, Promise<FontModel>>();
/** The preset's edited font, built once and kept (tiles reopen instantly). */
export function presetModel(p: Preset): Promise<FontModel> {
  const hit = tileCache.get(p.name);
  if (hit) return hit;
  const made = loadStarter(p.starter).then(({ model }) => applyStyle(model, presetStyle(p)));
  made.catch(() => tileCache.delete(p.name));
  tileCache.set(p.name, made);
  return made;
}
function Tile({ preset, onChoose }: { preset: Preset; onChoose: () => void }) {
  const [model, setModel] = useState<FontModel | null>(null);
  const hint = useHint(`${preset.name}: start from this look.`);
  useEffect(() => {
    let live = true;
    presetModel(preset).then((m) => live && setModel(m), () => undefined);
    return () => {
      live = false;
    };
  }, [preset]);
  return (
    <button type="button" className="gallery-tile" data-preset={preset.name} onClick={onChoose} {...hint}>
      <span className="gallery-art" style={{ background: preset.background }}>
        {model ? (
          <StickerArt model={model} text={preset.sample} box={TILE_BOX} margin={10} sticker={preset.sticker} textColor={preset.textColor} />
        ) : (
          <span className="gallery-loading">…</span>
        )}
      </span>
      <span className="gallery-name">{preset.name}</span>
    </button>
  );
}
/** The Blank tile plus one tile per preset. Choosing a tile is one undo step. */
export function GalleryGrid({ onChosen, autofocus = false }: { onChosen?: () => void; autofocus?: boolean }) {
  const { state, dispatch } = useStudio();
  const current = state.history.present;
  const load = (doc: typeof current) => {
    dispatch({ type: 'replaceDoc', doc });
    onChosen?.();
  };
  const blank = useMemo(() => blankDoc(current), [current]);
  return (
    <div className="gallery-grid" role="group" aria-label="WordArt styles">
      <button type="button" className="gallery-tile" data-preset="Blank" data-autofocus={autofocus || undefined} onClick={() => load(blank)}>
          <span className="gallery-art" style={{ background: '#ffffff' }}>
            <span className="gallery-blank">ABC</span>
          </span>
          <span className="gallery-name">Blank</span>
        </button>
        {PRESETS.map((p) => (
          <Tile key={p.name} preset={p} onChoose={() => load(presetDoc(p, current))} />
        ))}
    </div>
  );
}
/** File → New: the gallery as a dialog. */
export function GalleryDialog() {
  const { dispatch } = useStudio();
  const close = () => dispatch({ type: 'view', change: { dialog: null } });
  return (
    <Dialog title="WordArt Gallery" onClose={close} width={760}>
      <p>Select a WordArt style:</p>
      <GalleryGrid onChosen={close} autofocus />
      <div className="messagebox-buttons">
        <button type="button" onClick={close}>
          Cancel
        </button>
      </div>
    </Dialog>
  );
}
