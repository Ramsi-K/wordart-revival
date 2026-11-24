# Task 13 coder notes
Changes: `tools/zip-itch.mjs`, `zip:itch` script, fflate dev dep (MIT), `.github/workflows/pages.yml`, README (links, Publishing section, fflate credit), `.gitignore` (`/wordart-revival-itch.zip`), design.md note. Nothing committed.

Ran:
- `npm run zip:itch`: exit 0; build passed (tsc + vite); output `wordart-revival-itch.zip: 25 files, 735 KiB` at repo root (752796 bytes). index.html at zip root, asset paths relative (`./assets/...`). Zip is gitignored.
- `npx vitest run src/ui src/engine/style/golden.test.ts`: 24 files, 331 tests passed (golden unchanged).
- Full `npm test` NOT run: tech steering forbids it for spec 5 UI tasks 9-13 (memory crash); it runs in task 14.
Placeholder: itch URL in README (ramsi-k.itch.io/wordart-revival) is assumed.
