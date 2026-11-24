# Tech stack and conventions

- **App:** TypeScript (strict), React, Vite. Static site, no backend.
- **Fonts:** `opentype.js` 2.0 reads both TrueType (`glyf`) and CFF fonts but
  **writes only CFF** (sfnt version `OTTO`, verified in its source). The export
  format is therefore `.otf`, not `.ttf`. A true TTF export would need our own
  `glyf` writer or a conversion step, so it is out of MVP scope. WOFF2 only if a
  suitable library works in the browser.
- Starter fonts may be quadratic (TrueType). Verify that quadratic curves survive
  the round trip into CFF before relying on them.
- **Geometry:** pure TypeScript functions in `src/engine/`, no React imports,
  so they can be unit tested and property tested.
- **Tests:** Vitest. Property-based tests use `fast-check`. Run with `npm test`.
- **Python:** only for dev tooling in `tools/` (fontTools validation). The app
  never needs Python at runtime.
- **Dev MCP:** FontForge MCP (user-level config, not committed), Playwright MCP.

## Commands

- `npm run dev` start the app
- `npm run build` typecheck and build
- `npm test` run all tests
  - The full suite is heavy (property tests export thousands of fonts) and Vitest is capped at 6 workers to save memory, so on this 16 GB machine it can take up to about 30 minutes. Use `timeout 3000 npm test` for the full run, never a shorter timeout, and never run it in the background.
  - While iterating, run only the affected files (`npx vitest run <files>`), then the full suite once before review.
  - Timing tests run separately: `npm run test:perf`.
  - **Spec 5 (UI) tasks 9-13: do NOT run the full suite.** Run `npx vitest run src/ui src/engine/style/golden.test.ts` and `npm run build`. The UI cannot change the engine, and the golden test would catch it if it did. The full suite runs once, in task 14. Reason: the full suite (20-30 min, about 2.7 GB) together with Kiro, the dev server and a browser ran this 16 GB machine out of memory and crashed the IDE twice on Day 3.

## Conventions

- Small modules, explicit types, no `any`.
- Engine functions are pure: glyph data in, new glyph data out.
- Never commit generated fonts, secrets or machine-specific paths.
- `.kiro/` is part of the submission and must never be gitignored.
