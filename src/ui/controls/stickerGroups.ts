// The sticker groups of the Effects toolbar (R9a.6): Shape, Fill, Outline, Depth and Shadow. They use the
// same group and field types as the font effects, but their paths point into the sticker style
// (`root: 'sticker'`) or the document colours (`root: 'colors'`).
import { STICKER_RANGES, STICKER_SHAPES } from '../font/stickerStyle';
import type { StickerStyle } from '../font/stickerStyle';
import type { Choice, EffectGroup, SliderField } from './effectGroups';
const slider = (
  path: string, label: string, range: { min: number; max: number }, unit: string, quiet = false,
): SliderField => ({ kind: 'slider', root: 'sticker', path, label, min: range.min, max: () => range.max, step: 1, unit, quiet });
export const SHAPE_CHOICES: readonly Choice[] = STICKER_SHAPES.map((id) => ({
  id,
  label: {
    straight: 'Straight', archUp: 'Arch Up', archDown: 'Arch Down', circle: 'Circle', wave: 'Wave', doubleWave: 'Double Wave',
    slantUp: 'Slant Up', chevronUp: 'Chevron Up', cascadeUp: 'Cascade Up', inflate: 'Inflate', deflate: 'Deflate',
    fadeRight: 'Fade Right', canUp: 'Can Up',
  }[id],
}));
const FILL_KIND_CHOICES: readonly Choice[] = [{ id: 'solid', label: 'Solid' }, { id: 'gradient', label: 'Gradient' }];
const FILL_DIRECTION_CHOICES: readonly Choice[] = [
  { id: 'down', label: 'Top to bottom' }, { id: 'right', label: 'Left to right' }, { id: 'diagonal', label: 'Diagonal' },
];
const demo = (f: (s: StickerStyle) => StickerStyle) => f;
const R = STICKER_RANGES;
export const STICKER_GROUPS: readonly EffectGroup[] = [
  {
    id: 'sticker-shape', label: 'Sticker shape', hint: 'Bend the whole line of text into an arch, wave or circle.',
    demo: (s) => s, stickerDemo: demo((s) => ({ ...s, shape: 'archUp' })),
    fields: [{ kind: 'chips', root: 'sticker', path: 'shape', label: 'Shape', options: SHAPE_CHOICES, picture: 'stickerShape' }],
  },
  {
    id: 'sticker-fill', label: 'Sticker fill', hint: 'Fill the letters with one colour or a gradient.',
    demo: (s) => s, stickerDemo: demo((s) => ({ ...s, fill: { ...s.fill, kind: 'gradient', from: '#ffff00', to: '#ff0000' } })),
    fields: [
      { kind: 'chips', root: 'sticker', path: 'fill.kind', label: 'Fill', options: FILL_KIND_CHOICES, picture: 'fillKind' },
      { kind: 'colour', root: 'colors', path: 'text', label: 'Solid colour', quiet: true },
      { kind: 'colour', root: 'sticker', path: 'fill.from', label: 'Gradient colour 1', quiet: true },
      { kind: 'colour', root: 'sticker', path: 'fill.to', label: 'Gradient colour 2', quiet: true },
      { kind: 'chips', root: 'sticker', path: 'fill.direction', label: 'Gradient direction', options: FILL_DIRECTION_CHOICES, picture: 'fillDirection', quiet: true },
    ],
  },
  {
    id: 'sticker-outline', label: 'Sticker outline', hint: 'Draw a line around the letters.',
    demo: (s) => s, stickerDemo: demo((s) => ({ ...s, outline: { ...s.outline, on: true, color: '#7a1fa2', width: 10 } })),
    fields: [
      { kind: 'toggle', root: 'sticker', path: 'outline.on', label: 'Outline' },
      { kind: 'colour', root: 'sticker', path: 'outline.color', label: 'Outline colour', quiet: true },
      slider('outline.width', 'Outline width', R.outline.width, '%', true),
    ],
  },
  {
    id: 'sticker-depth', label: 'Sticker 3D depth', hint: 'Give the letters a thick side behind them.',
    demo: (s) => s, stickerDemo: demo((s) => ({ ...s, depth: { ...s.depth, on: true, length: 28, color: '#7a1fa2' } })),
    fields: [
      { kind: 'toggle', root: 'sticker', path: 'depth.on', label: '3D depth' },
      slider('depth.length', 'Depth length', R.depth.length, '%', true),
      slider('depth.angle', 'Direction', R.depth.angle, '°', true),
      { kind: 'colour', root: 'sticker', path: 'depth.color', label: 'Side colour', quiet: true },
      { kind: 'toggle', root: 'sticker', path: 'depth.shade', label: 'Darker towards the back', quiet: true },
    ],
  },
  {
    id: 'sticker-shadow', label: 'Sticker shadow', hint: 'Drop a shadow behind the letters.',
    demo: (s) => s, stickerDemo: demo((s) => ({ ...s, shadow: { ...s.shadow, on: true, dx: 12, dy: 12, blur: 6 } })),
    fields: [
      { kind: 'toggle', root: 'sticker', path: 'shadow.on', label: 'Shadow' },
      slider('shadow.dx', 'Across', R.shadow.dx, '%', true),
      slider('shadow.dy', 'Down', R.shadow.dy, '%', true),
      slider('shadow.blur', 'Blur', R.shadow.blur, '%', true),
      { kind: 'colour', root: 'sticker', path: 'shadow.color', label: 'Shadow colour', quiet: true },
    ],
  },
];
