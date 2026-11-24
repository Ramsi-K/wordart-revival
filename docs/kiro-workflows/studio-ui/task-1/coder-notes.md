# Task 1 (Foundations): coder notes

## What changed
- Dependencies (licenses checked with `npm view <pkg> license`, all MIT):
  `98.css` 0.1.21 (runtime); dev: `jsdom`, `@testing-library/react`,
  `@testing-library/dom` (peer of the React package), `@testing-library/user-event`.
  `fflate` not added yet (only needed for the itch zip, task 15+). Credits added to README.
- `src/ui/StudioApp.tsx` + `src/ui/styles.css`: outer 98.css window filling the
  page, title bar "WordArt Revival — Font Playground", empty menu bar, File and
  Effects toolbar rows, toolbox, cream canvas, palette row, Download font button
  (disabled until task 5 wires it), status bar "Ready". Visible focus outline.
- `src/App.tsx`: renders `StudioApp`; `?playground` renders the old Playground.
- `vite.config.ts`: `base: './'`; `build.cssMinify: false` (see below); test
  include widened to `src/**/*.test.{ts,tsx}`.
- `src/fonts/url.ts`: `starterFontUrl(starter, base = import.meta.env.BASE_URL)`.
  Playground now fetches through it (the only change in Playground.tsx).
- Tests: `src/App.test.tsx` (jsdom via file comment; studio renders all regions;
  `?playground` renders the playground, mocked to avoid font fetches);
  `src/fonts/url.test.ts` (config base is `./`, URL follows BASE_URL, no source
  file fetches an absolute `/fonts/` path).
- Design note added to `.kiro/specs/studio-ui/design.md` ("Implementation notes").

## Decisions / surprises
- 98.css 0.1.21 ships `@media (not(hover))`; Vite 8's lightningcss minifier
  rejects it and the build fails. Chose `build.cssMinify: false` (CSS is 27.9 kB,
  4.8 kB gzip) over patching or copying 98.css. Recorded in design.md.
- The Download button is rendered disabled: task 1 lists it as skeleton and
  "every button does something" (R2.8) is enforced in task 4/5; a disabled
  button is honest rather than decorative.
- jsdom is selected per file with `// @vitest-environment jsdom`; the default
  environment stays node so engine tests are unaffected.

## What I ran
- `npx vitest run src/App.test.tsx src/fonts/url.test.ts`: 2 files, 5 tests passed (2.6 s).
- `npm run build` (tsc + vite build): passed. Only the existing >500 kB chunk warning.
  `dist/index.html` uses `./assets/...`; CSS fonts are `url(./ms_sans_serif-*.woff)`;
  `dist/fonts/<6 starters>` copied.
- Full suite `npx vitest run --reporter=verbose` (same as `npm test`):
  27 files, 451 of 451 passed, 465 s. `golden.test.ts` passed, unchanged.
  Two earlier full runs timed out (900 s and 1700 s limits) while other heavy
  processes were running on the machine; the third, uncontended run passed.
- `git status` shows no changes in `src/engine/`, `src/fonts/catalog.ts` or the golden directory.
- `npm run test:perf` not run (not affected by this task).
