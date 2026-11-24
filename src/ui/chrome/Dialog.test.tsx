// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';
import { MessageBox } from './MessageBox';
afterEach(cleanup);
describe('Dialog (R13.2)', () => {
  it('is a labelled modal dialog and focuses its first control', () => {
    render(
      <Dialog title="Hello" onClose={() => {}}>
        <button type="button">One</button>
      </Dialog>,
    );
    const d = screen.getByRole('dialog', { name: 'Hello' });
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  });
  it('traps Tab and Shift+Tab inside the dialog', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Outside</button>
        <Dialog title="T" onClose={() => {}}>
          <button type="button">A</button>
          <button type="button">B</button>
        </Dialog>
      </>,
    );
    const names = () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent;
    const seen = new Set<string | null | undefined>();
    for (let i = 0; i < 8; i++) {
      seen.add(names());
      await user.tab();
    }
    expect(seen.has('Outside')).toBe(false);
    expect([...seen].sort()).toEqual(['A', 'B', 'Close']);
    await user.tab({ shift: true });
    expect(document.activeElement?.closest('[role=dialog]')).not.toBeNull();
  });
  it('Escape and the close button call onClose; focus returns to the opener', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { unmount } = render(
      <>
        <button type="button">Opener</button>
      </>,
    );
    screen.getByRole('button', { name: 'Opener' }).focus();
    unmount();
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const r = render(
      <Dialog title="T" onClose={onClose}>
        <p>x</p>
      </Dialog>,
    );
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
    r.unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});
describe('MessageBox', () => {
  it('shows its text and answers with the chosen button value', async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(
      <MessageBox
        title="Quit"
        message="Are you sure?"
        icon="question"
        buttons={[
          { label: 'Yes', value: 'yes' },
          { label: 'No', value: 'no' },
        ]}
        onChoose={onChoose}
      />,
    );
    expect(screen.getByText('Are you sure?')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Yes' }));
    await user.click(screen.getByRole('button', { name: 'No' }));
    expect(onChoose).toHaveBeenLastCalledWith('no');
    await user.keyboard('{Escape}');
    expect(onChoose).toHaveBeenLastCalledWith('close');
  });
  it('defaults to a single OK button', async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(<MessageBox title="Note" message="Done" onChoose={onChoose} />);
    await user.click(screen.getByRole('button', { name: 'OK' }));
    expect(onChoose).toHaveBeenCalledWith('ok');
  });
});
