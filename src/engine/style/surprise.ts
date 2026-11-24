// Surprise me (spec 4, R9): a seeded random starter font and style, kept inside sub-ranges that read as letters.
import { STARTER_FONTS } from '../../fonts/catalog';
import { rng } from './effects-util';
import { DEFAULT_STYLE, ENVELOPE_IDS, GROUP_IDS, HOLE_IDS, type Style } from './style';

export type Surprise = { starter: string; style: Style; seed: number };

type Family =
  | 'envelope' | 'holes' | 'thickness' | 'warp' | 'melt' | 'twist' | 'rough' | 'pixel' | 'flip' | 'border' | 'corners';

/** Pick weights: Flip is rare (design: 0.3), everything else equal. */
const FAMILIES: readonly { id: Family; weight: number }[] = [
  { id: 'envelope', weight: 1 }, { id: 'holes', weight: 1 }, { id: 'thickness', weight: 1 }, { id: 'warp', weight: 1 },
  { id: 'melt', weight: 1 }, { id: 'twist', weight: 1 }, { id: 'rough', weight: 1 }, { id: 'pixel', weight: 1 },
  { id: 'flip', weight: 0.3 }, { id: 'border', weight: 1 }, { id: 'corners', weight: 1 },
];

/** Pixel erases Rough and Melt; Outline/Inline ("border") does not go with Pixel. */
const CONFLICTS: readonly (readonly [Family, Family])[] = [
  ['pixel', 'rough'], ['pixel', 'melt'], ['pixel', 'border'],
];
const conflicts = (a: Family, b: Family): boolean =>
  CONFLICTS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** The sensible sub-ranges of the design table. */
export const SURPRISE_RANGES = {
  envelopeStrength: [30, 70], holeSize: [80, 130], thickness: [-60, 120],
  slant: [-15, 20], wave: [10, 50], curve: [-150, 150], width: [80, 140],
  melt: [60, 200], twist: [-40, 40], rough: [5, 20], pixel: [20, 50],
  outlineWall: [25, 60], inlineWidth: [10, 20], inlineInset: [20, 40], corners: [15, 60],
} as const satisfies Record<string, readonly [number, number]>;

/** Same seed, same starter and style. */
export function surprise(seed: number): Surprise {
  const r = rng(seed, 'surprise');
  const int = (lo: number, hi: number): number => Math.round(lo + r() * (hi - lo)) + 0; // + 0 turns -0 into 0
  const pick = <T,>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
  const R = SURPRISE_RANGES;
  const starter = pick(STARTER_FONTS).id;

  // 2 to 4 families, weighted. A pick that conflicts with an earlier one is dropped and we pick again.
  const want = 2 + Math.min(2, Math.floor(r() * 3));
  const chosen: Family[] = [];
  let pool = [...FAMILIES];
  while (chosen.length < want && pool.length > 0) {
    let t = r() * pool.reduce((s, f) => s + f.weight, 0);
    let i = 0;
    while (i < pool.length - 1 && t >= pool[i].weight) t -= pool[i++].weight;
    const f = pool[i].id;
    pool = pool.filter((_, j) => j !== i);
    if (!chosen.some((c) => conflicts(c, f))) chosen.push(f);
  }

  const style: Style = structuredClone(DEFAULT_STYLE);
  for (const f of chosen) {
    switch (f) {
      case 'envelope':
        style.base.envelope = pick(ENVELOPE_IDS.filter((e) => e !== 'none'));
        style.base.strength = int(R.envelopeStrength[0], R.envelopeStrength[1]);
        break;
      case 'holes':
        style.base.hole = pick(HOLE_IDS.filter((h) => h !== 'none'));
        style.base.holeSize = int(R.holeSize[0], R.holeSize[1]);
        break;
      case 'thickness': {
        const groups = [...GROUP_IDS];
        for (let n = int(2, 3); n > 0; n--) {
          const g = groups.splice(Math.min(groups.length - 1, Math.floor(r() * groups.length)), 1)[0];
          style.thickness[g] = int(R.thickness[0], R.thickness[1]);
        }
        break;
      }
      case 'warp': {
        const keys = ['slant', 'wave', 'curve', 'width'] as const;
        const pool2 = [...keys];
        for (let n = int(1, 2); n > 0; n--) {
          const k = pool2.splice(Math.min(pool2.length - 1, Math.floor(r() * pool2.length)), 1)[0];
          style.shape[k] = int(R[k][0], R[k][1]);
        }
        break;
      }
      case 'melt':
        style.effects.melt = { amount: int(R.melt[0], R.melt[1]), seed: int(0, 2 ** 31 - 1), width: 100 }; // no extra random draw: existing seeds keep their style
        break;
      case 'twist':
        style.effects.twist.angle = int(R.twist[0], R.twist[1]);
        break;
      case 'rough':
        style.effects.rough = { amount: int(R.rough[0], R.rough[1]), seed: int(0, 2 ** 31 - 1) };
        break;
      case 'pixel':
        style.effects.pixel.grid = 10 * int(R.pixel[0] / 10, R.pixel[1] / 10);
        break;
      case 'flip':
        style.effects.flip = pick(['mirror', 'upside'] as const);
        break;
      case 'border':
        if (r() < 0.5) style.effects.outline = { on: true, wall: int(R.outlineWall[0], R.outlineWall[1]) };
        else style.effects.inline = { on: true, width: int(R.inlineWidth[0], R.inlineWidth[1]), inset: int(R.inlineInset[0], R.inlineInset[1]) };
        break;
      case 'corners':
        style.effects.corners.radius = int(R.corners[0], R.corners[1]);
        break;
    }
  }
  return { starter, style, seed };
}
