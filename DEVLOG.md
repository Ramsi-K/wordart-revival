# DevLog

Newest entry first. Written by Kiro with Ramsi, for the Kiroween 2026 hackathon.

## Day 1 (night): Risk checks with FontForge MCP

**Done**

- Ran the two risk checks from spec 1. Full method and numbers:
  `.kiro/specs/glyph-model/research.md`.
- Quadratic curves survive: `opentype.js` converts TrueType `Q` curves to CFF
  `C` curves. Contour counts and advance widths matched exactly on 8 test
  letters, with at most 0.03% area change from integer rounding.
- **Bug caught before writing any app code:** FontForge flagged every exported
  letter as self-intersecting. The same letters in the source font validated
  clean, which ruled out the font itself. The cause was zero-length line
  segments that the TrueType parser emits and the CFF writer copies. Removing
  them fixed every report.
- Winding settled with two references: FontForge validation and Adobe's Source
  Sans 3 (a professionally made CFF font). Both say outer contours run
  counter-clockwise in CFF. The library writes whatever direction it receives,
  so our exporter has to reverse contours.
- Updated the spec (two new load rules, two new properties) and `font-engine.md`.

**Kiro features used**

- MCP: FontForge MCP `ff_open_font`, `ff_validate`, `ff_python` and
  `ff_close_font`. Validation found the zero-length segment bug. Re-parsing
  with the same library would not have found it, because the library reads its
  own output consistently.
- Spec-driven development: the risk checks answered the spec's open questions,
  and the answers became requirements before any design or code.

**Surprises**

- Node scripts exited with "stdout is not a tty" when output was redirected in
  this shell. Writing to a log file worked.

**Next**

- Starter font shortlist, then the spec 1 design.

## Day 1 (evening): First spec

**Done**

- Wrote `.kiro/specs/glyph-model/requirements.md`. Order used: requirements
  first, then short risk checks that answer the spec's open questions, then the
  design. Research that informs the design is part of spec work, not a
  departure from it.
- The engine is split into small specs, with a walking skeleton first: load a
  font, hold it in a normalized model, export it again. Edge groups, sliders and
  shape choices come after that works end to end.
- Five requirements (load, model, export, round trip, font metadata) in EARS
  style, plus five named properties for property-based tests.
- The two risk checks (quadratic to CFF, CFF winding direction) are listed as
  open questions. They run before the design, so the design is not guesswork.

**Kiro features used**

- Spec-driven development (requirements first), steering (`specs.md` conventions).

**Next**

- Run the two risk checks with FontForge MCP and the library, then write the design.

## Day 1 (later): Hooks and scoped steering

**Done**

- Read the current Kiro docs for hooks, steering and skills before writing any
  config. Hooks now use the v1 JSON schema (`trigger`, `matcher`, `action`) in
  `.kiro/hooks/`. Many older tutorials show a different, outdated format.
- Four hooks:
  - `test-engine-on-save` runs Vitest when a file in `src/engine/` is saved.
  - `guard-kiro-not-ignored` runs `tools/check-kiro-not-ignored.mjs` when
    `.gitignore` is saved. The rules require `.kiro/` to be committed.
  - `devlog-after-task` asks the agent to log each finished spec task.
  - `font-license-check` asks the agent to verify license files whenever a
    font is added to `public/fonts/`.
- Four more steering docs with different inclusion modes: `structure.md`
  (always), `testing.md` (only when a `*.test.ts` file is in play), `design.md`
  (only for UI and CSS files) and `specs.md` (auto, matched by description).

**Kiro features used**

- Hooks (command and agent actions), steering inclusion modes, web docs lookup.

**Review fixes (same day)**

- An outside review found three weaknesses. All three were real.
- Edge groups: the steering said a group edit leaves "other contours" unchanged,
  but a group like "bottom edges of A" is part of a contour. `font-engine.md`
  now defines groups as segments, defines join anchors, and says the exact join
  rules must be written as testable rules in the edge-group spec.
- Winding: the steering claimed one winding direction for everything. TrueType
  and CFF use opposite directions for outer contours. The docs now define one
  internal convention (normalize on load) and a separate export convention
  (CFF direction), to be verified with FontForge `ff_validate`. Export checks
  now compare glyph count and advance widths against the edited font, because a
  proportion control may change widths on purpose.
- Guard script: it checked four sample paths and would have reported success if
  git failed. It now checks every file under `.kiro/` plus probe paths, and
  exits 2 when git itself fails. Tested three cases: clean (exit 0), a `*.json`
  ignore rule (exit 1, lists the files) and run outside a repo (exit 2).

**Checked**

- All hook JSON parses and each matcher regex accepts the intended paths on
  both `/` and `\` separators and rejects the others.
- **Verified in the IDE with temporary marker hooks (since deleted):**
  - `PostFileSave` fired when the agent edited `src/engine/index.ts`. The event
    JSON carried `file_path`, and the same regex as `test-engine-on-save` matched
    the forward-slash path. It did not fire on the first write that created the
    file, only on the later edit.
  - `PostFileCreate` fired when the agent created a file in `public/fonts/`. The
    real `font-license-check` agent hook also fired and injected its prompt. The
    file was a fake probe with no license, so the correct result was to refuse to
    bundle it. I deleted it.
- Not yet seen: what a command hook looks like when it fails. The marker hooks
  printed nothing, so I have no evidence about how `test-engine-on-save` reports
  a failing test. Test that by breaking a test on purpose once engine tests exist.
- `PostTaskExec` is still unverified. It appears in the "What's new in IDE 1.0" hooks page but not in the
  main trigger reference, so it is the hook most likely to be wrong. It is the
  first one to verify when the first spec task finishes.

**Next**

- Font shortlist and the quadratic-to-CFF round-trip test.
- First spec: glyph loading and edge-group classification.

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
