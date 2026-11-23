// PROTOTYPE playground: see the engine live. Not the final UI (that gets its own spec).
import { useEffect, useMemo, useRef, useState } from 'react';
import { exportFont } from '../engine/export';
import { loadFont } from '../engine/load';
import { resolveFamilyName } from '../engine/naming';
import type { FontModel, GlyphModel } from '../engine/types';
import { STARTER_FONTS } from '../fonts/catalog';
import {
  GROUPS,
  MAX_VALUE,
  MIN_VALUE,
  ZERO_VALUES,
  applyGroups,
  capHeight,
  glyphPath,
  highlightEdges,
  type GroupId,
  type GroupValues,
} from './thicken';
import { SHAPE_CONTROLS, SHAPE_DEFAULTS, applyShape, type ShapeValues } from './shape';
import { BASE_DEFAULTS, ENVELOPES, HOLES, applyBase, type BaseValues } from './base';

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
  g, original, base, model, highlight, cap, showOriginal,
}: {
  g: GlyphModel; original: GlyphModel; base: GlyphModel; model: FontModel; highlight: GroupId | 'none'; cap: number; showOriginal: boolean;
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
            highlightEdges(base, highlight, cap).map((e, i) => (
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
  const [values, setValues] = useState<GroupValues>(ZERO_VALUES);
  const [shape, setShape] = useState<ShapeValues>(SHAPE_DEFAULTS);
  const [base, setBase] = useState<BaseValues>(BASE_DEFAULTS);
  const [thinLimit, setThinLimit] = useState(20);
  const [noThinLimit, setNoThinLimit] = useState(false);
  const [copied, setCopied] = useState('');

  // Spec 3 R9.1: copy the current starter font and style, for golden examples.
  const copySettings = () => {
    const json = JSON.stringify({
      version: 1,
      starter: fontId,
      base,
      thickness: values,
      shape,
      thinLimit: noThinLimit ? null : thinLimit,
    });
    setCopied(json);
    navigator.clipboard.writeText(json).then(
      () => setMessage('Settings copied. Paste them to Kiro to save them as a golden example.'),
      () => setMessage('Could not copy automatically. Select the text below and copy it.'),
    );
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
    fetch(`/fonts/${starter.id}/${starter.file}`)
      .then((r) => r.arrayBuffer())
      .then((buf) => setModel(loadFont(buf, starter.id)))
      .catch((err: unknown) => setMessage(`Could not load ${starter.displayName}: ${String(err)}`));
  }, [starter]);

  const cap = useMemo(() => (model ? capHeight(model) : 0), [model]);
  // Pipeline: starter font -> base shape -> thickness by group -> shape effects.
  const baseModel = useMemo(() => (model ? applyBase(model, base, cap) : null), [model, base, cap]);
  const edited = useMemo(
    () => (baseModel ? applyShape(applyGroups(baseModel, values, noThinLimit ? 1 : thinLimit / 100), shape, cap) : null),
    [baseModel, values, shape, cap, thinLimit, noThinLimit],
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
    <div style={{ background: C.bg, color: C.text, minHeight: '100vh', fontFamily: 'system-ui, sans-serif', display: 'flex' }}>
      <aside style={{ width: 300, padding: 20, background: C.panel, flexShrink: 0, overflowY: 'auto' }}>
        <h1 style={{ fontSize: 20, margin: '0 0 4px' }}>WordArt Revival</h1>
        <div style={{ color: C.dim, fontSize: 12, marginBottom: 16 }}>Engine playground (prototype)</div>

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
            <input type="range" min={MIN_VALUE} max={MAX_VALUE} step={1} value={values[id]}
              onChange={(e) => setValues({ ...values, [id]: Number(e.target.value) })}
              onFocus={() => setHighlight(id)} onBlur={() => setHighlight('none')}
              style={{ width: '100%', accentColor: C.accent }} />
          </div>
        ))}

        <h2 style={{ fontSize: 14, margin: '20px 0 10px', color: C.accent }}>Shape</h2>
        {SHAPE_CONTROLS.map(({ id, label, min, max, step, unit }) => (
          <div key={id} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>{label}</span>
              <span style={{ color: shape[id] === SHAPE_DEFAULTS[id] ? C.dim : C.accent }}>{shape[id]}{unit}</span>
            </div>
            <input type="range" min={min} max={max} step={step} value={shape[id]}
              onChange={(e) => setShape({ ...shape, [id]: Number(e.target.value) })}
              style={{ width: '100%', accentColor: C.accent }} />
          </div>
        ))}

        <h2 style={{ fontSize: 14, margin: '20px 0 4px', color: C.accent }}>Tuning (temporary)</h2>
        <div style={{ fontSize: 11, color: C.dim, marginBottom: 8 }}>
          How far thinning may cut into a stroke, as a share of its thickness at each point.
          Thinned from both sides, a stroke keeps 100% minus twice this.
        </div>
        <Slider label="Thinning limit" unit={noThinLimit ? '' : '%'} min={5} max={50} step={1} value={thinLimit} neutral={20}
          disabled={noThinLimit} onChange={setThinLimit} />
        <label style={{ display: 'block', fontSize: 13, marginBottom: 12 }}>
          <input type="checkbox" checked={noThinLimit} onChange={(e) => setNoThinLimit(e.target.checked)} /> No limit (prototype behavior)
        </label>

        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <button onClick={() => { setValues(ZERO_VALUES); setShape(SHAPE_DEFAULTS); setBase(BASE_DEFAULTS); }}
            style={{ padding: '6px 10px' }}>Reset all</button>
          <button onClick={copySettings} style={{ padding: '6px 10px' }}>Copy settings</button>
        </div>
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

      <main style={{ flex: 1, padding: 20, minWidth: 0 }}>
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
                highlight={highlight} cap={cap} showOriginal={showOriginal} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
