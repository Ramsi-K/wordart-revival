---
inclusion: always
---

# Project structure

- `src/engine/` pure font geometry and export logic. No React, no DOM.
- `src/ui/` React components (created with the UI spec).
- `src/fonts/` starter font loading and metadata.
- `public/fonts/<font-name>/` bundled starter font files plus their license and credit.
- `tools/` Python and Node dev scripts. Not shipped in the app.
- `.kiro/steering/` always-on and scoped steering docs.
- `.kiro/specs/<feature>/` requirements, design and tasks for each feature.
- `.kiro/hooks/` automation hooks (v1 JSON schema).
- `.kiro/skills/` reusable skills.
- `DEVLOG.md` development log, newest entry first.

Tests live next to the code as `*.test.ts`. Property tests use `fast-check`.
