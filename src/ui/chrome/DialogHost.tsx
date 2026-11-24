import { STARTER_FONTS } from '../../fonts/catalog';
import { useStudio } from '../state/StudioContext';
import { SHORTCUTS } from '../shortcuts';
import { ACTIONS, PENDING_PREFIX } from './actions';
import { Dialog } from './Dialog';
import { MessageBox } from './MessageBox';
/** Renders whatever `view.dialog` names. Later tasks add their dialogs here. */
export function DialogHost() {
  const { state, dispatch } = useStudio();
  const id = state.view.dialog;
  if (id === null) return null;
  const close = () => dispatch({ type: 'view', change: { dialog: null } });
  if (id === 'shortcuts') {
    return (
      <Dialog title="Keyboard shortcuts" onClose={close} width={420}>
        <table className="shortcut-table">
          <tbody>
            {SHORTCUTS.map((s) => (
              <tr key={s.keys}>
                <th scope="row">{s.keys}</th>
                <td>{s.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="messagebox-buttons">
          <button type="button" data-autofocus onClick={close}>
            OK
          </button>
        </div>
      </Dialog>
    );
  }
  if (id === 'about') {
    return (
      <Dialog title="About WordArt Revival" onClose={close} width={460}>
        <p>Made with Kiro for Kiroween 2026. Interface built with 98.css (MIT).</p>
        <p>Starter fonts (all SIL Open Font License 1.1):</p>
        <ul className="credits-list">
          {STARTER_FONTS.map((f) => (
            <li key={f.id}>
              {f.displayName}: {f.copyright}. {f.designer}.
            </li>
          ))}
        </ul>
        <div className="messagebox-buttons">
          <button type="button" data-autofocus onClick={close}>
            OK
          </button>
        </div>
      </Dialog>
    );
  }
  if (id.startsWith(PENDING_PREFIX)) {
    const a = ACTIONS.get(id.slice(PENDING_PREFIX.length));
    return (
      <MessageBox
        title={a?.label ?? 'WordArt Revival'}
        message={`${a?.label ?? 'This'} is not available in this build yet.`}
        onChoose={close}
      />
    );
  }
  return <MessageBox title="WordArt Revival" message={id} onChoose={close} />;
}
