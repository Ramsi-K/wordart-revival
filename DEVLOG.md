# DevLog

Newest entry first. Written by Kiro with Ramsi, for the Kiroween 2026 hackathon.

## Day 1: Project scaffold

**Done**

- Chose the project shape: a browser font editor (TypeScript, React, Vite) that
  edits open-licensed starter fonts and exports an installable OpenType (.otf) font. No in-app AI.
  Kiro assists the development, not the product.
- Rejected Blender: it is a desktop tool and judges could not run it from a URL.
- Verified and connected the FontForge MCP (MIT, tested on Windows). `ff_status`
  reported FontForge 20251009. It is a dev-time inspection tool, not an app dependency.
- Scaffolded the repo: MIT license, `.gitignore` that never touches `.kiro/`,
  Vite app, Vitest plus fast-check, Python `fontTools` validation script,
  four steering docs (product, tech, font-engine, devlog).

**Kiro features used**

- MCP: FontForge MCP, connected through the user-level config.
- Steering: first four docs written at project start.
- Web search and page fetch to vet the MCP before install.

**Surprises**

- My first scaffold attempt (`npm create vite`) hung waiting on a prompt, so I
  wrote the config files by hand instead.
- Kiro blocked my writes to its own settings folder, so the MCP entry was added by Ramsi.

**Design decisions**

- Controls come in three kinds: sliders, edge groups and shape choices, because
  fonts differ in construction and not only in stroke weight.
- Starter fonts will be compared on construction, proportions, contrast,
  openings, endings and spacing. Playwright MCP is planned for UI checks.

**Next**

- Shortlist 4 to 6 open-licensed starter fonts with different letter construction.
- First spec: glyph loading and edge-group classification.
