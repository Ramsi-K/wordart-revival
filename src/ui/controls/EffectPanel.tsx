import { useStudio } from '../state/StudioContext';
import { resetGroupDoc } from './effectGroups';
import type { EffectGroup } from './effectGroups';
import { Field } from './Field';
/** The controls of one effect plus its Reset link (R4.1, R4.4). Used by the pop-out and the pinned window. */
export function EffectPanel({ group }: { group: EffectGroup }) {
  const { state, dispatch } = useStudio();
  return (
    <div className="effect-panel">
      {group.fields.map((f) => (
        <Field key={f.path} field={f} />
      ))}
      <button
        type="button"
        className="reset-link"
        onClick={() => dispatch({ type: 'doc', change: resetGroupDoc(group, state.history.present) })}
      >
        Reset
      </button>
    </div>
  );
}
