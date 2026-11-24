import './styles.css';

export const APP_TITLE = 'WordArt Revival — Font Playground';

/** Outer Windows 98 style program window. Panels are filled in by later tasks. */
export function StudioApp() {
  return (
    <div className="window studio" role="application" aria-label="WordArt Revival">
      <div className="title-bar">
        <div className="title-bar-text">{APP_TITLE}</div>
      </div>
      <div className="window-body studio-body">
        <div className="studio-menubar" role="menubar" aria-label="Menu bar" />
        <div className="studio-toolbar" role="toolbar" aria-label="File toolbar" />
        <div className="studio-toolbar" role="toolbar" aria-label="Effects toolbar" />
        <div className="studio-main">
          <aside className="studio-toolbox" aria-label="Toolbox" />
          <main className="studio-canvas" aria-label="Canvas" />
        </div>
        <div className="studio-bottom">
          <div className="studio-palette" role="group" aria-label="Colour palette" />
          <button type="button" disabled>
            Download font
          </button>
        </div>
        <div className="status-bar" role="status">
          <p className="status-bar-field">Ready</p>
        </div>
      </div>
    </div>
  );
}
