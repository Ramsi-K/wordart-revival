// Colour palette (R8.1, R8.2): 28 classic Paint colours in two rows of 14 (top row first). Left
// click sets the primary colour, right click the secondary colour; either also picks the Fill tool.
// Each colour change is one undo step.
import { setArmedColour } from '../controls/effectGroups';
import { useStudio } from '../state/StudioContext';
import type { Colors } from '../state/studio';

export const PALETTE: readonly { name: string; hex: string }[] = [
  { name: 'Black', hex: '#000000' }, { name: 'Dark grey', hex: '#808080' },
  { name: 'Dark red', hex: '#800000' }, { name: 'Olive', hex: '#808000' },
  { name: 'Dark green', hex: '#008000' }, { name: 'Teal', hex: '#008080' },
  { name: 'Navy', hex: '#000080' }, { name: 'Purple', hex: '#800080' },
  { name: 'Khaki', hex: '#808040' }, { name: 'Dark teal', hex: '#004040' },
  { name: 'Azure', hex: '#0080ff' }, { name: 'Dark blue', hex: '#004080' },
  { name: 'Violet', hex: '#4000ff' }, { name: 'Brown', hex: '#804000' },
  { name: 'White', hex: '#ffffff' }, { name: 'Light grey', hex: '#c0c0c0' },
  { name: 'Red', hex: '#ff0000' }, { name: 'Yellow', hex: '#ffff00' },
  { name: 'Green', hex: '#00ff00' }, { name: 'Cyan', hex: '#00ffff' },
  { name: 'Blue', hex: '#0000ff' }, { name: 'Magenta', hex: '#ff00ff' },
  { name: 'Light yellow', hex: '#ffff80' }, { name: 'Spring green', hex: '#00ff80' },
  { name: 'Light cyan', hex: '#80ffff' }, { name: 'Periwinkle', hex: '#8080ff' },
  { name: 'Rose', hex: '#ff0080' }, { name: 'Orange', hex: '#ff8040' },
];

export function Palette() {
  const { state, dispatch } = useStudio();
  const { colors } = state.history.present;
  const armed = state.view.armedColour;
  // A sticker colour swatch that is waiting gets the next palette click (R9a.6).
  const give = (hexColour: string): boolean => {
    if (armed === null) return false;
    dispatch({ type: 'doc', change: setArmedColour(state.history.present, armed, hexColour) });
    dispatch({ type: 'view', change: { armedColour: null } });
    return true;
  };
  const pick = (next: Colors) => {
    dispatch({ type: 'doc', change: { colors: next } });
    dispatch({ type: 'view', change: { tool: 'fill' } });
  };
  return (
    <div className="palette" role="group" aria-label="Colour palette" onContextMenu={(e) => e.preventDefault()}>
      <div className="palette-current" role="img" aria-label="Current colours">
        <span className="palette-secondary" data-testid="secondary-swatch" style={{ background: colors.secondary }} />
        <span className="palette-primary" data-testid="primary-swatch" style={{ background: colors.primary }} />
      </div>
      <div className="palette-grid">
        {PALETTE.map((c) => (
          <button
            key={c.hex}
            type="button"
            className="palette-swatch"
            aria-label={c.name}
            title={`${c.name}: left click for the first colour, right click for the second colour`}
            style={{ background: c.hex }}
            onClick={() => give(c.hex) || pick({ ...colors, primary: c.hex })}
            onContextMenu={(e) => {
              e.preventDefault();
              give(c.hex) || pick({ ...colors, secondary: c.hex });
            }}
          />
        ))}
      </div>
    </div>
  );
}
