// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

vi.mock('./playground/Playground', () => ({ Playground: () => <div>playground stub</div> }));

afterEach(cleanup);

describe('App', () => {
  it('renders the studio window with its title and all regions at /', () => {
    render(<App search="" />);
    expect(screen.getByText('WordArt Revival — Font Playground · made by Ramsi K')).toBeTruthy();
    for (const name of ['Menu bar', 'File toolbar', 'Font toolbar', 'Toolbox', 'Canvas', 'Colour palette']) {
      expect(screen.getByLabelText(name)).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: 'Download font' })).toBeTruthy();
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByText('playground stub')).toBeNull();
  });

  it('keeps the playground reachable at ?playground', () => {
    render(<App search="?playground" />);
    expect(screen.getByText('playground stub')).toBeTruthy();
    expect(screen.queryByText('WordArt Revival — Font Playground · made by Ramsi K')).toBeNull();
  });
});
