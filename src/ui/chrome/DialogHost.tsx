import { useStudio } from '../state/StudioContext';
import { ACTIONS, PENDING_PREFIX } from './actions';
import { HelpDialog, isHelpDialog } from './HelpDialogs';
import { MessageBox } from './MessageBox';
import type { MessageIcon } from './MessageBox';
import { GalleryDialog } from './GalleryDialog';
import { SaveAsDialog, ShareDialog } from './FileDialogs';
import { NameFontDialog } from '../panels/NameFontDialog';

const MESSAGE = /^(error|warning|info):([\s\S]*)$/;
/** Renders whatever `view.dialog` names. Later tasks add their dialogs here. */
export function DialogHost() {
  const { state, dispatch } = useStudio();
  const id = state.view.dialog;
  if (id === null) return null;
  const close = () => dispatch({ type: 'view', change: { dialog: null } });
  if (isHelpDialog(id)) return <HelpDialog id={id} />;
  if (id === 'gallery') return <GalleryDialog />;
  if (id === 'saveAs') return <SaveAsDialog />;
  if (id === 'share') return <ShareDialog />;
  if (id === 'nameFont' || id === 'nameFont:name') return <NameFontDialog download={id === 'nameFont'} />;
  if (id === 'quit') {
    return (
      <MessageBox
        title="WordArt Revival"
        icon="question"
        message="Are you sure you want to quit WordArt Revival?"
        buttons={[
          { label: 'Yes', value: 'yes' },
          { label: 'No', value: 'no' },
        ]}
        onChoose={(v) => dispatch({ type: 'view', change: v === 'yes' ? { dialog: null, quit: true } : { dialog: null } })}
      />
    );
  }
  const m = MESSAGE.exec(id);
  if (m) return <MessageBox title="WordArt Revival" icon={m[1] as MessageIcon} message={m[2]} onChoose={close} />;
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
