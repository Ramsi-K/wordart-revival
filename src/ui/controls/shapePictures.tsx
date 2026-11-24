// Small 16 x 16 pictures for the envelope, hole and flip choices (drawn here, no outside assets).
import type { ReactNode } from 'react';
const STAR = 'M8 1.5l1.9 4.2 4.6.5-3.4 3.1 1 4.5L8 11.4 3.9 13.8l1-4.5L1.5 6.2l4.6-.5z';
const PICTURES: Record<string, ReactNode> = {
  'envelope.none': <path d="M2 11h12M3 11V6l2-2h6l2 2v5" fill="none" />,
  'envelope.circle': <circle cx="8" cy="8" r="6" fill="none" />,
  'envelope.triangle': <path d="M8 2l6 12H2z" fill="none" />,
  'envelope.funnel': <path d="M2 2h12L8 14z" fill="none" />,
  'envelope.diamond': <path d="M8 1.5l6.5 6.5L8 14.5 1.5 8z" fill="none" />,
  'envelope.hourglass': <path d="M2 2h12L9.5 8 14 14H2l4.5-6z" fill="none" />,
  'envelope.arch': <path d="M2 14V8a6 6 0 0112 0v6z" fill="none" />,
  'envelope.shield': <path d="M2 2h12v6c0 3-3 5-6 6-3-1-6-3-6-6z" fill="none" />,
  'envelope.heart': <path d="M8 14C2 10 1 6 3 4s5-1 5 2c0-3 3-4 5-2s1 6-5 10z" fill="none" />,
  'hole.none': <path d="M3 3h10v10H3z" fill="none" strokeDasharray="2 2" />,
  'hole.circle': <circle cx="8" cy="8" r="5" fill="#000" />,
  'hole.square': <rect x="3.5" y="3.5" width="9" height="9" fill="#000" />,
  'hole.diamond': <path d="M8 1.5l6.5 6.5L8 14.5 1.5 8z" fill="#000" />,
  'hole.triangle': <path d="M8 2l6 11H2z" fill="#000" />,
  'hole.star': <path d={STAR} fill="#000" />,
  'hole.heart': <path d="M8 14C2 10 1 6 3 4s5-1 5 2c0-3 3-4 5-2s1 6-5 10z" fill="#000" />,
  'flip.none': <path d="M3 13L8 3l5 10M5 9.5h6" fill="none" />,
  'flip.mirror': <path d="M2 13L5 5l3 8M8 2v12M14 13l-3-8-3 8" fill="none" />,
  'flip.upside': <path d="M3 3l5 10 5-10M5 6.5h6" fill="none" />,
};
const STICKER_PICTURES: Record<string, ReactNode> = {
  'stickerShape.straight': <path d="M2 9h12M3 6v3M6 6v3M9 6v3M12 6v3" fill="none" />,
  'stickerShape.archUp': <path d="M2 12C3 5 13 5 14 12" fill="none" />,
  'stickerShape.archDown': <path d="M2 4c1 7 11 7 12 0" fill="none" />,
  'stickerShape.circle': <circle cx="8" cy="8" r="5.5" fill="none" />,
  'stickerShape.wave': <path d="M1 8C4 2 6 2 8 8s4 6 7 0" fill="none" />,
  'stickerShape.doubleWave': <path d="M1 8c1-4 2-4 3 0s2 4 3 0 2-4 3 0 2 4 3 0" fill="none" />,
  'stickerShape.slantUp': <path d="M2 13L14 4" fill="none" />,
  'stickerShape.chevronUp': <path d="M2 12L8 4l6 8" fill="none" />,
  'stickerShape.cascadeUp': <path d="M2 13h2v-2h2V8h2V4h3v10z" fill="none" />,
  'stickerShape.inflate': <path d="M2 7h12M2 9h12M4 4l4-2 4 2M4 12l4 2 4-2" fill="none" />,
  'stickerShape.deflate': <path d="M2 3v10M14 3v10M2 3l6 3 6-3M2 13l6-3 6 3" fill="none" />,
  'stickerShape.fadeRight': <path d="M2 2v12L14 11V5z" fill="none" />,
  'stickerShape.canUp': <path d="M3 14V6c2-2 8-3 10-3v8c-2 0-8 1-10 3z" fill="none" />,
  'fillKind.solid': <rect x="2.5" y="2.5" width="11" height="11" fill="#000" />,
  'fillKind.gradient': <path d="M2.5 2.5h11v11h-11zM2.5 6h11M2.5 9h11" fill="none" strokeDasharray="1 1" />,
  'fillDirection.down': <path d="M8 2v11M4.5 9.5L8 13l3.5-3.5" fill="none" />,
  'fillDirection.right': <path d="M2 8h11M9.5 4.5L13 8l-3.5 3.5" fill="none" />,
  'fillDirection.diagonal': <path d="M3 3l10 10M13 7v6H7" fill="none" />,
};
export function ShapePicture({ kind, id }: { kind: string; id: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" stroke="#000" strokeWidth="1.2" strokeLinejoin="round">
      {PICTURES[`${kind}.${id}`] ?? STICKER_PICTURES[`${kind}.${id}`]}
    </svg>
  );
}
