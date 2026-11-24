# Review: studio-ui task 1 (Foundations)

Verdict: APPROVED. No blockers.

Evidence (read from diff and coder-notes.md; suites not re-run):
- StudioApp (src/ui/StudioApp.tsx) has the outer 98.css window, title "WordArt Revival — Font Playground" (R1.2), empty menu bar, two toolbar rows, toolbox, canvas, palette row, Download button, status bar. Layout is static (R1.5). Every region has an accessible name; the button has a text name.
- The Download button is disabled, not decorative. Wiring is scheduled in later tasks.
- App.tsx shows the studio at `/` and the playground when `?playground` is present. The mocked-playground test covers both.
- vite.config.ts sets `base: './'`. Playground fetches via `starterFontUrl` (BASE_URL). Tests assert the config base, relative URLs, and that no source file uses an absolute `/fonts/` path. The coder's record says dist/index.html and the CSS font URLs are relative. The test is source-level rather than a build-output test, which is acceptable here because the build was inspected and `npm run build` passed.
- 98.css, jsdom and Testing Library are all MIT and credited in the README. No Microsoft assets. No mobile work.
- `git status` shows no changes in src/engine, src/fonts/catalog.ts or the golden directory. No test was removed or weakened. The include glob only widened.
- Full suite (451/451) and build passed per the coder's record.
- `cssMinify: false` is a documented workaround for a 98.css/lightningcss incompatibility. Cost is about 28 kB of CSS.

Non-blocking note: styles.css is imported globally, so 98.css element styles also reach the dev-only playground. The playground is still functional.
