import { defineConfig } from 'vitest/config';

// Separate config so the export script never runs as part of `npm test`.
export default defineConfig({
  test: { environment: 'node', include: ['tools/pixel-ladder.ts', 'tools/golden-sheets.ts', 'tools/export-starters.ts', 'tools/make-golden.ts', 'tools/export-effects.ts'] },
});
