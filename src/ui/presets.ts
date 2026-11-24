// The 12 WordArt Gallery presets (R9): a starter font, a font style, a sticker style and a background colour each.
// Four are Ramsi's approved golden examples (their style.json files are imported, read only, so the gallery and the
// golden tests use the same data). The other eight are Ramsi's 8 presets. Sticker looks are proposals that Ramsi
// approves or changes (R9.5).
import cathedral from '../../.kiro/specs/style-engine/golden/cathedral/style.json';
import cosmicCandy from '../../.kiro/specs/style-engine/golden/cosmic-candy/style.json';
import futureRacerArcade from '../../.kiro/specs/style-engine/golden/future-racer-arcade/style.json';
import theHollow from '../../.kiro/specs/style-engine/golden/the-hollow/style.json';
import { readStyle } from '../engine/style/style';
import type { Style } from '../engine/style/style';
import { DEFAULT_STICKER } from './font/stickerStyle';
import type { StickerStyle } from './font/stickerStyle';
import { DEFAULT_DOC } from './state/studio';
import type { Doc } from './state/studio';
export type Preset = {
  name: string;
  /** Starter font id. */
  starter: string;
  /** Plain style data, read with `readStyle`. */
  style: unknown;
  sticker: StickerStyle;
  /** Letter colour of a solid fill, and the canvas background colour. */
  textColor: string;
  background: string;
  /** The word drawn on the gallery tile. */
  sample: string;
};
/** A preset's style as the engine reads it. Throws if a preset is invalid, which the tests rule out. */
export function presetStyle(p: Preset): Style {
  const r = readStyle(p.style);
  if (!r.ok) throw new Error(`Preset ${p.name}: ${r.error}`);
  return r.style;
}
/** The Doc a preset loads: the current text and text box stay, everything the preset defines is replaced (R9.3). */
export function presetDoc(p: Preset, current: Doc): Doc {
  return {
    ...current,
    starter: p.starter,
    style: presetStyle(p),
    sticker: p.sticker,
    colors: { ...current.colors, text: p.textColor, background: p.background },
  };
}
/** The plain starter font with the default sticker style (the Blank tile). */
export function blankDoc(current: Doc): Doc {
  return { ...DEFAULT_DOC, starter: current.starter };
}
export const PRESETS: readonly Preset[] = [
  {
    name: 'Future Racer Arcade', starter: futureRacerArcade.style.starter, style: futureRacerArcade.style,
    sticker: { shape: 'slantUp', fill: { kind: 'gradient', from: '#fff04a', to: '#ff2a2a', direction: 'down' }, outline: { on: true, color: '#000080', width: 5 }, depth: { on: true, angle: 45, length: 14, color: '#000080', shade: true }, shadow: DEFAULT_STICKER.shadow },
    textColor: '#ffd400', background: '#1a0033', sample: 'FUTURE RACER ARCADE',
  },
  {
    name: 'Cathedral', starter: cathedral.style.starter, style: cathedral.style,
    sticker: { shape: 'archUp', fill: DEFAULT_STICKER.fill, outline: DEFAULT_STICKER.outline, depth: { on: true, angle: 90, length: 10, color: '#5a4a2a', shade: true }, shadow: { on: true, dx: 4, dy: 8, blur: 8, color: '#000000' } },
    textColor: '#e8d9a0', background: '#2a2a3a', sample: 'CATHEDRAL',
  },
  {
    name: 'The Hollow', starter: theHollow.style.starter, style: theHollow.style,
    // The Creepster letters are spooky already, so the sticker only adds a pumpkin glow (Ramsi, Day 4: the gradient and black outline made it unreadable).
    sticker: { shape: 'deflate', fill: DEFAULT_STICKER.fill, outline: DEFAULT_STICKER.outline, depth: DEFAULT_STICKER.depth, shadow: { on: true, dx: 0, dy: 0, blur: 16, color: '#ff6a00' } },
    textColor: '#ff9a00', background: '#14001f', sample: 'THE HOLLOW',
  },
  {
    name: 'Cosmic Candy', starter: cosmicCandy.style.starter, style: cosmicCandy.style,
    sticker: { shape: 'circle', fill: { kind: 'gradient', from: '#ff66cc', to: '#66ccff', direction: 'right' }, outline: { on: true, color: '#ffffff', width: 6 }, depth: DEFAULT_STICKER.depth, shadow: DEFAULT_STICKER.shadow },
    textColor: '#ff66cc', background: '#2b0a4a', sample: 'COSMIC CANDY',
  },
  {
    name: 'MARSH MELT', starter: 'abrilfatface', style: {"version":1,"starter":"abrilfatface","base":{"envelope":"none","strength":100,"hole":"none","holeSize":100},"thickness":{"horizontal":0,"vertical":0,"diagonal":0,"curves":0,"bottom":0,"top":0,"inner":0},"shape":{"width":115,"height":100,"slant":0,"wave":0,"waveLength":1.5,"curve":0,"bounce":0,"gap":20},"thinLimit":20,"effects":{"melt":{"amount":220,"seed":17},"twist":{"angle":0},"rough":{"amount":0,"seed":0},"pixel":{"grid":0},"flip":"none","corners":{"radius":18},"outline":{"on":false,"wall":40},"inline":{"on":false,"width":10,"inset":20}}},
    sticker: { shape: 'inflate', fill: DEFAULT_STICKER.fill, outline: DEFAULT_STICKER.outline, depth: { on: true, angle: 90, length: 12, color: '#2d6a1f', shade: true }, shadow: DEFAULT_STICKER.shadow },
    textColor: '#9cff57', background: '#0d2b1a', sample: 'MARSH MELT',
  },
  {
    name: 'MIDNIGHT MARQUEE', starter: 'bungee', style: {"version":1,"starter":"bungee","base":{"envelope":"none","strength":100,"hole":"none","holeSize":100},"thickness":{"horizontal":0,"vertical":0,"diagonal":0,"curves":0,"bottom":0,"top":0,"inner":0},"shape":{"width":95,"height":100,"slant":0,"wave":0,"waveLength":1.5,"curve":0,"bounce":0,"gap":45},"thinLimit":20,"effects":{"melt":{"amount":0,"seed":0},"twist":{"angle":0},"rough":{"amount":0,"seed":0},"pixel":{"grid":0},"flip":"none","corners":{"radius":10},"outline":{"on":false,"wall":40},"inline":{"on":true,"width":12,"inset":22}}},
    sticker: { shape: 'fadeRight', fill: { kind: 'gradient', from: '#fff7a8', to: '#ffb000', direction: 'down' }, outline: DEFAULT_STICKER.outline, depth: DEFAULT_STICKER.depth, shadow: { on: true, dx: 8, dy: 8, blur: 4, color: '#000010' } },
    textColor: '#ffe066', background: '#101030', sample: 'MIDNIGHT MARQUEE',
  },
  {
    name: 'PHANTOM WIRE', starter: 'poppins', style: {"version":1,"starter":"poppins","base":{"envelope":"none","strength":100,"hole":"none","holeSize":100},"thickness":{"horizontal":0,"vertical":0,"diagonal":0,"curves":0,"bottom":0,"top":0,"inner":0},"shape":{"width":100,"height":115,"slant":0,"wave":0,"waveLength":1.5,"curve":0,"bounce":0,"gap":55},"thinLimit":20,"effects":{"melt":{"amount":0,"seed":0},"twist":{"angle":0},"rough":{"amount":0,"seed":0},"pixel":{"grid":0},"flip":"none","corners":{"radius":0},"outline":{"on":true,"wall":18},"inline":{"on":false,"width":10,"inset":20}}},
    sticker: { shape: 'doubleWave', fill: DEFAULT_STICKER.fill, outline: { on: true, color: '#00ffff', width: 4 }, depth: DEFAULT_STICKER.depth, shadow: { on: true, dx: 0, dy: 0, blur: 12, color: '#00ffff' } },
    textColor: '#ffffff', background: '#05051a', sample: 'PHANTOM WIRE',
  },
  {
    name: 'INKSTORM', starter: 'creepster', style: {"version":1,"starter":"creepster","base":{"envelope":"none","strength":100,"hole":"none","holeSize":100},"thickness":{"horizontal":0,"vertical":0,"diagonal":0,"curves":0,"bottom":0,"top":0,"inner":0},"shape":{"width":110,"height":100,"slant":-12,"wave":0,"waveLength":1.5,"curve":0,"bounce":0,"gap":20},"thinLimit":20,"effects":{"melt":{"amount":25,"seed":21},"twist":{"angle":0},"rough":{"amount":16,"seed":43},"pixel":{"grid":0},"flip":"none","corners":{"radius":0},"outline":{"on":false,"wall":40},"inline":{"on":false,"width":10,"inset":20}}},
    sticker: { shape: 'cascadeUp', fill: { kind: 'gradient', from: '#ffffff', to: '#6a6a8a', direction: 'diagonal' }, outline: { on: true, color: '#000000', width: 8 }, depth: { on: true, angle: 135, length: 20, color: '#000000', shade: false }, shadow: DEFAULT_STICKER.shadow },
    textColor: '#f2f2f2', background: '#2a0f0f', sample: 'INKSTORM',
  },
  {
    name: 'LICORICE TWIST', starter: 'sourcesans3', style: {"version":1,"starter":"sourcesans3","base":{"envelope":"none","strength":100,"hole":"none","holeSize":100},"thickness":{"horizontal":25,"vertical":35,"diagonal":0,"curves":30,"bottom":0,"top":0,"inner":0},"shape":{"width":115,"height":100,"slant":0,"wave":0,"waveLength":1.5,"curve":0,"bounce":0,"gap":35},"thinLimit":20,"effects":{"melt":{"amount":0,"seed":0},"twist":{"angle":24},"rough":{"amount":0,"seed":0},"pixel":{"grid":0},"flip":"none","corners":{"radius":16},"outline":{"on":false,"wall":40},"inline":{"on":false,"width":10,"inset":20}}},
    sticker: { shape: 'wave', fill: { kind: 'gradient', from: '#ff3030', to: '#400000', direction: 'down' }, outline: { on: true, color: '#ffffff', width: 4 }, depth: DEFAULT_STICKER.depth, shadow: { on: true, dx: 6, dy: 10, blur: 8, color: '#000000' } },
    textColor: '#ff3030', background: '#f5e6c8', sample: 'LICORICE TWIST',
  },
  {
    name: 'ARCADE AFTERLIFE', starter: 'bungee', style: {"version":1,"starter":"bungee","base":{"envelope":"none","strength":100,"hole":"none","holeSize":100},"thickness":{"horizontal":0,"vertical":0,"diagonal":0,"curves":0,"bottom":0,"top":0,"inner":0},"shape":{"width":100,"height":100,"slant":0,"wave":0,"waveLength":1.5,"curve":0,"bounce":0,"gap":40},"thinLimit":20,"effects":{"melt":{"amount":0,"seed":0},"twist":{"angle":0},"rough":{"amount":0,"seed":0},"pixel":{"grid":65},"flip":"none","corners":{"radius":0},"outline":{"on":false,"wall":40},"inline":{"on":false,"width":10,"inset":20}}},
    sticker: { shape: 'chevronUp', fill: DEFAULT_STICKER.fill, outline: DEFAULT_STICKER.outline, depth: { on: true, angle: 45, length: 20, color: '#ff00ff', shade: true }, shadow: { on: true, dx: 10, dy: 10, blur: 0, color: '#202020' } },
    textColor: '#39ff14', background: '#000000', sample: 'ARCADE AFTERLIFE',
  },
  {
    name: 'MIRROR REALM', starter: 'zillaslab', style: {"version":1,"starter":"zillaslab","base":{"envelope":"none","strength":100,"hole":"none","holeSize":100},"thickness":{"horizontal":0,"vertical":0,"diagonal":0,"curves":0,"bottom":0,"top":0,"inner":0},"shape":{"width":100,"height":115,"slant":0,"wave":0,"waveLength":1.5,"curve":0,"bounce":0,"gap":30},"thinLimit":20,"effects":{"melt":{"amount":0,"seed":0},"twist":{"angle":0},"rough":{"amount":3,"seed":9},"pixel":{"grid":0},"flip":"mirror","corners":{"radius":0},"outline":{"on":false,"wall":40},"inline":{"on":false,"width":10,"inset":20}}},
    sticker: { shape: 'archDown', fill: { kind: 'gradient', from: '#c0f0ff', to: '#7a5cff', direction: 'diagonal' }, outline: { on: true, color: '#ffffff', width: 5 }, depth: { on: true, angle: -45, length: 12, color: '#3a3a7a', shade: true }, shadow: DEFAULT_STICKER.shadow },
    textColor: '#c0f0ff', background: '#101a30', sample: 'MIRROR REALM',
  },
  {
    name: 'LOVE POTION', starter: 'abrilfatface', style: {"version":1,"starter":"abrilfatface","base":{"envelope":"arch","strength":45,"hole":"heart","holeSize":120},"thickness":{"horizontal":0,"vertical":0,"diagonal":0,"curves":0,"bottom":0,"top":0,"inner":0},"shape":{"width":110,"height":100,"slant":0,"wave":12,"waveLength":1.5,"curve":0,"bounce":20,"gap":20},"thinLimit":20,"effects":{"melt":{"amount":0,"seed":0},"twist":{"angle":0},"rough":{"amount":0,"seed":0},"pixel":{"grid":0},"flip":"none","corners":{"radius":12},"outline":{"on":false,"wall":40},"inline":{"on":false,"width":10,"inset":20}}},
    sticker: { shape: 'canUp', fill: { kind: 'gradient', from: '#ff7ab8', to: '#b0003a', direction: 'down' }, outline: { on: true, color: '#ffffff', width: 5 }, depth: DEFAULT_STICKER.depth, shadow: { on: true, dx: 8, dy: 8, blur: 6, color: '#400020' } },
    textColor: '#ff7ab8', background: '#3a0a28', sample: 'LOVE POTION',
  },
];
