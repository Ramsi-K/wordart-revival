// PROTOTYPE playground: see the engine live. Not the final UI (that gets its own spec).
import { useEffect, useMemo, useRef, useState } from 'react';
import { exportFont } from '../engine/export';
import { loadFont } from '../engine/load';
import { CAPITALS } from '../engine/charset';
import { resolveFamilyName } from '../engine/naming';
import type { FontModel, GlyphModel } from '../engine/types';
import { STARTER_FONTS } from '../fonts/catalog';
import { starterFontUrl } from '../fonts/url';
import {
  DEFAULT_STYLE, GROUP_IDS, STYLE_RANGES, applyBase, applyStyle, highlightEdges, measureZones, pixelMaxFor, readStyle, surprise, tagModel,
  type GroupId, type Style, type Zones,
} from '../engine/style';

const GROUP_LABELS: Record<GroupId, string> = {
  horizontal: 'Horizontal strokes',
  vertical: 'Vertical stems',
  diagonal: 'Diagonals',
  curves: 'Curves',
  bottom: 'Bottom (fades upward)',
  top: 'Top (fades downward)',
  inner: 'Inner shapes (holes)',
};
const GROUPS = GROUP_IDS.map((id) => ({ id, label: GROUP_LABELS[id] }));
const FLIPS = [
  { id: 'none', label: 'None' },
  { id: 'mirror', label: 'Mirror' },
  { id: 'upside', label: 'Upside down' },
] as const;
const ENVELOPES = [
  { id: 'none', label: 'None' },
  { id: 'circle', label: 'Circle' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'funnel', label: 'Upside-down triangle' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'hourglass', label: 'Hourglass' },
  { id: 'arch', label: 'Arch' },
  { id: 'shield', label: 'Shield' },
  { id: 'heart', label: 'Heart' },
] as const satisfies readonly { id: Style['base']['envelope']; label: string }[];
const HOLES = [
  { id: 'none', label: 'Original' },
  { id: 'circle', label: 'Circle' },
  { id: 'square', label: 'Square' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
] as const satisfies readonly { id: Style['base']['hole']; label: string }[];
type ShapeKey = keyof Style['shape'];
const SHAPE_CONTROLS: { id: ShapeKey; label: string; step: number; unit: string }[] = [
  { id: 'width', label: 'Stretch width', step: 1, unit: '%' },
  { id: 'height', label: 'Stretch height', step: 1, unit: '%' },
  { id: 'gap', label: 'Gap between letters', step: 1, unit: '' },
  { id: 'slant', label: 'Angled (slant)', step: 1, unit: '°' },
  { id: 'wave', label: 'Wavy', step: 1, unit: '' },
  { id: 'waveLength', label: 'Waves per letter', step: 0.1, unit: '' },
  { id: 'curve', label: 'Curved (arch / sag)', step: 1, unit: '' },
  { id: 'bounce', label: 'Bounce', step: 1, unit: '' },
];
function glyphPath(g: GlyphModel): string {
  let d = '';
  for (const c of g.contours) {
    d += `M${c.start.x} ${c.start.y}`;
    for (const s of c.segments) {
      d += s.kind === 'line' ? `L${s.to.x} ${s.to.y}` : `C${s.c1.x} ${s.c1.y} ${s.c2.x} ${s.c2.y} ${s.to.x} ${s.to.y}`;
    }
    d += 'Z';
  }
  return d;
}
const C = {
  bg: '#15111d',
  panel: '#211a2e',
  text: '#f3eefc',
  dim: '#a99cc2',
  accent: '#ff7a1a',
  ink: '#f3eefc',
  ghost: '#6e5f8a',
};

function Chips<T extends string>({
  options, value, onChange,
}: {
  options: readonly { id: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
      {options.map((o) => (
        <button key={o.id} onClick={() => onChange(o.id)} aria-pressed={o.id === value}
          style={{
            padding: '4px 8px', fontSize: 12, borderRadius: 12, cursor: 'pointer',
            border: `1px solid ${o.id === value ? C.accent : '#4a3d63'}`,
            background: o.id === value ? C.accent : 'transparent',
            color: o.id === value ? '#1a1022' : C.text,
          }}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Slider({
  label, unit, min, max, step, value, neutral, disabled, onChange,
}: {
  label: string; unit: string; min: number; max: number; step: number; value: number; neutral: number;
  disabled?: boolean; onChange: (v: number) => void;
}) {
  return (
    <div style={{ marginBottom: 12, opacity: disabled ? 0.4 : 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
        <span>{label}</span>
        <span style={{ color: value === neutral ? C.dim : C.accent }}>{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))} style={{ width: '100%', accentColor: C.accent }} />
    </div>
  );
}

function Glyph({
  g, original, base, model, highlight, zones, showOriginal,
}: {
  g: GlyphModel; original: GlyphModel; base: GlyphModel; model: FontModel; highlight: GroupId | 'none'; zones: Zones; showOriginal: boolean;
}) {
  const { ascender, descender, unitsPerEm } = model.metrics;
  const pad = unitsPerEm * 0.12;
  const w = Math.max(g.advanceWidth, original.advanceWidth);
  const viewBox = `${-pad} ${-(ascender + pad)} ${w + 2 * pad} ${ascender - descender + 2 * pad}`;
  return (
    <div style={{ background: C.panel, borderRadius: 8, padding: 4 }}>
      <svg viewBox={viewBox} style={{ width: '100%', height: 150, display: 'block', overflow: 'visible' }}>
        <g transform="scale(1 -1)">
          <line x1={-pad} x2={w + pad} y1={0} y2={0} stroke="#3a3050" strokeWidth={unitsPerEm / 250} />
          <path d={glyphPath(g)} fill={C.ink} fillRule="nonzero" />
          {showOriginal && (
            <path d={glyphPath(original)} fill="none" stroke={C.ghost} strokeWidth={unitsPerEm / 200} />
          )}
          {highlight !== 'none' &&
            highlightEdges(base, highlight, zones).map((e, i) => (
              <path key={i} d={e.d} fill="none" stroke={C.accent} strokeOpacity={e.w}
                strokeWidth={unitsPerEm / 70} strokeLinecap="round" />
            ))}
        </g>
      </svg>
      <div style={{ textAlign: 'center', color: C.dim, fontSize: 12 }}>{g.char}</div>
    </div>
  );
}

export function Playground() {
  const [fontId, setFontId] = useState(STARTER_FONTS[0].id);
  const [model, setModel] = useState<FontModel | null>(null);
  const [style, setStyle] = useState<Style>(DEFAULT_STYLE);
  const { base, thickness: values, shape } = style;
  const noThinLimit = style.thinLimit === null;
  const thinLimit = style.thinLimit ?? STYLE_RANGES.thinLimit.default;
  const setBase = (b: Style['base']) => setStyle({ ...style, base: b });
  const setValues = (t: Style['thickness']) => setStyle({ ...style, thickness: t });
  const setShape = (sh: Style['shape']) => setStyle({ ...style, shape: sh });
  const setEffects = (e: Style['effects']) => setStyle({ ...style, effects: e });
  const setThinLimit = (n: number) => setStyle({ ...style, thinLimit: n });
  const setNoThinLimit = (off: boolean) =>
    setStyle({ ...style, thinLimit: off ? null : STYLE_RANGES.thinLimit.default });
  // Spec 4 R9.6: a random starter font and style. The seed is shown so a look can be found again.
  const [surpriseSeed, setSurpriseSeed] = useState<number | null>(null);
  const [seedText, setSeedText] = useState('');
  const surpriseMe = (typed?: number) => {
    const seed = typed ?? Math.floor(Math.random() * 2 ** 31);
    const s = surprise(seed);
    setSeedText(String(seed));
    setFontId(s.starter);
    setStyle(s.style);
    setSurpriseSeed(seed);
  };
  const [pasted, setPasted] = useState('');
  const [copied, setCopied] = useState('');

  // Spec 3 R9.1: copy the current starter font and style, for golden examples.
  const copySettings = () => {
    const json = JSON.stringify({
      version: 1,
      starter: fontId,
      base: style.base,
      thickness: style.thickness,
      shape: style.shape,
      thinLimit: style.thinLimit,
      effects: style.effects,
    });
    setCopied(json);
    navigator.clipboard.writeText(json).then(
      () => setMessage('Settings copied. Paste them to Kiro to save them as a golden example.'),
      () => setMessage('Could not copy automatically. Select the text below and copy it.'),
    );
  };
  // Paste settings copied earlier (or a golden style.json): choose its starter font and read the style.
  const applyPasted = () => {
    let json: unknown;
    try {
      json = JSON.parse(pasted);
    } catch {
      setMessage('Those settings are not valid JSON.');
      return;
    }
    const r = readStyle(json);
    if (!r.ok) {
      setMessage(r.error);
      return;
    }
    const id = (json as { starter?: unknown }).starter;
    if (typeof id === 'string' && STARTER_FONTS.some((f) => f.id === id)) setFontId(id);
    setStyle(r.style);
    setMessage(r.warnings.length ? `Settings applied. ${r.warnings.join(' ')}` : 'Settings applied.');
  };
  const [highlight, setHighlight] = useState<GroupId | 'none'>('none');
  const [showOriginal, setShowOriginal] = useState(true);
  const [sample, setSample] = useState('WORDART IS BACK FROM THE DEAD');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [previewFamily, setPreviewFamily] = useState('');
  const faceRef = useRef<FontFace | null>(null);
  const starter = STARTER_FONTS.find((s) => s.id === fontId)!;

  useEffect(() => {
    setModel(null);
    setMessage('');
    fetch(starterFontUrl(starter))
      .then((r) => r.arrayBuffer())
      .then((buf) => setModel(loadFont(buf, starter.id, CAPITALS)))
      .catch((err: unknown) => setMessage(`Could not load ${starter.displayName}: ${String(err)}`));
  }, [starter]);

  const zones = useMemo(() => (model ? measureZones(model) : null), [model]);
  // Pipeline (engine): starter font -> base shape -> thickness by group -> warp -> placement.
  const edited = useMemo(() => (model ? applyStyle(model, style) : null), [model, style]);
  // The Base stage output, used to draw the highlighted edges of a group.
  const baseModel = useMemo(
    () => (model ? applyBase(tagModel(model), style.base, { cap: zones?.cap ?? 0, zones: zones as Zones, scale: model.metrics.unitsPerEm / 1000 }) : null),
    [model, style.base, zones],
  );
  // Turn the edited model into a real .otf and use it for the typing test.
  useEffect(() => {
    if (!edited) return;
    const timer = setTimeout(() => {
      const r = resolveFamilyName('', starter);
      if (!r.ok) return;
      const family = `WRPreview${Date.now()}`;
      const face = new FontFace(family, exportFont(edited, r.names, starter));
      face.load().then((f) => {
        if (faceRef.current) document.fonts.delete(faceRef.current);
        document.fonts.add(f);
        faceRef.current = f;
        setPreviewFamily(family);
      }).catch((err: unknown) => setMessage(`The exported font failed to load: ${String(err)}`));
    }, 250);
    return () => clearTimeout(timer);
  }, [edited, starter]);

  const download = () => {
    if (!edited) return;
    const r = resolveFamilyName(name, starter);
    if (!r.ok) {
      setMessage(r.error.message);
      return;
    }
    const url = URL.createObjectURL(new Blob([exportFont(edited, r.names, starter)], { type: 'font/otf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${r.names.postScriptName}.otf`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage(`Downloaded "${r.names.familyName}" as ${a.download}`);
  };

  return (
    <div style={{ background: C.bg, color: C.text, height: '100vh', overflow: 'hidden', fontFamily: 'system-ui, sans-serif', display: 'flex' }}>
      <aside style={{ width: 300, padding: 20, background: C.panel, flexShrink: 0, overflowY: 'auto', height: '100%', boxSizing: 'border-box' }}>
        <h1 style={{ fontSize: 20, margin: '0 0 4px' }}>WordArt Revival</h1>
        <div style={{ color: C.dim, fontSize: 12, marginBottom: 16 }}>Engine playground (prototype)</div>

        <button onClick={() => surpriseMe()}
          style={{ width: '100%', padding: 10, marginBottom: 6, background: C.accent, color: '#1a1022', border: 'none', borderRadius: 6, fontWeight: 700, cursor: 'pointer' }}>
          Surprise me
        </button>
        <div style={{ fontSize: 11, color: C.dim, marginBottom: 6 }}>
          {surpriseSeed === null ? 'Picks a random font and look.' : `Surprise seed ${surpriseSeed}`}
        </div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          <input value={seedText} onChange={(e) => setSeedText(e.target.value)} placeholder="seed" inputMode="numeric"
            aria-label="Surprise seed" style={{ flex: 1, padding: 4, minWidth: 0 }} />
          <button disabled={!/^\d{1,10}$/.test(seedText) || Number(seedText) > 2 ** 31 - 1}
            onClick={() => surpriseMe(Number(seedText))} style={{ padding: '4px 8px', cursor: 'pointer' }}>Use seed</button>
        </div>
        <label style={{ display: 'block', fontSize: 13, color: C.dim }}>Starter font</label>
        <select value={fontId} onChange={(e) => setFontId(e.target.value)} style={{ width: '100%', padding: 6, marginBottom: 16 }}>
          {STARTER_FONTS.map((s) => <option key={s.id} value={s.id}>{s.displayName}</option>)}
        </select>

        <h2 style={{ fontSize: 14, margin: '0 0 10px', color: C.accent }}>Base shape</h2>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Fit letters into</div>
        <Chips options={ENVELOPES} value={base.envelope} onChange={(envelope) => setBase({ ...base, envelope })} />
        <Slider label="Fit strength" unit="%" min={0} max={100} step={1} value={base.strength} neutral={100}
          disabled={base.envelope === 'none'} onChange={(strength) => setBase({ ...base, strength })} />
        <div style={{ fontSize: 13, margin: '8px 0 6px' }}>Hole shape (A B D O P Q R)</div>
        <Chips options={HOLES} value={base.hole} onChange={(hole) => setBase({ ...base, hole })} />
        <Slider label="Hole size" unit="%" min={30} max={150} step={1} value={base.holeSize} neutral={100}
          disabled={base.hole === 'none'} onChange={(holeSize) => setBase({ ...base, holeSize })} />

        <h2 style={{ fontSize: 14, margin: '20px 0 10px', color: C.accent }}>Thickness by group</h2>
        {GROUPS.map(({ id, label }) => (
          <div key={id} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span
                onMouseEnter={() => setHighlight(id)}
                onMouseLeave={() => setHighlight('none')}
                style={{ cursor: 'help', borderBottom: `1px dotted ${C.dim}` }}
                title="Hover to highlight this group"
              >
                {label}
              </span>
              <span style={{ color: values[id] === 0 ? C.dim : C.accent }}>{values[id]}</span>
            </div>
            <input type="range" min={STYLE_RANGES.thickness[id].min} max={STYLE_RANGES.thickness[id].max} step={1} value={values[id]}
              onChange={(e) => setValues({ ...values, [id]: Number(e.target.value) })}
              onFocus={() => setHighlight(id)} onBlur={() => setHighlight('none')}
              style={{ width: '100%', accentColor: C.accent }} />
          </div>
        ))}

        <h2 style={{ fontSize: 14, margin: '20px 0 10px', color: C.accent }}>Shape</h2>
        {SHAPE_CONTROLS.map(({ id, label, step, unit }) => (
          <div key={id} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>{label}</span>
              <span style={{ color: shape[id] === STYLE_RANGES.shape[id].default ? C.dim : C.accent }}>{shape[id]}{unit}</span>
            </div>
            <input type="range" min={STYLE_RANGES.shape[id].min} max={STYLE_RANGES.shape[id].max} step={step} value={shape[id]}
              onChange={(e) => setShape({ ...shape, [id]: Number(e.target.value) })}
              style={{ width: '100%', accentColor: C.accent }} />
          </div>
        ))}

        <h2 style={{ fontSize: 14, margin: '20px 0 10px', color: C.accent }}>Effects</h2>
        <div style={{ fontSize: 11, color: C.dim, marginBottom: 8 }}>
          All effects are off by default.
        </div>
        <Slider label="Melt" unit="" min={STYLE_RANGES.effects.melt.amount.min} max={STYLE_RANGES.effects.melt.amount.max} step={1}
          value={style.effects.melt.amount} neutral={0}
          onChange={(amount) => setEffects({ ...style.effects, melt: { ...style.effects.melt, amount } })} />
        <Slider label="Drip width" unit="%" min={STYLE_RANGES.effects.melt.width.min} max={STYLE_RANGES.effects.melt.width.max} step={5}
          value={style.effects.melt.width} neutral={100} disabled={style.effects.melt.amount === 0}
          onChange={(width) => setEffects({ ...style.effects, melt: { ...style.effects.melt, width } })} />
        <button disabled={style.effects.melt.amount === 0} style={{ padding: '4px 10px', marginBottom: 12 }}
          onClick={() => setEffects({ ...style.effects, melt: { ...style.effects.melt, seed: Math.floor(Math.random() * 2 ** 31) } })}>
          Reroll melt
        </button>
        <Slider label="Rough" unit="" min={STYLE_RANGES.effects.rough.amount.min} max={STYLE_RANGES.effects.rough.amount.max} step={1}
          value={style.effects.rough.amount} neutral={0}
          onChange={(amount) => setEffects({ ...style.effects, rough: { ...style.effects.rough, amount } })} />
        <button disabled={style.effects.rough.amount === 0} style={{ padding: '4px 10px', marginBottom: 12 }}
          onClick={() => setEffects({ ...style.effects, rough: { ...style.effects.rough, seed: Math.floor(Math.random() * 2 ** 31) } })}>
          Reroll rough
        </button>
        <Slider label="Twist" unit="°" min={STYLE_RANGES.effects.twist.angle.min} max={STYLE_RANGES.effects.twist.angle.max} step={1}
          value={style.effects.twist.angle} neutral={0}
          onChange={(angle) => setEffects({ ...style.effects, twist: { angle } })} />
        <Slider label="Pixel grid (0 = off)" unit="" min={0} max={pixelMaxFor(fontId)} step={10}
          value={Math.min(style.effects.pixel.grid, pixelMaxFor(fontId))} neutral={0}
          onChange={(grid) => setEffects({ ...style.effects, pixel: { grid } })} />
        <Slider label="Corner radius" unit="" min={STYLE_RANGES.effects.corners.radius.min} max={STYLE_RANGES.effects.corners.radius.max} step={1}
          value={style.effects.corners.radius} neutral={0}
          onChange={(radius) => setEffects({ ...style.effects, corners: { radius } })} />
        <div style={{ fontSize: 13, margin: '8px 0 6px' }}>Flip</div>
        <Chips options={FLIPS} value={style.effects.flip} onChange={(flip) => setEffects({ ...style.effects, flip })} />
        <label style={{ display: 'block', fontSize: 13, margin: '12px 0 6px' }}>
          <input type="checkbox" checked={style.effects.outline.on}
            onChange={(ev) => setEffects({ ...style.effects, outline: { ...style.effects.outline, on: ev.target.checked }, inline: { ...style.effects.inline, on: ev.target.checked ? false : style.effects.inline.on } })} /> Outline
        </label>
        <Slider label="Outline wall" unit="" min={STYLE_RANGES.effects.outline.wall.min} max={STYLE_RANGES.effects.outline.wall.max} step={1}
          value={style.effects.outline.wall} neutral={STYLE_RANGES.effects.outline.wall.default} disabled={!style.effects.outline.on}
          onChange={(wall) => setEffects({ ...style.effects, outline: { ...style.effects.outline, wall } })} />
        <label style={{ display: 'block', fontSize: 13, margin: '12px 0 6px' }}>
          <input type="checkbox" checked={style.effects.inline.on}
            onChange={(ev) => setEffects({ ...style.effects, inline: { ...style.effects.inline, on: ev.target.checked }, outline: { ...style.effects.outline, on: ev.target.checked ? false : style.effects.outline.on } })} /> Inline
        </label>
        <Slider label="Inline width" unit="" min={STYLE_RANGES.effects.inline.width.min} max={STYLE_RANGES.effects.inline.width.max} step={1}
          value={style.effects.inline.width} neutral={STYLE_RANGES.effects.inline.width.default} disabled={!style.effects.inline.on}
          onChange={(width) => setEffects({ ...style.effects, inline: { ...style.effects.inline, width } })} />
        <Slider label="Inline inset" unit="" min={STYLE_RANGES.effects.inline.inset.min} max={STYLE_RANGES.effects.inline.inset.max} step={1}
          value={style.effects.inline.inset} neutral={STYLE_RANGES.effects.inline.inset.default} disabled={!style.effects.inline.on}
          onChange={(inset) => setEffects({ ...style.effects, inline: { ...style.effects.inline, inset } })} />
        <h2 style={{ fontSize: 14, margin: '20px 0 4px', color: C.accent }}>Tuning (temporary)</h2>
        <div style={{ fontSize: 11, color: C.dim, marginBottom: 8 }}>
          How far thinning may cut into a stroke, as a share of its thickness at each point.
          Thinned from both sides, a stroke keeps 100% minus twice this.
        </div>
        <Slider label="Thinning limit" unit={noThinLimit ? '' : '%'} min={STYLE_RANGES.thinLimit.min} max={STYLE_RANGES.thinLimit.max} step={1} value={thinLimit} neutral={STYLE_RANGES.thinLimit.default}
          disabled={noThinLimit} onChange={setThinLimit} />
        <label style={{ display: 'block', fontSize: 13, marginBottom: 12 }}>
          <input type="checkbox" checked={noThinLimit} onChange={(e) => setNoThinLimit(e.target.checked)} /> No limit (prototype behavior)
        </label>

        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <button onClick={() => setStyle({ ...DEFAULT_STYLE, thinLimit: style.thinLimit })}
            style={{ padding: '6px 10px' }}>Reset all</button>
          <button onClick={copySettings} style={{ padding: '6px 10px' }}>Copy settings</button>
        </div>
        <textarea value={pasted} rows={2} placeholder="Paste settings here" aria-label="Paste settings"
          onChange={(e) => setPasted(e.target.value)}
          style={{ width: '100%', boxSizing: 'border-box', fontSize: 10, marginBottom: 6, background: '#120e19', color: C.dim }} />
        <button onClick={applyPasted} style={{ padding: '6px 10px', marginBottom: 12 }}>Apply pasted settings</button>
        {copied && (
          <textarea readOnly value={copied} rows={4} onFocus={(e) => e.currentTarget.select()}
            style={{ width: '100%', boxSizing: 'border-box', fontSize: 10, marginBottom: 12, background: '#120e19', color: C.dim }} />
        )}
        <label style={{ display: 'block', fontSize: 13, marginBottom: 16 }}>
          <input type="checkbox" checked={showOriginal} onChange={(e) => setShowOriginal(e.target.checked)} /> Show original outline
        </label>

        <label style={{ display: 'block', fontSize: 13, color: C.dim }}>Your font's name</label>
        <input value={name} placeholder={starter.reservedNames.length ? 'WordArt Revival Custom' : `${starter.displayName} Remix`}
          onChange={(e) => setName(e.target.value)} style={{ width: '100%', padding: 6, marginBottom: 8, boxSizing: 'border-box' }} />
        <button onClick={download} disabled={!edited}
          style={{ width: '100%', padding: 10, background: C.accent, color: '#1a1022', border: 'none', borderRadius: 6, fontWeight: 700, cursor: 'pointer' }}>
          Download .otf
        </button>
        {message && <div style={{ marginTop: 10, fontSize: 12, color: C.dim }}>{message}</div>}
        <div style={{ marginTop: 20, fontSize: 11, color: C.dim }}>
          Based on {starter.displayName} by {starter.designer}, SIL Open Font License 1.1.
        </div>
      </aside>

      <main style={{ flex: 1, padding: 20, minWidth: 0, height: '100%', overflowY: 'auto', boxSizing: 'border-box' }}>
        <div style={{ fontSize: 13, color: C.dim, marginBottom: 6 }}>Type here. This text uses the real exported .otf.</div>
        <textarea value={sample} onChange={(e) => setSample(e.target.value)} rows={2}
          style={{
            width: '100%', boxSizing: 'border-box', background: C.panel, color: C.text, border: 'none', borderRadius: 8,
            padding: 12, fontSize: 56, lineHeight: 1.15, textTransform: 'uppercase',
            fontFamily: previewFamily ? `"${previewFamily}", sans-serif` : 'sans-serif',
          }} />

        {!model && <div style={{ marginTop: 20, color: C.dim }}>Loading {starter.displayName}...</div>}
        {model && edited && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10, marginTop: 16 }}>
            {edited.glyphs.filter((g) => g.char !== ' ').map((g, i) => (
              <Glyph key={g.char} g={g} original={model.glyphs[i]} base={baseModel!.glyphs[i]} model={model}
                highlight={highlight} zones={zones as Zones} showOriginal={showOriginal} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
