# Tasks: Studio UI

Each task leaves `npm test` and `npm run build` passing and the app usable at
`/` (the playground stays at `?playground`). Engine code and golden examples
are not changed. Requirements refer to `requirements.md`, design to `design.md`.

- [x] 1. Foundations
  - Add 98.css; `src/ui/` skeleton with `StudioApp` (outer window, title bar text, empty menu bar, toolbar rows, toolbox, canvas area, palette row, Download button, status bar) replacing the playground at `/`; playground at `?playground`.
  - `base: './'` and font fetching through `BASE_URL`.
  - Tests: app renders; playground still reachable; build output loads fonts with relative paths.
  - _Requirements: R1.1, R1.2, R1.5, R16.1_

- [x] 2. State, undo/redo, persistence
  - `state/studio.ts`, `state/history.ts`, `state/persist.ts` as in the design; autosave and `#s=` loading wired into `StudioApp`.
  - Tests: pure reducer, history and persistence tests, including the two properties.
  - _Requirements: R10, R11.3, R11.4_

- [x] 3. Live font and canvas
  - `useStarter`, `useEditedFont`, `Canvas`, `TextBox` (move, resize, fit, wrap, stay inside), zoom and pan, caption, Show original outline. Default Bungee + "MAKE SOME MISCHIEF" in purple.
  - Measure R15 timings; move to a worker only if needed, and record the numbers in the DevLog.
  - _Requirements: R6, R15.1_

- [x] 4. Menus, dialogs, status bar, shortcuts
  - `MenuBar` (all six menus from one table, keyboard navigation, greyed items), `Dialog`, `MessageBox`, `StatusBar` hints, `shortcuts.ts`.
  - Tests: menu keyboard navigation; table-driven "every item does something" test.
  - _Requirements: R2, R13.1, R14_

- [x] 5. File actions and downloads
  - New (opens the gallery once task 10 lands; until then loads Blank), Open style, Save style, Save as, Share link, Download font with `NameFontDialog`, Export sticker. File toolbar row.
  - Tests: file round-trip through the UI; name dialog shows reserved-name messages; sticker export produces a PNG blob with transparent background.
  - _Requirements: R3.1, R11.1, R11.2, R12_

- [x] 6. Effects toolbar, live icons and pop-outs
  - `effectGroups.ts`, `icons.ts`, `Popout`, `FloatingWindow` pinning, `Field` controls with one undo step per drag, Reset per effect, Effects menu.
  - Tests: groups table covers every `STYLE_RANGES` control; pop-out open/pin/Escape; a drag is one undo step.
  - _Requirements: R2.6, R3.2-R3.5, R4_

- [x] 7. Toolbox
  - Select, Text, Hand, Zoom, Shapes and Holes dropdowns, Surprise me.
  - Tests: each tool changes `view.tool` or the style as described; Surprise uses `surprise(seed)`.
  - _Requirements: R5_

- [x] 8. Alphabet window
  - Floating, draggable, closeable, edge highlighting on hover.
  - _Requirements: R7_

- [x] 9. Colour palette
  - 28 colours, primary and secondary. Clicking a colour switches to the Fill tool (paint-can cursor, also in the toolbox).
  - Fill: click letters sets text colour, click background sets background colour; left = primary, right = secondary; one undo step each; saved in the doc. Canvas, Alphabet and sticker use them.
  - _Requirements: R8_

- [x] 10. Sticker styles, WordArt Gallery, Download sticker
  - Sticker style data (shape, fill, outline, depth, shadow) in the doc, style file and share link; defaults change nothing.
  - Pure layout function for Straight + 12 shapes (R9a.1), shaping the whole multi-line text box as one block, with property tests; canvas renderer for fill, outline, 3D depth and shadow.
  - Sticker toolbar group with Shape, Fill, Outline, Depth and Shadow pop-outs; paint can sets solid fill.
  - `presets.ts`: 12 presets (4 goldens + Ramsi's 8), each font + font style + its own sticker style (R9.5). `GalleryDialog`, File → New.
  - Download sticker (.png) button next to Download font; PNG uses the full sticker style, cropped to the drawn letters plus outline, depth and shadow, with no extra border.
  - Tests: every preset passes `readStyle` with no warnings and has a unique shape; tiles render; layout properties; sticker crop includes depth and shadow.
  - Screenshot the gallery with Playwright for Ramsi.
  - _Requirements: R9, R9a, R12.2_
- [x] 11. Title bar buttons and app icon
  - Music (Web Audio loop), Fullscreen, Quit dialog and QuitScreen with Restart, app icon.
  - Ramsi (Day 3): every title-bar button must really work, including when the app is embedded on itch.io (fullscreen inside an iframe: handle a refused request with a clear message, and document that the itch.io page needs its fullscreen option enabled).
  - _Requirements: R1.3, R1.4_

- [x] 12. Help and credits
  - How to use, Install your font, Keyboard shortcuts, About.
  - _Requirements: R13.2_

- [x] 13. Publishing
  - `npm run zip:itch`, `.github/workflows/pages.yml`, README links.
  - _Requirements: R16_

- [ ] 14. Browser validation (manual, with Ramsi)
  - Full click-through in the browser (Playwright MCP if available), R15 timings, itch.io upload test, Ramsi's sign-off.
  - _Requirements: all_
