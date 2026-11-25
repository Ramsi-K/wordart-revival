// Downloads built from the current Doc: the .otf font (R12.1) and the sticker PNG (R12.2).
import { exportFont } from '../../engine/export';
import type { Names } from '../../engine/naming';
import { applyStyle, applyStyleChunked } from '../../engine/style';
import type { FontModel } from '../../engine/types';
import { STARTER_FONTS } from '../../fonts/catalog';
import type { StarterFont } from '../../fonts/catalog';
import type { Doc } from '../state/studio';
import { STICKER_SCALE, encodePng, renderSticker } from './sticker';
import { loadStarter } from './useStarter';

export function starterInfo(id: string): StarterFont {
  const info = STARTER_FONTS.find((f) => f.id === id);
  if (!info) throw new Error(`Unknown starter font: ${id}`);
  return info;
}

/** The edited model, the same one the live canvas font is built from. */
export async function editedModel(doc: Pick<Doc, 'starter' | 'style'>): Promise<FontModel> {
  const { model } = await loadStarter(doc.starter);
  return applyStyle(model, doc.style);
}

/** Hand control back to the browser between chunks (a timer where there is no animation frame). */
const nextFrame = (): Promise<void> =>
  new Promise((resolve) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => resolve()) : setTimeout(resolve, 0)));
/** The download font: the whole character set, built 10 characters at a time (spec 6 R6.3). */
export async function buildFontFile(
  doc: Pick<Doc, 'starter' | 'style'>,
  names: Names,
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const { model } = await loadStarter(doc.starter);
  const edited = await applyStyleChunked(model, doc.style, { size: 10, yieldTo: nextFrame, onProgress });
  const bytes = exportFont(edited, names, starterInfo(doc.starter));
  return new Blob([bytes], { type: 'font/otf' });
}

export async function buildSticker(doc: Doc): Promise<Blob> {
  return encodePng(renderSticker(await editedModel(doc), doc.text, doc.box, doc.colors, STICKER_SCALE, doc.sticker));
}
