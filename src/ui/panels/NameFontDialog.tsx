import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { resolveFamilyName } from '../../engine/naming';
import { Dialog } from '../chrome/Dialog';
import { downloadBlob } from '../chrome/download';
import { buildFontFile, starterInfo } from '../font/build';
import { useStudio } from '../state/StudioContext';

/**
 * Asks for the font name (R12.1), checking it with `resolveFamilyName` as the user types (spec 1
 * R3.3, R3.4 messages). With `download` it builds and downloads `<PostScript name>.otf`;
 * without (Font → Name your font…) it only remembers the name.
 */
export function NameFontDialog({ download }: { download: boolean }) {
  const { state, dispatch } = useStudio();
  const doc = state.history.present;
  const info = starterInfo(doc.starter);
  const [name, setName] = useState(() => {
    if (state.view.fontName) return state.view.fontName;
    const d = resolveFamilyName('', info);
    return d.ok ? d.names.familyName : '';
  });
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const inputId = useId();
  const messageId = useId();
  const result = resolveFamilyName(name, info);
  const close = () => dispatch({ type: 'view', change: { dialog: null } });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!result.ok || busy) return;
    const { names } = result;
    if (!download) {
      dispatch({ type: 'view', change: { dialog: null, fontName: name, notice: `Your font will be called ${names.familyName}.` } });
      return;
    }
    setBusy(true);
    setFailure(null);
    const file = names.postScriptName + '.otf';
    buildFontFile(doc, names).then(
      (blob) => {
        downloadBlob(blob, file);
        dispatch({ type: 'view', change: { dialog: null, fontName: name, notice: `Downloaded ${file}` } });
      },
      (err: unknown) => {
        setBusy(false);
        setFailure(`The font could not be built: ${err instanceof Error ? err.message : String(err)}`);
      },
    );
  };

  return (
    <Dialog title={download ? 'Download font' : 'Name your font'} onClose={close} width={400}>
      <form onSubmit={onSubmit}>
        <div className="field-row-stacked">
          <label htmlFor={inputId}>Font name</label>
          <input
            id={inputId}
            type="text"
            data-autofocus
            value={name}
            maxLength={64}
            aria-describedby={messageId}
            aria-invalid={!result.ok}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <p id={messageId} className={result.ok ? 'name-ok' : 'name-error'} role={result.ok ? undefined : 'alert'}>
          {result.ok ? `File name: ${result.names.postScriptName}.otf` : result.error.message}
        </p>
        {failure && <p className="name-error" role="alert">{failure}</p>}
        <div className="messagebox-buttons">
          <button type="submit" disabled={!result.ok || busy}>
            {busy ? 'Building…' : download ? 'Download' : 'OK'}
          </button>
          <button type="button" onClick={close}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
