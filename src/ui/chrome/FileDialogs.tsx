import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import { shareUrl } from '../state/persist';
import { useStudio } from '../state/StudioContext';
import { saveStyle } from './actions';
import { Dialog } from './Dialog';
import { cleanFileName, copyText } from './download';

/** Save style as… (R11.1): asks for a file name, then saves. */
export function SaveAsDialog() {
  const studio = useStudio();
  const { state, dispatch } = studio;
  const [name, setName] = useState(state.view.fileName);
  const inputId = useId();
  const close = () => dispatch({ type: 'view', change: { dialog: null } });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    dispatch({ type: 'view', change: { dialog: null } });
    saveStyle(studio, cleanFileName(name, state.view.fileName));
  };
  return (
    <Dialog title="Save style as" onClose={close} width={380}>
      <form onSubmit={onSubmit}>
        <div className="field-row-stacked">
          <label htmlFor={inputId}>File name</label>
          <input id={inputId} type="text" data-autofocus value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <p>The style is saved as a .json file you can open again later.</p>
        <div className="messagebox-buttons">
          <button type="submit">Save</button>
          <button type="button" onClick={close}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Share link (R11.3): copies a URL with the whole style in its `#` part, and shows it. */
export function ShareDialog() {
  const { state, dispatch } = useStudio();
  const [url] = useState(() => shareUrl(state.history.present, window.location.href));
  const [copied, setCopied] = useState<boolean | null>(null);
  const inputId = useId();
  const close = () => dispatch({ type: 'view', change: { dialog: null } });
  const copy = () => copyText(url).then(setCopied);
  useEffect(() => {
    let live = true;
    copyText(url).then((ok) => live && setCopied(ok));
    return () => {
      live = false;
    };
  }, [url]);
  return (
    <Dialog title="Share link" onClose={close} width={440}>
      <div className="field-row-stacked">
        <label htmlFor={inputId}>Link to this style</label>
        <input id={inputId} type="text" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      </div>
      <p role="status">
        {copied === null ? 'Copying…' : copied ? 'The link is copied to the clipboard.' : 'Select the link and press Ctrl+C to copy it.'}
      </p>
      <div className="messagebox-buttons">
        <button type="button" data-autofocus onClick={close}>
          OK
        </button>
        <button type="button" onClick={copy}>
          Copy again
        </button>
      </div>
    </Dialog>
  );
}
