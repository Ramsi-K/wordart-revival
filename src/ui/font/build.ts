// Downloads built from the current Doc: the .otf font (R12.1) and the sticker PNG (R12.2).
import { exportFont } from '../../engine/export';
import type { Names } from '../../engine/naming';
import { applyStyle } from '../../engine/style';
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

export async function buildFontFile(doc: Pick<Doc, 'starter' | 'style'>, names: Names): Promise<Blob> {
  const bytes = exportFont(await editedModel(doc), names, starterInfo(doc.starter));
  return new Blob([bytes], { type: 'font/otf' });
}

export async function buildSticker(doc: Doc): Promise<Blob> {
  return encodePng(renderSticker(await editedModel(doc), doc.text, doc.box, doc.colors, STICKER_SCALE, doc.sticker));
}
