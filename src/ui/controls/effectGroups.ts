// The effect group list: one table drives the Effects toolbar, the Effects menu and the pop-outs
// (studio-ui design: Toolbars, pop-outs and live icons).
import { DEFAULT_STYLE, ENVELOPE_IDS, FLIP_IDS, GROUP_IDS, HOLE_IDS, STYLE_RANGES, pixelMaxFor } from '../../engine/style';
import type { Style } from '../../engine/style';
import { DEFAULT_STICKER } from '../font/stickerStyle';
import type { StickerStyle } from '../font/stickerStyle';
import { DEFAULT_DOC } from '../state/studio';
import type { Doc } from '../state/studio';
import { STICKER_GROUPS } from './stickerGroups';
export type Choice = { id: string; label: string };
type Common = {
  /** Dot path into the Style, for example `shape.width`. Every STYLE_RANGES control has one. */
  path: string;
  /** Where `path` points: the font style (default), the sticker style or the document colours. */
  root?: 'sticker' | 'colors';
  label: string;
  /** Quiet fields only matter while another field of the group is on, so they do not light the "on" dot. */
  quiet?: boolean;
};
export type SliderField = Common & {
  kind: 'slider';
  min: number;
  max: (starterId: string) => number;
  step: number;
  unit: string;
  /** Turns a typed or dragged number into the value stored (Pixel: below its minimum means off). */
  snap?: (v: number) => number;
};
export type ChipsField = Common & { kind: 'chips'; options: readonly Choice[]; picture: 'envelope' | 'hole' | 'flip' | 'stickerShape' | 'fillKind' | 'fillDirection' };
/** A colour swatch: click it, then click a palette colour (R9a.6). */
export type ColourField = Common & { kind: 'colour' };
export type ToggleField = Common & { kind: 'toggle'; /** Path of a toggle that must turn off when this one turns on. */ excludes?: string };
export type RerollField = Common & { kind: 'reroll' };
export type Field = SliderField | ChipsField | ToggleField | RerollField | ColourField;
export type EffectGroup = {
  id: string;
  label: string;
  /** Tooltip and status bar text. */
  hint: string;
  /** The style for the toolbar icon: only this effect, at a fixed demo strength. */
  demo: (s: Style) => Style;
  /** Sticker groups: the sticker style for the toolbar icon, and the word it is drawn on. */
  stickerDemo?: (s: StickerStyle) => StickerStyle;
  fields: readonly Field[];
};
export function getAt(style: object, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], style);
}
/** A copy of `style` with the value at `path` replaced. Other branches are shared. */
export function setAt<T extends object>(style: T, path: string, value: unknown): T {
  const keys = path.split('.');
  const go = (node: unknown, i: number): unknown => {
    const rec = node as Record<string, unknown>;
    return { ...rec, [keys[i]]: i === keys.length - 1 ? value : go(rec[keys[i]], i + 1) };
  };
  return go(style, 0) as T;
}
/** Style after the user changed `field` to `value`. */
export function setField(style: Style, field: Field, value: unknown): Style {
  let next = setAt(style, field.path, value);
  if (field.kind === 'toggle' && field.excludes && value === true) next = setAt(next, field.excludes, false);
  return next;
}
const fixed = (n: number) => () => n;
const R = STYLE_RANGES;
const slider = (
  path: string, label: string, range: { min: number; max: number }, step = 1, unit = '', extra: Partial<SliderField> = {},
): SliderField => ({ kind: 'slider', path, label, min: range.min, max: fixed(range.max), step, unit, ...extra });
const seed = (path: string): RerollField => ({ kind: 'reroll', path, label: 'Reroll', quiet: true });
const choices = <T extends string>(ids: readonly T[], labels: Record<T, string>): Choice[] =>
  ids.map((id) => ({ id, label: labels[id] }));
export const ENVELOPE_CHOICES = choices(ENVELOPE_IDS, {
  none: 'None', circle: 'Circle', triangle: 'Triangle', funnel: 'Upside-down triangle', diamond: 'Diamond',
  hourglass: 'Hourglass', arch: 'Arch', shield: 'Shield', heart: 'Heart',
});
export const HOLE_CHOICES = choices(HOLE_IDS, {
  none: 'Original', circle: 'Circle', square: 'Square', diamond: 'Diamond', triangle: 'Triangle', star: 'Star', heart: 'Heart',
});
export const FLIP_CHOICES = choices(FLIP_IDS, { none: 'None', mirror: 'Mirror', upside: 'Upside down' });
const THICKNESS_LABELS: Record<(typeof GROUP_IDS)[number], string> = {
  horizontal: 'Horizontal strokes', vertical: 'Vertical stems', diagonal: 'Diagonals', curves: 'Curves',
  bottom: 'Bottom edges', top: 'Top edges', inner: 'Inner shapes (holes)',
};
const withStyle = (f: (s: Style) => Style) => f;
const D = DEFAULT_STYLE;
/** Demo strengths for the live icons. Each changes only its own effect. */
const demoShape = (key: keyof Style['shape'], v: number) => withStyle((s) => ({ ...s, shape: { ...s.shape, [key]: v } }));
const demoFx = <K extends keyof Style['effects']>(key: K, v: Style['effects'][K]) =>
  withStyle((s) => ({ ...s, effects: { ...s.effects, [key]: v } }));
export const EFFECT_GROUPS: readonly EffectGroup[] = [
  {
    id: 'base', label: 'Base shapes', hint: 'Bend the letters into a circle, heart or other shape.',
    demo: withStyle((s) => ({ ...s, base: { ...s.base, envelope: 'circle' } })),
    fields: [
      { kind: 'chips', path: 'base.envelope', label: 'Shape', options: ENVELOPE_CHOICES, picture: 'envelope' },
      slider('base.strength', 'Strength', R.base.strength, 1, '%'),
    ],
  },
  {
    id: 'holes', label: 'Hole shapes', hint: 'Change the holes inside letters such as A, B and O.',
    demo: withStyle((s) => ({ ...s, base: { ...s.base, hole: 'star' } })),
    fields: [
      { kind: 'chips', path: 'base.hole', label: 'Hole shape', options: HOLE_CHOICES, picture: 'hole' },
      slider('base.holeSize', 'Hole size', R.base.holeSize, 1, '%'),
    ],
  },
  {
    id: 'thickness', label: 'Thickness groups', hint: 'Make groups of strokes thicker or thinner in every letter.',
    demo: withStyle((s) => ({ ...s, thickness: { ...s.thickness, horizontal: 120, vertical: -40 } })),
    fields: [
      ...GROUP_IDS.map((g) => slider(`thickness.${g}`, THICKNESS_LABELS[g], R.thickness[g], 1, '%')),
      slider('thinLimit', 'Thinnest allowed', R.thinLimit, 1, '%', { quiet: true }),
    ],
  },
  {
    id: 'stretch', label: 'Stretch', hint: 'Make the letters wider, narrower, taller or shorter.',
    demo: demoShape('width', 150),
    fields: [slider('shape.width', 'Width', R.shape.width, 1, '%'), slider('shape.height', 'Height', R.shape.height, 1, '%')],
  },
  {
    id: 'slant', label: 'Slant', hint: 'Lean the letters like italic type.',
    demo: demoShape('slant', 20), fields: [slider('shape.slant', 'Slant', R.shape.slant, 1, '°')],
  },
  {
    id: 'wave', label: 'Wave', hint: 'Make the letters ripple up and down.',
    demo: withStyle((s) => ({ ...s, shape: { ...s.shape, wave: 70 } })),
    fields: [
      slider('shape.wave', 'Wave amount', R.shape.wave),
      slider('shape.waveLength', 'Waves per letter', R.shape.waveLength, 0.1, '', { quiet: true }),
    ],
  },
  {
    id: 'curve', label: 'Curve', hint: 'Arch the whole word up or let it sag.',
    demo: demoShape('curve', 150), fields: [slider('shape.curve', 'Curve', R.shape.curve)],
  },
  {
    id: 'bounce', label: 'Bounce', hint: 'Make each letter sit higher or lower than the last.',
    demo: demoShape('bounce', 100), fields: [slider('shape.bounce', 'Bounce', R.shape.bounce)],
  },
  {
    id: 'gap', label: 'Gap', hint: 'Space the letters further apart or squeeze them together.',
    demo: demoShape('gap', 150), fields: [slider('shape.gap', 'Gap between letters', R.shape.gap)],
  },
  {
    id: 'melt', label: 'Melt', hint: 'Let the feet of the letters drip.',
    demo: demoFx('melt', { ...D.effects.melt, amount: 150, seed: 7 }),
    fields: [
      slider('effects.melt.amount', 'Drip length', R.effects.melt.amount),
      slider('effects.melt.width', 'Drip width', R.effects.melt.width, 1, '%', { quiet: true }),
      seed('effects.melt.seed'),
    ],
  },
  {
    id: 'twist', label: 'Twist', hint: 'Turn each letter around its centre.',
    demo: demoFx('twist', { angle: 35 }), fields: [slider('effects.twist.angle', 'Angle', R.effects.twist.angle, 1, '°')],
  },
  {
    id: 'rough', label: 'Rough', hint: 'Make the edges wobbly and rough.',
    demo: demoFx('rough', { amount: 25, seed: 7 }),
    fields: [slider('effects.rough.amount', 'Roughness', R.effects.rough.amount), seed('effects.rough.seed')],
  },
  {
    id: 'pixel', label: 'Pixel', hint: 'Build the letters from square pixels.',
    demo: demoFx('pixel', { grid: 40 }),
    fields: [
      {
        kind: 'slider', path: 'effects.pixel.grid', label: 'Pixel size (0 is off)', min: 0, step: 1, unit: '',
        max: (starter) => pixelMaxFor(starter),
        snap: (v) => (v < R.effects.pixel.grid.min ? 0 : v),
      },
    ],
  },
  {
    id: 'flip', label: 'Flip', hint: 'Mirror the letters or turn them upside down.',
    demo: demoFx('flip', 'mirror'),
    fields: [{ kind: 'chips', path: 'effects.flip', label: 'Flip', options: FLIP_CHOICES, picture: 'flip' }],
  },
  {
    id: 'corners', label: 'Corners', hint: 'Round off the sharp corners.',
    demo: demoFx('corners', { radius: 70 }), fields: [slider('effects.corners.radius', 'Roundness', R.effects.corners.radius, 1, '%')],
  },
  {
    id: 'outline', label: 'Outline', hint: 'Turn the letters into outlines with a hollow middle.',
    demo: demoFx('outline', { on: true, wall: 40 }),
    fields: [
      { kind: 'toggle', path: 'effects.outline.on', label: 'Outline', excludes: 'effects.inline.on' },
      slider('effects.outline.wall', 'Wall thickness', R.effects.outline.wall, 1, '', { quiet: true }),
    ],
  },
  {
    id: 'inline', label: 'Inline', hint: 'Cut a thin line along the inside of each stroke.',
    demo: demoFx('inline', { on: true, width: 10, inset: 20 }),
    fields: [
      { kind: 'toggle', path: 'effects.inline.on', label: 'Inline', excludes: 'effects.outline.on' },
      slider('effects.inline.width', 'Line width', R.effects.inline.width, 1, '', { quiet: true }),
      slider('effects.inline.inset', 'Line inset', R.effects.inline.inset, 1, '', { quiet: true }),
    ],
  },
];
type FieldDoc = Pick<Doc, 'style' | 'sticker' | 'colors'>;
/** Current value of a field in the document. */
export function readField(doc: FieldDoc, f: Field): unknown {
  return getAt(f.root === 'sticker' ? doc.sticker : f.root === 'colors' ? doc.colors : doc.style, f.path);
}
/** The document change that sets `f` to `value` (the Style rules for Outline/Inline apply to style fields). */
export function writeField(doc: FieldDoc, f: Field, value: unknown): Partial<Doc> {
  if (f.root === 'sticker') return { sticker: setAt(doc.sticker, f.path, value) };
  if (f.root === 'colors') return { colors: setAt(doc.colors, f.path, value) };
  return { style: setField(doc.style, f, value) };
}
/** Sets the colour of the field named by `armed` (`<root>.<path>`, see ColourField). */
export function setArmedColour(doc: FieldDoc, armed: string, colour: string): Partial<Doc> {
  const [root, ...rest] = armed.split('.');
  const path = rest.join('.');
  if (root === 'sticker') return { sticker: setAt(doc.sticker, path, colour) };
  if (root === 'colors') return { colors: setAt(doc.colors, path, colour) };
  return {};
}
/** Id under which a colour field waits for a palette click. */
export const armedId = (f: Field): string => `${f.root ?? 'style'}.${f.path}`;
export const findGroup = (id: string | null): EffectGroup | undefined => ALL_GROUPS.find((g) => g.id === id);
/** True when any visible control of the group is away from its default (the toolbar "on" dot). */
export function isGroupActive(group: EffectGroup, style: Style, sticker: StickerStyle = DEFAULT_STICKER): boolean {
  return group.fields.some((f) => {
    if (f.quiet) return false;
    return f.root === 'sticker'
      ? getAt(sticker, f.path) !== getAt(DEFAULT_STICKER, f.path)
      : getAt(style, f.path) !== getAt(DEFAULT_STYLE, f.path);
  });
}/** `style` with only this group's controls back at their defaults. */
export function resetGroup(group: EffectGroup, style: Style): Style {
  return group.fields.reduce((s, f) => (f.root ? s : setAt(s, f.path, getAt(DEFAULT_STYLE, f.path))), style);
}
/** The document change that puts a whole group (style or sticker) back to its defaults. */
export function resetGroupDoc(group: EffectGroup, doc: FieldDoc): Partial<Doc> {
  if (group.fields.some((f) => f.root)) {
    let sticker = doc.sticker;
    let colors = doc.colors;
    for (const f of group.fields) {
      if (f.root === 'sticker') sticker = setAt(sticker, f.path, getAt(DEFAULT_STICKER, f.path));
      else if (f.root === 'colors') colors = setAt(colors, f.path, getAt(DEFAULT_DOC.colors, f.path));
    }
    return { sticker, colors };
  }
  return { style: resetGroup(group, doc.style) };
}/** Every numeric or choice control path in STYLE_RANGES, for the coverage test. */
export const groupPaths = (): string[] => EFFECT_GROUPS.flatMap((g) => g.fields.map((f) => f.path));

/** Every group with a pop-out: the font effects, then the sticker groups. */
export const ALL_GROUPS: readonly EffectGroup[] = [...EFFECT_GROUPS, ...STICKER_GROUPS];
