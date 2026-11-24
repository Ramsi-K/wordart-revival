/** The app's own small icon, the same drawing as public/favicon.svg: a melting white "A" on purple. */
export function AppIcon() {
  return (
    <svg className="app-icon" width="22" height="22" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="30" height="30" rx="5" fill="#7a1fa2" />
      <path fill="#fff" fillRule="evenodd" d="M16 4 L26.5 23.5 H21.6 L19.7 19.6 H12.3 L10.4 23.5 H5.5 Z M16 10.4 L13.7 16.4 H18.3 Z" />
      <path fill="#fff" d="M6.6 23 h3 v3.4 a1.5 1.5 0 0 1 -3 0 z M22.2 23 h3.2 v5.4 a1.6 1.6 0 0 1 -3.2 0 z M14.8 19 h2.4 v2.9 a1.2 1.2 0 0 1 -2.4 0 z" />
    </svg>
  );
}
