// Sticker art as SVG (R9a, R9.4): the shaped letters drawn from the edited glyph outlines, with the
// sticker style's fill, outline, 3D side and shadow. Used by the canvas, the gallery tiles and the
// Sticker toolbar icons, so they all show what the sticker image will show.
import { useId, useMemo } from 'react';
import type { FontModel } from '../../engine/types';
import { layoutShaped, letterMap } from './stickerLayout';
import type { ShapedLayout } from './stickerLayout';
import type { StickerStyle } from './stickerStyle';
const num = (n: number): string => String(Math.round(n * 100) / 100);
/** SVG path data of every letter of the layout, in box units, Y down. Filled with the nonzero rule. */
export function layoutPath(layout: ShapedLayout): string {
  let d = '';
  for (const l of layout.letters) {
    const to = letterMap(l);
    const pt = (x: number, y: number) => {
      const [px, py] = to(x, y);
      return `${num(px)} ${num(py)}`;
    };
    for (const c of l.glyph.contours) {
      d += `M${pt(c.start.x, c.start.y)}`;
      for (const s of c.segments) {
        d += s.kind === 'line' ? `L${pt(s.to.x, s.to.y)}` : `C${pt(s.c1.x, s.c1.y)} ${pt(s.c2.x, s.c2.y)} ${pt(s.to.x, s.to.y)}`;
      }
      d += 'Z';
    }
  }
  return d;
}
const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
/** Side colour of the k-th of n 3D steps (1 = next to the letter, n = the back): darker towards the back. */
export function depthShade(color: string, k: number, n: number, shade: boolean): string {
  if (!shade || n <= 1) return color;
  const f = 1 - 0.65 * ((k - 1) / (n - 1));
  const [r, g, b] = hex(color).map((v) => Math.round(v * f));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
const MAX_DEPTH_STEPS = 24;
export type StickerArtProps = {
  model: FontModel;
  text: string;
  /** Box size in canvas units. The svg has this viewBox and scales to its CSS size. */
  box: { w: number; h: number };
  sticker: StickerStyle;
  /** Letter colour of a solid fill. */
  textColor: string;
  /** Show whatever sticks out of the box (3D side, shadow) instead of clipping it. */
  className?: string;
  /** Extra room around the box, in box units, so 3D sides and shadows are not clipped. */
  margin?: number;
};
/** The shaped, filled, outlined, extruded and shadowed text. */
export function StickerArt({ model, text, box, sticker, textColor, className, margin = 0 }: StickerArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const layout = useMemo(() => layoutShaped(model, text, box, sticker.shape), [model, text, box.w, box.h, sticker.shape]);
  const d = useMemo(() => layoutPath(layout), [layout]);
  const em = layout.size * layout.fit;
  const { fill, outline, depth, shadow } = sticker;
  const ang = (depth.angle * Math.PI) / 180;
  const depthLen = depth.on ? (depth.length / 100) * em : 0;
  const steps = depth.on && depthLen > 0 ? Math.min(MAX_DEPTH_STEPS, Math.max(1, Math.ceil(depthLen / 1.5))) : 0;
  const vec = (f: number) => `translate(${num(Math.cos(ang) * depthLen * f)} ${num(Math.sin(ang) * depthLen * f)})`;
  const blur = shadow.on ? ((shadow.blur / 100) * em) / 2 : 0;
  const gradient = fill.kind === 'gradient';
  // A diagonal gradient runs from corner to corner of the box, like the PNG.
  const k = 2 / (1 / (box.w * box.w) + 1 / (box.h * box.h));
  const g =
    fill.direction === 'down' ? { x1: 0, y1: 0, x2: 0, y2: box.h }
    : fill.direction === 'right' ? { x1: 0, y1: 0, x2: box.w, y2: 0 }
    : { x1: 0, y1: 0, x2: k / box.w, y2: k / box.h };
  const gradId = `grad${uid}`, blurId = `blur${uid}`, letters = `letters${uid}`;
  const pad = margin;
  return (
    <svg
      className={className}
      viewBox={`${-pad} ${-pad} ${box.w + 2 * pad} ${box.h + 2 * pad}`}
      width="100%"
      height="100%"
      style={{ overflow: 'visible' }}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      data-testid="sticker-art"
      data-shape={sticker.shape}
    >
      <defs>
        <path id={letters} d={d} />
        {gradient && (
          <linearGradient id={gradId} gradientUnits="userSpaceOnUse" {...g}>
            <stop offset="0" stopColor={fill.from} />
            <stop offset="1" stopColor={fill.to} />
          </linearGradient>
        )}
        {shadow.on && blur > 0 && (
          <filter id={blurId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={num(blur)} />
          </filter>
        )}
      </defs>
      {shadow.on && (
        <g
          data-part="shadow"
          transform={`translate(${num((shadow.dx / 100) * em)} ${num((shadow.dy / 100) * em)})`}
          fill={shadow.color}
          filter={blur > 0 ? `url(#${blurId})` : undefined}
        >
          {steps > 0 && <use href={`#${letters}`} transform={vec(1)} />}
          <use href={`#${letters}`} />
        </g>
      )}
      {steps > 0 && (
        <g data-part="depth" fillRule="nonzero">
          {Array.from({ length: steps }, (_, i) => steps - i).map((j) => (
            <use key={j} href={`#${letters}`} transform={vec(j / steps)} fill={depthShade(depth.color, j, steps, depth.shade)} />
          ))}
        </g>
      )}
      <use href={`#${letters}`} data-part="fill" fill={gradient ? `url(#${gradId})` : textColor} />
      {outline.on && (
        <use
          href={`#${letters}`}
          data-part="outline"
          fill="none"
          stroke={outline.color}
          strokeWidth={num((outline.width / 100) * em)}
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
