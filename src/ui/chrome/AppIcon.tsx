/** The app's own small icon: a purple tile with a white "A", drawn in-app. */
export function AppIcon() {
  return (
    <svg className="app-icon" width="22" height="22" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <rect x="0.5" y="0.5" width="15" height="15" fill="#7a1fa2" stroke="#000" />
      <path d="M8 3 L12.5 13 H10.7 L9.8 10.8 H6.2 L5.3 13 H3.5 Z M8 6.2 L6.8 9.3 H9.2 Z" fill="#fff" fillRule="evenodd" />
    </svg>
  );
}
