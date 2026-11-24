import { Dialog } from './Dialog';
export type MessageIcon = 'info' | 'warning' | 'error' | 'question';
export type MessageButton = { label: string; value: string };
const GLYPH: Record<MessageIcon, string> = { info: 'i', warning: '!', error: '×', question: '?' };
export type MessageBoxProps = {
  title: string;
  message: string;
  icon?: MessageIcon;
  /** Defaults to a single OK. The first button has focus. */
  buttons?: readonly MessageButton[];
  /** Called with the chosen button value, or "close" for Escape and the title bar close button. */
  onChoose: (value: string) => void;
};
/** A Dialog with an icon, text and OK or Yes/No buttons. Escape and the title bar close button answer "close". */
export function MessageBox({ title, message, icon = 'info', buttons = [{ label: 'OK', value: 'ok' }], onChoose }: MessageBoxProps) {
  return (
    <Dialog title={title} onClose={() => onChoose('close')}>
      <div className="messagebox">
        <span className={`messagebox-icon messagebox-${icon}`} aria-hidden="true">
          {GLYPH[icon]}
        </span>
        <p className="messagebox-text">{message}</p>
      </div>
      <div className="messagebox-buttons">
        {buttons.map((b, i) => (
          <button key={b.value} type="button" data-autofocus={i === 0 ? '' : undefined} onClick={() => onChoose(b.value)}>
            {b.label}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
