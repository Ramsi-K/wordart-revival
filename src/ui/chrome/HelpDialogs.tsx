import type { ReactNode } from 'react';
import { AUTHOR_URL } from './actions';
import { CAPITALS, DIGITS, LOWERCASE, SYMBOLS } from '../../engine/charset';
import { STARTER_FONTS } from '../../fonts/catalog';
import { useStudio } from '../state/StudioContext';
import { SHORTCUTS } from '../shortcuts';
import { Dialog } from './Dialog';

/** Dialog ids opened by the Help menu. */
export const HELP_DIALOGS = ['howto', 'install', 'shortcuts', 'about'] as const;
export type HelpDialogId = (typeof HELP_DIALOGS)[number];
export const isHelpDialog = (id: string): id is HelpDialogId => (HELP_DIALOGS as readonly string[]).includes(id);

function HelpWindow({ title, width, children }: { title: string; width: number; children: ReactNode }) {
  const { dispatch } = useStudio();
  const close = () => dispatch({ type: 'view', change: { dialog: null } });
  return (
    <Dialog title={title} onClose={close} width={width}>
      <div className="help-body">{children}</div>
      <div className="messagebox-buttons">
        <button type="button" data-autofocus onClick={close}>
          OK
        </button>
      </div>
    </Dialog>
  );
}

/** The characters the downloaded font contains (R7.3), read from the engine's character set. */
function CharacterList() {
  return (
    <p>
      The font contains {CAPITALS.length} capitals ({CAPITALS}), {LOWERCASE.length} lowercase letters ({LOWERCASE}), {DIGITS.length} digits ({DIGITS}) and these symbols: {SYMBOLS.split('').join(' ')}
    </p>
  );
}
function HowToUse() {
  return (
    <HelpWindow title="How to use" width={460}>
      <ol className="help-list">
        <li>Pick a starter font in the Font menu.</li>
        <li>Click an effect icon on the toolbar and drag its sliders. The big text and the Alphabet window show every letter changing.</li>
        <li>Use the Text tool to type your own words, and the paint can with the palette to choose colours.</li>
        <li>Choose Font, Name your font…, then press Download font to get a real .otf file.</li>
      </ol>
      <p>
        Colours and sticker styles are for the canvas and the sticker image only, so the downloaded font never contains them.
      </p>
      <CharacterList />
    </HelpWindow>
  );
}

function InstallFont() {
  return (
    <HelpWindow title="Install your font" width={460}>
      <p>Download your font first. It is an .otf file.</p>
      <CharacterList />
      <p>
        <strong>Windows:</strong>
      </p>
      <ol className="help-list">
        <li>Open the Downloads folder and right-click the .otf file.</li>
        <li>Choose Install (or Install for all users).</li>
        <li>Restart any program that is already open, then pick the font by its name.</li>
      </ol>
      <p>
        <strong>macOS:</strong>
      </p>
      <ol className="help-list">
        <li>Double-click the .otf file. Font Book opens.</li>
        <li>Click Install Font.</li>
        <li>Restart any program that is already open, then pick the font by its name.</li>
      </ol>
    </HelpWindow>
  );
}

function Shortcuts() {
  return (
    <HelpWindow title="Keyboard shortcuts" width={420}>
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
    </HelpWindow>
  );
}

function About() {
  return (
    <HelpWindow title="About WordArt Revival" width={500}>
      <p className="about-author">
        <strong>Made by Ramsi K</strong> ·{' '}
        <a href={AUTHOR_URL} target="_blank" rel="noreferrer">ramsi-k.itch.io</a>
      </p>
      <p>Made with Kiro for Kiroween 2026.</p>
      <p>
        The Windows 98 look uses <a href="https://github.com/jdan/98.css" target="_blank" rel="noreferrer">98.css</a> by Jordan Scales (MIT license).
      </p>
      <p>Starter fonts, all under the SIL Open Font License 1.1:</p>
      <ul className="credits-list">
        {STARTER_FONTS.map((f) => (
          <li key={f.id}>
            {f.displayName}: {f.copyright}. {f.designer}. License: SIL Open Font License 1.1.
          </li>
        ))}
      </ul>
    </HelpWindow>
  );
}

/** The four Help menu dialogs (R13.2). */
export function HelpDialog({ id }: { id: HelpDialogId }) {
  if (id === 'howto') return <HowToUse />;
  if (id === 'install') return <InstallFont />;
  if (id === 'shortcuts') return <Shortcuts />;
  return <About />;
}
