# Design: Studio UI

Implements `requirements.md`. Uses the engine as is: `applyStyle`,
`readStyle`, `STYLE_RANGES`, `surprise`, `highlightEdges` from
`src/engine/style/`, `loadFont`, `exportFont`, `resolveFamilyName` from
`src/engine/`, and `STARTER_FONTS` from `src/fonts/catalog.ts`. Visual rules:
`.kiro/steering/design.md`.

## Architecture

```
src/ui/
  StudioApp.tsx          outer program window, title bar, layout grid
  state/
    studio.ts            state type, reducer, actions (pure, tested)
    history.ts           undo/redo with transactions (pure, tested)
    persist.ts           localStorage autosave, share-link encode/decode, style files (pure, tested)
  font/
    useStarter.ts        fetch + loadFont per starter, cached
    useEditedFont.ts     applyStyle + exportFont + FontFace, debounced
    icons.ts             live "A" icons per effect, cached per starter
  chrome/
    TitleBar.tsx  MenuBar.tsx  Toolbar.tsx  Toolbox.tsx  StatusBar.tsx
    Popout.tsx  FloatingWindow.tsx  Dialog.tsx  MessageBox.tsx
  panels/
    Canvas.tsx  TextBox.tsx  AlphabetWindow.tsx  Palette.tsx
    GalleryDialog.tsx  NameFontDialog.tsx  HelpDialogs.tsx  QuitScreen.tsx
  controls/
    effectGroups.ts      one entry per control group: id, label, icon demo style, pop-out fields
    Field.tsx            slider + number spinner, chips, toggle, reroll
  presets.ts             12 presets: 4 golden examples + Ramsi's 8, each with a sticker style
  music.ts               Web Audio chiptune loop
  shortcuts.ts           keyboard shortcuts
  styles.css             98.css import + app layout and tweaks
```

`App.tsx` renders `StudioApp`. The playground stays available at
`?playground` as a developer tool (no link to it in the UI).

### State (`state/studio.ts`)

```ts
type Doc = {
  // everything undoable (R10.1)
  starter: string; // catalog id, default 'bungee'
  style: Style;
  text: string; // default 'MAKE SOME MISCHIEF'
  colors: { primary: string; secondary: string }; // default purple #7a1fa2, white
  box: { x: number; y: number; w: number; h: number }; // canvas units
};
type View = {
  // not undoable
  tool: 'select' | 'text' | 'hand' | 'zoom';
  zoom: number;
  pan: { x: number; y: number };
  openPopout: GroupId | null;
  pinned: { id: GroupId; x: number; y: number }[];
  alphabet: { open: boolean; x: number; y: number };
  showOriginal: boolean;
  statusBar: boolean;
  hover: string | null;
  dialog: DialogId | null;
  music: boolean;
  quit: boolean;
};
```

One `useReducer` over `{ history: History<Doc>, view: View }`. Components get
state and `dispatch` through one React context. No state library.

### Undo and redo (`state/history.ts`)

`History<T> = { past: T[]; present: T; future: T[] }`, capped at 100 past
entries (R10.1). Actions:

- `commit(next)`: push `present` to `past`, clear `future`.
- `preview(next)`: replace `present` without touching `past` (used while a
  slider is being dragged).
- `begin()` / `end()`: `begin` remembers the current `present` as the
  transaction start; `end` pushes that start to `past` once if `present`
  changed. Sliders call `begin` on pointer down and `end` on pointer up, so a
  drag is one undo step (R10.2). Keyboard changes to a slider commit directly.

### Live font (`font/useEditedFont.ts`)

1. `useStarter(id)` fetches `${import.meta.env.BASE_URL}fonts/<id>/<file>`
   (relative base, R16) and runs `loadFont`, cached in a module-level `Map`.
2. `useMemo(() => applyStyle(starter, style))` gives the edited model, used
   directly by the Alphabet window (SVG paths, like the playground).
3. An effect, debounced with `requestAnimationFrame` plus 80 ms, runs
   `exportFont` and loads the bytes as a `FontFace` named
   `WRLive<counter>`, then deletes the previous face. The canvas uses that
   family (R6.1). While a new face loads, the old one stays on screen, so
   dragging never flickers.
4. If R15 targets are missed for Creepster with heavy effects, move steps 2-3
   into a Web Worker (`font/worker.ts`). Decide in task 3 by measuring, record
   in the DevLog.

### Canvas and text box (R6)

- Canvas: a cream (`#fffbe8`) area of fixed logical size 1200 × 700 units,
  scaled by `zoom` and offset by `pan`, inside a scrollable viewport with
  98.css scroll bars.
- `TextBox`: an absolutely positioned div at `box`, with 8 handles. The text
  is drawn in the live font family, colour `primary`, `text-transform:
uppercase` (the font has capitals only). Font size is fitted to the box by
  binary search on `scrollHeight`/`scrollWidth`, with word wrapping.
- Pointer events with the Select tool: drag the body to move, drag a handle to
  resize, keep the box inside the canvas (R6.4). Each drag is one undo step.
- Text tool: the box becomes `contentEditable` (plain text only); Escape or a
  click outside ends editing and commits.
- Hand tool: drag pans. Zoom tool: click zooms in around the pointer,
  Shift+click zooms out. Zoom steps: 25, 50, 75, 100, 150, 200, 300, 400%.
- Show original outline: the same text rendered behind, in the starter font
  (loaded once as its own `FontFace`), in light grey.

### Toolbars, pop-outs and live icons (R3, R4)

`controls/effectGroups.ts` is the single list that drives the Effects toolbar,
the Effects menu and the pop-outs:

```ts
type Group = {
  id: string;
  label: string;
  hint: string; // tooltip and status bar text
  demo: (s: Style) => Style; // icon demo strength
  fields: Field[]; // what the pop-out shows
  isActive: (s: Style) => boolean; // for the "on" dot
  reset: (s: Style) => Style;
};
```

Groups: Base shapes, Hole shapes, Thickness groups, Stretch (width, height),
Slant, Wave (amount, waves per letter), Curve, Bounce, Gap, Melt, Twist,
Rough, Pixel, Flip, Corners, Outline, Inline, plus Surprise me (an action, no
pop-out). Field ranges come from `STYLE_RANGES`, except Pixel's max, which
comes from the engine's per-font limit.

**Live icons:** `icons.ts` renders, for each group, the glyph "A" from
`applyStyle(starter, group.demo(DEFAULT_STYLE))` as an SVG path in a 24 × 24
viewBox. Results are cached per starter id, computed lazily in idle time
(`requestIdleCallback`, with a `setTimeout` fallback) so opening the app
never stalls (R15.2). The first paint shows a plain "A" until each icon is ready.

**Pop-out:** a 98.css window without a title bar, anchored under its icon. It
contains the group's fields, a "Reset" link and a pin button. Pinning turns
it into a `FloatingWindow` (draggable title bar with the group's name and a
close button). Escape and outside clicks close only unpinned pop-outs (R4.3).

**Field controls:** slider (`input type=range`, styled by 98.css) next to a
number box with up/down buttons; chips for choices; a checkbox-style toggle;
a "🎲 Reroll" button for seeds. Envelope and hole chips show small SVG
pictures of the shape.

### Toolbox (R5)

Seven buttons in a two-column 98.css group: Select, Text, Hand, Zoom, Shapes,
Holes, Surprise. Shapes and Holes open a small grid dropdown (like Paint's
shape tool) of the envelope or hole shapes, drawn as SVG.

### Menus and dialogs (R2, R13)

- `MenuBar`: own component styled to match 98.css (98.css has no menu bar).
  Items come from one table, so menus, toolbar buttons and shortcuts call
  the same action functions. Keyboard: Alt focuses the bar, Left/Right
  move between menus, Up/Down within a menu, Enter activates, Escape closes.
  Disabled items are greyed (R2.8).
- `Dialog`: a 98.css window, centred, modal (focus trapped, Escape closes).
  `MessageBox` is a Dialog with an icon, text and OK / Yes-No buttons.
- Help dialogs: How to use, Install your font (Windows and macOS steps),
  Keyboard shortcuts (generated from `shortcuts.ts`), About (credits from
  `STARTER_FONTS`, 98.css, and "Made with Kiro for Kiroween 2026").

### Colours (R8)

28 colours in two rows (the classic Paint palette values), plus the
primary/secondary swatch pair. Left click sets primary, right click sets
secondary (`contextmenu` prevented on the palette only).

### Gallery and presets (R9)
`presets.ts` exports `PRESETS: Preset[]` where a preset is
`{ name, starter, style, sticker, textColor, background, sample }` (plain data):
- The four golden examples, imported as JSON from
  `.kiro/specs/style-engine/golden/*/style.json` (Vite JSON import, read only),
  so the gallery and the golden tests use the same files.
- Ramsi's 8 presets (MARSH MELT, MIDNIGHT MARQUEE, PHANTOM WIRE, INKSTORM,
  LICORICE TWIST, ARCADE AFTERLIFE, MIRROR REALM, LOVE POTION): her font style
  values copied into `presets.ts`.
- Each preset has its own sticker shape (R9.5 table). The fill, outline, depth,
  shadow and background colours are the coder's proposal; Ramsi approves or
  changes every look in task 14. They are plain data in `presets.ts`.
`GalleryDialog` (File → New) shows a Blank tile and the 12 presets in a grid of
4 columns. Each tile is a `StickerArt` SVG (engine `applyStyle` + the same layout
as the canvas), cached per preset, not an image. Choosing a tile is one
`replaceDoc`: starter, font style, sticker style, text colour and background
colour change; the preview text and the text box stay. Blank loads the plain
starter font (current starter) with the default sticker style and colours.
### Sticker styles (R9a)
- `font/stickerStyle.ts`: `StickerStyle` data (shape, fill, outline, depth,
  shadow), defaults, ranges and `readSticker` (clamps, warns, old files load the
  default quietly). `Doc.sticker` is saved in the style file and share link
  (`sticker` key) and is one undo step per change. Sizes are percentages of the
  font size, so a tile and the canvas look alike.
- `font/stickerLayout.ts`: pure `layoutShaped(model, text, box, shape)` that
  starts from the plain text box layout (`plainLayout.ts`), shapes each line with
  `shapeLine`, stacks the lines top to bottom without overlap, then scales the
  whole block evenly to fill the box. Straight is the plain layout.
- `font/stickerSvg.tsx` (canvas, tiles, toolbar icons) and `font/sticker.ts` (PNG)
  draw the same layers, back to front: shadow, 3D side (6 to 24 shaded steps),
  fill (solid text colour or gradient across the box), outline.
- The canvas shows the real exported font while the sticker style is the default.
  Otherwise the text box draws the shaped text from the edited outlines as SVG
  (the same outlines as the font); while typing, the plain text shows.
- Sticker groups (Shape, Fill, Outline, Depth, Shadow) sit after the effect icons
  on the Effects toolbar and use the same group and field types, with a `root`
  (`sticker` or `colors`) and a new `colour` field: click the swatch, then a
  palette colour (`View.armedColour`; the palette and the pop-out stay open).
  The icons are live "AB" previews drawn with only that sticker effect on.
- The paint can on a letter also turns a gradient fill back to solid (R9a.7).
### Persistence and sharing (R11)

- Style file: `{ app: 'wordart-revival', version: 1, starter, style, text, colors }`.
  Open uses `readStyle` on `style`; unknown starter ids fall back to Bungee
  with a warning in a MessageBox.
- Share link: `#s=` + base64url of the same JSON. On start, a `#s=` hash wins
  over localStorage. The hash is cleared after loading so later edits do not
  keep an old link in the address bar.
- Autosave: the `Doc` is saved to localStorage under `wordart-revival:doc`,
  debounced 500 ms, and restored on start.

### Downloads (R12)

- Font: `NameFontDialog` runs `resolveFamilyName` as the user types and shows
  its message; OK runs `exportFont` and downloads `<postScriptName>.otf`.
- Sticker: an offscreen `<canvas>` at 2× the box size. Draw the text with
  the live font family: first a stroke in `secondary` with width 12% of the
  font size, `lineJoin = 'round'` (the rounded border), then the fill in
  `primary`. Transparent background. Download as PNG via `toBlob`.

### Title bar buttons (requirements Decision 1)

- 🎵 Music: `music.ts` plays a 16-bar square-wave loop scheduled with the Web
  Audio API (melody and bass, about 110 bpm, volume 0.15). Toggle starts and
  stops it. No audio files. Off by default.
- ⛶ Fullscreen: `document.documentElement.requestFullscreen()`; the icon
  toggles back with `exitFullscreen()`.
- ✕ Quit: MessageBox "Are you sure you want to quit WordArt Revival?" Yes
  shows `QuitScreen`: black background, orange text "It is now safe to close
  this tab.", and a Restart button that returns to the app with its state.
- App icon: a small SVG "A" in the title bar, drawn in-app.

### Shortcuts (R14.3)

Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z, Ctrl+S, Ctrl+O, Ctrl+E, Escape, + and -.
Ignored while typing in a text field, except Escape.

### Publishing (R16)

- `vite.config.ts`: `base: './'`. Fonts are fetched through
  `import.meta.env.BASE_URL`, so the build works in any folder.
- `npm run zip:itch`: builds, then zips `dist/` into `wordart-revival-itch.zip`
  with `fflate` (MIT, dev dependency). Upload to itch.io as an HTML5 project
  ("This file will be played in the browser").
- GitHub Pages: `.github/workflows/pages.yml` builds and deploys `dist/` with
  the official Pages actions on every push to `main`. Ramsi enables Pages
  (Settings → Pages → Source: GitHub Actions) once.
- README: links to the itch.io page and the Pages URL.

## Testing strategy

- **Pure state tests** (Vitest): reducer actions; history (`commit`,
  `preview`, `begin/end` gives one step per drag, 100-step cap, redo cleared
  by a new commit); persistence (style file and share link round-trip,
  broken input gives a message and not a crash, `#s=` beats localStorage).
  Property tests with `fast-check`: any `Doc` survives share-link and file
  round-trips; any action sequence keeps `past.length <= 100`.
- **Component tests** (Vitest + jsdom + Testing Library, new dev
  dependencies): menu keyboard navigation; pop-out open, pin and Escape;
  every menu item and toolbar button dispatches an action (a table-driven
  test that fails if any item is decorative, R2.8 and R1.3); greyed items.
- **Effect groups table test:** every engine control in `STYLE_RANGES` is
  reachable from exactly one group, so no control is missing from the UI.
- **Browser checks** (task 14): with the Playwright MCP if Ramsi adds it to
  Kiro, otherwise by hand: open the app, apply each golden preset, drag a
  slider, undo, download a font, export a sticker, open a share link,
  timings for R15.
- Existing engine tests and the golden test stay unchanged.

## Implementation notes

- Task 1: 98.css 0.1.21 contains `@media (not(hover))`, which the default CSS minifier in Vite 8 (lightningcss) rejects, so `vite.config.ts` sets `build.cssMinify: false` (the stylesheet is about 28 kB). Component tests (`*.test.tsx`) pick jsdom with a `// @vitest-environment jsdom` comment; the default test environment stays node. `?playground` is checked with `URLSearchParams` in `App.tsx`. `src/fonts/url.ts` builds starter font URLs from `BASE_URL`.
- Task 2: `History<T>` has a fourth field `tx` (the value at `begin()`, or null) so `end()` knows the transaction start; committing or previewing an identical value (same reference) is a no-op, and `undo` closes an open drag first. The style file and share link also carry `box` (an addition to R11.1) so a share link restores the whole Doc and the round-trip property is exact; readers fall back to the default box when it is missing or invalid. Unknown starter ids, bad colours and a missing text give a warning and a default (`docFromFile` in `persist.ts`). A damaged `#s=` link falls back to autosave and shows its message in the status bar until task 4 adds MessageBox. The `#s=` hash is removed with `history.replaceState` once loaded. `View.openPopout` and `View.pinned` use plain string ids because the effect group list arrives in task 6. Test generators never turn Outline and Inline on together, because `readStyle` turns Inline off in that case (kept as a named test).

- Task 3: `useStarter` caches the fetch and keeps the raw bytes, which also feed the "Show original" FontFace (`WROriginal<n>`). `useEditedFont` runs `applyStyle` in `useMemo` and exports plus loads `WRLive<n>` after rAF + 80 ms; the old face is deleted once the new one is set. Where `FontFace` does not exist (jsdom) the canvas keeps the plain fallback font. The stage is a fixed 1200 × 700 div scaled with CSS `transform`, so box coordinates stay in canvas units; `view.pan` is the scroll offset of the viewport. Zoom steps are 25 to 400%, Fit canvas picks any value in that range. The Text tool stores text uppercased. Until the menu bar (task 4) and toolbox (task 7) land, a small view bar above the canvas has zoom out/in, Fit canvas and Show original outline. Smallest reasonable choices not in the requirements: minimum box size 40 units, caption sits 8 units under the box (held inside the canvas), caption colour fixed grey. R15 timings (Node, best of 3): default style 2 to 6 ms; wave + slant 6 to 7 ms; heavy style (arch, star holes, thickness, stretch, curve, bounce, gap) about 155 ms on both Poppins and Creepster, of which `applyStyle` is about 150 ms. No worker added: a worker would not shorten the latency, only keep the page responsive. Real browser timings go in task 14.

- Task 4: Menus, toolbar buttons and shortcuts share one action table (`chrome/actions.ts`; menus in `chrome/menus.ts`; keys in `shortcuts.ts`). Smallest reasonable choices not in the requirements: **Choose starter font** is the list of starter fonts at the top of the Font menu with a check on the one in use (no sub-menu). Items whose real feature lands in a later task (Open, Save, Save as, Share, Download, Sticker, Name your font, Reset selected effect, How to use, Install your font) open a MessageBox saying the feature is not available in this build yet, so none is silent; the owning task replaces that action. The 17 Effects menu items are greyed until task 6 builds the pop-outs (they would otherwise do nothing visible); task 6 replaces `EFFECT_ENTRIES` with the effect group list and enables them. New loads the plain starter font with the current starter (the gallery replaces it in task 10). Reset selected effect is greyed when no pop-out is open. Surprise me changes starter and style as one undo step. `View.fitTick` was added so the menu can ask the canvas to refit. Alt focuses the menu bar; disabled items are skipped by the arrow keys. Shortcuts other than Escape are ignored while typing in a text field or while a dialog is open; Escape closes the dialog first, then the pop-out. A damaged share link still shows its message in the status bar (the start warning is the status bar fallback until a hint replaces it). The status bar hides with View → Status bar.

- Task 5: File toolbar row (`chrome/Toolbar.tsx`): New, Open, Save, Undo, Redo, Download font with small SVG icons drawn in-app, tooltips and status bar hints from the action table; the bottom Download font button runs the same action. Open: File → Open bumps `View.openTick` and a hidden `<input type=file>` (`OpenStyleInput`) opens; the file goes through `parseDocJson` (`readStyle`) and loads as one undo step; errors and warnings show in a MessageBox (dialog ids `error:<text>`, `warning:<text>`, `info:<text>`). Save downloads `<fileName>.json` (`View.fileName`, default `wordart-style`, set by Save as or by the name of an opened file; characters not allowed in file names are removed). Share link opens a dialog that copies the URL and shows it in a read-only field, with a "press Ctrl+C" line when the clipboard is refused. `NameFontDialog` (Download font and Font → Name your font…) prefills the remembered name or `resolveFamilyName('')`'s suggestion, shows the engine's message as the user types and disables Download while the name is invalid; it builds the font from `applyStyle(starter, style)` and downloads `<PostScript name>.otf`. `View.fontName` remembers the name (not undoable); `View.notice` is a status bar line ("Saved…", "Downloaded…") shown when nothing is hovered. **Sticker, changed from the design above:** instead of drawing text on a `<canvas>`, `font/sticker.ts` lays the text out like the text box (same wrap, fit and line height, from glyph advances) and rasterizes the edited glyph outlines itself (nonzero fill, border = every pixel within 6% of the font size of an outline, which gives the round join of a 12% stroke, anti-aliased by distance), then encodes the PNG with the built-in `CompressionStream`. Reasons: the result is the same outlines as the downloaded font, and it runs in Node, so the test checks real pixels (jsdom has no canvas, and no new dependency is needed). The image is the box at 2× (canvas units, not the current zoom) and grows where letters or the border reach outside the box, so nothing is clipped. Characters the font lacks (digits, punctuation) are left out of the sticker; on the canvas the browser draws them in a fallback font. The sticker file is `<fileName>-sticker.png`.
- Task 6: `controls/effectGroups.ts` holds the 17 groups; each field names a dot path into the Style (`shape.slant`), so one generic `getAt`/`setAt`/`setField` drives sliders, Reset and the "on" dot. The thinning limit (`thinLimit`) is the last slider of Thickness groups, and the two seeds are the Reroll buttons of Melt and Rough, so every `STYLE_RANGES` control has a place (a test checks all 29). Smallest reasonable choices not in the requirements: **Pixel** is a slider from 0 (off) to the starter font's own maximum (`pixelMaxFor`); typed or dragged values below 10 become 0, as `readStyle` does. Fields marked quiet (seeds, wave length, melt width, outline wall, inline width and inset, thinnest allowed) do not light the dot, as `isDefaultStyle` ignores them; Reset still resets them. Turning Outline on turns Inline off and the other way round, as `readStyle` requires. A slider is one undo step per drag: `begin` on the first change, previews while it lasts, `end` on pointer up, key up or blur; the number box ends on blur or Enter. Chips, toggles and Reroll are one step each. Icons (`font/icons.ts`) draw the glyph "A" of `applyStyle(starter, demo(DEFAULT_STYLE))` in a fixed frame around the cap height (so Stretch and Curve stay visible), one icon per idle period (`requestIdleCallback`, `setTimeout` fallback), cached per starter and group; a grey "A" shows until each is ready. The pop-out sits in an `.effect-slot` under its icon and slides left if it would leave the window. Clicking the icon of an open pop-out closes it. A pinned group has no pop-out: its icon shows pressed, and clicking the icon or choosing it in the Effects menu closes its window (toggle). A click in the menu bar does not close a pop-out, so Edit → Reset selected effect can act on it; the item is greyed when no pop-out is open. `FloatingWindow` is generic (title, position, drag clamped to the window, close) and the Alphabet window in task 8 reuses it. Hovering a thickness group to highlight edges is R7.3 and arrives with the Alphabet window in task 8. `EFFECT_ENTRIES` is gone; the menu, toolbar and actions read `EFFECT_GROUPS`, and the Effects menu items are now enabled.

## Decisions and alternatives

| Decision                         | Alternative           | Why                                                          |
| -------------------------------- | --------------------- | ------------------------------------------------------------ |
| 98.css + own React components    | React95               | Lighter, plain CSS, no styling system to learn               |
| Own menu bar                     | A menu library        | 98.css has none; a table-driven menu keeps every item tested |
| Canvas text via live FontFace    | SVG paths             | What you see is the real downloaded font (R6.1)              |
| Alphabet and tiles via SVG paths | FontFace per tile     | No font loading per tile; edge highlighting works            |
| `useReducer` + context           | Redux/Zustand         | Small state, one place, no dependency                        |
| Web Audio chiptune               | Audio file            | Nothing to license or download                               |
| Worker only if measured too slow | Worker from the start | Simpler first; R15 decides                                   |

- Task 7: `chrome/Toolbox.tsx` is a two-column toolbar (Select, Text, Hand, Zoom, Shapes, Holes, Surprise me). The four tools set `view.tool` and show pressed; the Canvas already acts on the tool. Shapes and Holes show a 2 × 2 grid of small shapes and open a 3-column dropdown of every envelope or hole (`ENVELOPE_CHOICES`, `HOLE_CHOICES`, same pictures as the pop-out chips). Choosing one sets `base.envelope` or `base.hole` as one undo step, keeps the rest of the style and closes the dropdown; Escape or a click outside also closes it. The button shows pressed only while its dropdown is open, and the current choice is pressed inside the dropdown. Choosing a shape does not change the active tool. Surprise me runs the `effects.surprise` action (`surprise(seed)`, one undo step), the same as the Effects toolbar button. Smallest reasonable choices not in the requirements: the toolbox column is 64 px wide; the dropdown opens to the right of its button.
- Task 8: `panels/AlphabetWindow.tsx` reuses `FloatingWindow` and draws A to Z as SVG paths of the edited model (`appliedModel`, a one-entry cache of `applyStyle` in `useEditedFont.ts`, so the canvas and this window share one pipeline run per change), filled with the primary colour. Smallest reasonable choices not in the requirements: the window is **open at first start** (`alphabet.open` default true, at 60, 140), because R7.1 says "as in the mockup"; View → Show Alphabet window toggles it, and the position lives in `view.alphabet`, so it survives closing for the session. Edge highlighting (R7.3) reads "a thickness group's icon or pop-out" as the **seven thickness rows** of the Thickness pop-out or pinned window: hovering or focusing a row (mouse or keyboard) sets `view.edgeGroup` to that group, and the Alphabet draws `highlightEdges` of the Base-stage glyph (as the playground does) in red over each letter; leaving or blurring clears it. The toolbar icon itself covers all seven groups, so hovering it highlights nothing. `edgeGroup` is view state, not undoable.
- Task 9: `panels/Palette.tsx` shows the 28 classic Paint colours as a 14 × 2 grid (top row first) plus the primary/secondary swatch pair; left click sets primary, right click secondary (`contextmenu` prevented on the palette only), each one undo step, and either click also switches `view.tool` to `'fill'`. `Doc.colors` is now `{ primary, secondary, text, background }`. Smallest reasonable choices not in the requirements: `background` is `null` until a colour has been poured (shown as white, `DEFAULT_BACKGROUND`), so the sticker is transparent while it is null and opaque once anything has been poured, even white (R8.4 "once one has been poured"); the primary default stays purple `#7a1fa2` (the mockup colour), so the first pour gives the mockup look; style files without `text`/`background` (saved before task 9) load with the defaults and no warning, invalid values reset all colours with a warning. The Fill tool hit-tests the letters with the **real glyph outlines**: `letterAt` in `font/sticker.ts` lays the text out with `layoutSticker` (the same layout as the sticker and the text box) and applies the nonzero rule; the text box bounds stand in only while the edited model is loading (`data-letters="box"` on the stage). Clicks outside the 1200 × 700 stage do nothing. The paint-can cursor is an inline SVG data URL with a crosshair fallback. The canvas default background changed from cream to white (R8 glossary). The Help → How to use sentence (R8.5) is left to the Help dialogs task, which still shows a placeholder.
- Task 10: Sticker styles, WordArt Gallery and Download sticker as described under Gallery and presets and Sticker styles. Smallest reasonable choices not in the requirements: the 13 shapes are drawn per line (circle, arches and waves along a path, Inflate, Deflate, Cascade Up and Fade Right by scaling letters), then the block is scaled to fill the box, so a bent line is a little smaller than a straight one. 3D depth is a stack of copies of the letters (SVG) or a swept shape (PNG); shade darkens the side towards the back. Choosing a gallery tile keeps the preview text and the text box. Sticker colours that are not the letter colour (gradient colours, outline, side, shadow) are set with a swatch and the palette; the solid colour is the text colour the Fill tool uses. The Download sticker (.png) button sits next to Download font and runs File → Export sticker image. Gallery tiles use the tile word from `sample` (the preset name) in a 220 x 90 box. Cropping: the PNG covers the text box plus anything the letters, border, 3D side and shadow reach outside it.
- Task 12: `chrome/HelpDialogs.tsx` holds the four Help dialogs (dialog ids `howto`, `install`, `shortcuts`, `about`); `DialogHost` delegates to it, and `help.how` / `help.install` open real dialogs instead of the "not available" placeholder (the `pending` helper was removed, `PENDING_PREFIX` stays for the host's fallback). How to use carries the R8.5/R9.8 sentence: "Colours and sticker styles are for the canvas and the sticker image only, so the downloaded font never contains them." About credits 98.css (Jordan Scales, MIT) with a link and lists each `STARTER_FONTS` credit with "SIL Open Font License 1.1". Smallest reasonable choice: Install steps use Windows right-click → Install and macOS Font Book → Install Font.

- Task 13: `tools/zip-itch.mjs` (run by `npm run zip:itch` after `npm run build`) zips `dist/` with `fflate` (MIT) into `wordart-revival-itch.zip` at the repo root (gitignored, `index.html` at the zip root). `.github/workflows/pages.yml` uses the official Pages actions (checkout, setup-node 22, `npm ci`, `npm run build`, configure-pages, upload-pages-artifact, deploy-pages). Smallest reasonable choice: the README links assume `https://ramsi-k.itch.io/wordart-font-generator` and `https://ramsi-k.github.io/wordart-revival/`; the itch URL is a placeholder until the page exists.
