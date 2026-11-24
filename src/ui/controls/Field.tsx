// One control of a pop-out: slider with number box, choice chips, toggle or reroll button (R4.1).
import { useId } from 'react';
import type { ChangeEvent } from 'react';
import { useHint } from '../chrome/StatusBar';
import { useStudio } from '../state/StudioContext';
import { armedId, readField, writeField } from './effectGroups';
import type { Field as FieldDef, SliderField } from './effectGroups';
import { ShapePicture } from './shapePictures';
const RANDOM_SEED_LIMIT = 2 ** 31;
function SliderControl({ field }: { field: SliderField }) {
  const { state, dispatch } = useStudio();
  const id = useId();
  const doc = state.history.present;
  const { starter } = doc;
  const value = readField(doc, field) as number;
  const max = field.max(starter);
  // A drag, or a run of arrow-key presses, is one transaction: previews while it lasts, one undo step at the end.
  const change = (raw: number) => {
    if (!Number.isFinite(raw)) return;
    const clamped = Math.min(max, Math.max(field.min, raw));
    const v = field.snap ? field.snap(clamped) : clamped;
    dispatch({ type: 'begin' });
    dispatch({ type: 'doc', mode: 'preview', change: writeField(doc, field, v) });
  };
  const end = () => dispatch({ type: 'end' });
  // Thickness rows light up their edges in the Alphabet window (R7.3).
  const edgeGroup = field.path.startsWith('thickness.') ? field.path.slice('thickness.'.length) : null;
  const edge = (g: string | null) => dispatch({ type: 'view', change: { edgeGroup: g } });
  const onNumber = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.value.trim() !== '') change(Number(e.target.value));
  };
  return (
    <div
      className="field field-slider"
      data-edge-group={edgeGroup ?? undefined}
      onMouseEnter={edgeGroup ? () => edge(edgeGroup) : undefined}
      onMouseLeave={edgeGroup ? () => edge(null) : undefined}
      onFocus={edgeGroup ? () => edge(edgeGroup) : undefined}
      onBlur={edgeGroup ? () => edge(null) : undefined}
    >
      <label htmlFor={id}>{field.label}</label>
      <div className="field-row">
        <input
          id={id}
          type="range"
          min={field.min}
          max={max}
          step={field.step}
          value={value}
          onPointerDown={() => dispatch({ type: 'begin' })}
          onChange={(e) => change(Number(e.target.value))}
          onPointerUp={end}
          onPointerCancel={end}
          onKeyUp={end}
          onBlur={end}
        />
        <input
          type="number"
          className="field-number"
          aria-label={`${field.label} value`}
          min={field.min}
          max={max}
          step={field.step}
          value={value}
          onChange={onNumber}
          onBlur={end}
          onKeyUp={(e) => e.key === 'Enter' && end()}
        />
        <span className="field-unit">{field.unit}</span>
      </div>
    </div>
  );
}
export function Field({ field }: { field: FieldDef }) {
  const { state, dispatch } = useStudio();
  const doc = state.history.present;
  const hint = useHint(field.label);
  const set = (v: unknown) => dispatch({ type: 'doc', change: writeField(doc, field, v) });
  if (field.kind === 'slider') return <SliderControl field={field} />;
  if (field.kind === 'chips') {
    const value = readField(doc, field);
    return (
      <div className="field" role="group" aria-label={field.label}>
        <div className="field-chips">
          {field.options.map((o) => (
            <button
              key={o.id}
              type="button"
              className="chip"
              aria-pressed={o.id === value}
              aria-label={o.label}
              title={o.label}
              onClick={() => set(o.id)}
            >
              <ShapePicture kind={field.picture} id={o.id} />
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (field.kind === 'toggle') {
    return (
      <div className="field field-toggle">
        <input
          type="checkbox"
          id={`${armedId(field)}`}
          checked={readField(doc, field) === true}
          onChange={(e) => set(e.target.checked)}
        />
        <label htmlFor={`${armedId(field)}`}>{field.label}</label>
      </div>
    );
  }
  if (field.kind === 'colour') {
    const armed = state.view.armedColour === armedId(field);
    const value = String(readField(doc, field));
    return (
      <div className="field field-colour">
        <span id={`${armedId(field)}-label`}>{field.label}</span>
        <button
          type="button"
          className="colour-swatch"
          aria-labelledby={`${armedId(field)}-label`}
          aria-pressed={armed}
          title={`${field.label}: click, then click a palette colour`}
          style={{ background: value }}
          onClick={() => dispatch({ type: 'view', change: { armedColour: armed ? null : armedId(field) } })}
        />
        <span className="field-unit">{armed ? 'now click a palette colour' : value}</span>
      </div>
    );
  }
  return (
    <div className="field">
      <button
        type="button"
        onClick={() => set(Math.floor(Math.random() * RANDOM_SEED_LIMIT))}
        title="Roll a new random pattern"
        {...hint}
      >
        🎲 {field.label}
      </button>
    </div>
  );
}
