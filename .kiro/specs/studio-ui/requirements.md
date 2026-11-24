# Spec 5: Studio UI

Status: requirements complete, from Ramsi's mockup and answers. Design: `design.md`. Tasks: `tasks.md`.

## Purpose

The real app. An old-school Windows 98 paint program where you style an
alphabet and download a real font: menu bar, icon toolbars, a toolbox, a big
lettering canvas, a floating Alphabet window, a colour palette and a visible
**Download font (.otf)** button. The whole interface is part of the
"Resurrection" story: dead software, brought back.

Reference: Ramsi's mockup (title "WordArt Revival — Font Playground", purple
"MAKE SOME MISCHIEF" on the canvas, Alphabet panel on the right, palette and
Download button at the bottom).

This replaces the playground as the app's main screen. The engine (specs 1,
3, 4) is used as is.

## Scope

In scope: layout, window chrome, menus, toolbars, toolbox, pop-out controls,
canvas with a movable text box, Alphabet panel, colour palette, WordArt
Gallery of presets, undo and redo, saving and opening styles, share links,
sticker image export, font download, help and credits, and publishing to
itch.io and GitHub Pages.

Out of scope: lowercase and digits (spec 6), colour inside the font file.

## Glossary

- **Primary colour / secondary colour:** the two swatches left of the palette, as in Paint. The Fill tool pours the primary colour (left click) or secondary colour (right click). Secondary also colours the sticker border.
- **Text colour / background colour:** the colours the Fill tool has poured onto the letters and onto the canvas background. Defaults: white letters on Kiro purple (#7a1fa2), to match the Kiro icon (Ramsi, Day 4).
- **Pop-out:** the small panel that opens under a toolbar icon with that effect's sliders, as in the mockup.
- **Pinned pop-out:** a pop-out kept open as a small floating window.
- **Preset:** a named, saved style with its starter font (spec 3 R7 style file plus a starter id).
- **Sticker:** an image of the canvas text in the chosen colours and sticker shape, with a border, for sharing.
- **Sticker shape:** how the whole line of text is laid out on the canvas (straight, arch, wave and so on), like the classic WordArt shapes. It affects only the canvas and the sticker, never the font file.
- **Sticker style:** how the text is drawn, like a tile in the original WordArt gallery: sticker shape, fill (solid or gradient), letter outline, 3D depth and shadow. Canvas and sticker only, never the font file.
- **Preset:** a gallery tile: starter font + font style + sticker style + background colour.

## Requirements

### R1. Look and window chrome

1. The app SHALL look like a Windows 98 program, using the open-source **98.css** (MIT), credited in Help → About and the README. No Microsoft logos or icons SHALL be used.
2. The app SHALL fill the browser window inside one outer "program window" with a title bar reading **WordArt Revival — Font Playground**.
3. The title bar SHALL have three buttons, chosen for an itch.io page (Open question 1). Every one SHALL work; none may be decorative.
4. The title bar's left icon SHALL be the app's own small icon for now. (A Kiro logo may replace it if permission arrives.)
5. Layout is static, like classic Paint: toolbars and panels have fixed places. Only the Alphabet window and pinned pop-outs can be dragged.

### R2. Menu bar

1. The menu bar SHALL have **File, Edit, View, Font, Effects, Help**, opening on click, closing on Escape or a click elsewhere, and usable with the keyboard (Alt opens the menu bar, arrows move, Enter selects).
2. **File:** New (opens the WordArt Gallery, R9), Open style…, Save style, Save style as…, Share link, **Download font (.otf)**, Export sticker image.
3. **Edit:** Undo, Redo, Edit preview text, Reset selected effect, Reset all.
4. **View:** Zoom in, Zoom out, Fit canvas, Show original outline, Show Alphabet window, Status bar.
5. **Font:** Choose starter font, Name your font…, Font information and credits.
6. **Effects:** every control group by name: Base shapes, Hole shapes, Thickness groups, Stretch, Slant, Wave, Curve, Bounce, Gap, Melt, Twist, Rough, Pixel, Flip, Corners, Outline, Inline, Surprise me. Choosing one opens the same pop-out as its toolbar icon.
7. **Help:** How to use, Install your font, Keyboard shortcuts, About and credits.
8. Every menu item SHALL work. Items that cannot apply right now (Redo with nothing to redo) SHALL be shown greyed out.

### R3. Toolbars

1. **Toolbar rows** (Ramsi, Day 4):
   - **File** (top row): New, Open, Save | Undo, Redo | the canvas zoom controls (−, zoom %, +, Fit canvas, Show original outline). Download font is only the big button at the bottom.
   - **Font**: starter font selector, one live icon per font effect (base shape, hole shape, thickness, stretch, slant, wave, curve, bounce, gap, melt, twist, rough, pixel, flip, corners, outline, inline), then 🎲 **Surprise font** (random letter shapes, the WordArt styling stays). Everything in this row goes into the `.otf`.
   - **WordArt**: sticker shape, fill, outline, 3D depth, shadow, then 🎲 **Surprise WordArt** (random WordArt styling, the font stays). Nothing in this row goes into the font.
   Each icon has a tooltip and the same action as its menu item.
2. **Effects toolbar** (second row): one icon per control group from R2.6, plus 🎲 Surprise me.
3. **Effect icons SHALL be live previews:** each is a capital "A" rendered by the engine with only that effect on, at a fixed demo strength, in the current starter font. They update when the starter font changes.
4. Clicking an effect icon SHALL open its pop-out directly under it (R4). The icon shows as pressed while its pop-out is open, and with a small dot while its effect is not at default.
5. If the toolbar is wider than the window, it SHALL wrap to a second row rather than scroll.

### R4. Pop-outs

1. A pop-out SHALL show the effect's own controls: sliders with a number box (with up/down arrows), choice chips (envelope shapes, flip direction), toggles (Outline, Inline), and Reroll buttons (Melt, Rough), with the same ranges as `STYLE_RANGES`.
2. A pop-out SHALL have a **pin** button. A pinned pop-out becomes a small floating window that stays open; several can be pinned at once.
3. An unpinned pop-out SHALL close on Escape, on a click outside it, or when another icon is clicked.
4. Each pop-out SHALL have a "Reset" link that returns only that effect to its default.
5. Slider changes SHALL update the canvas and Alphabet window live while dragging.

### R5. Toolbox (left column)

1. Every tool SHALL do something real:
   - **Select (arrow):** move and resize the text box on the canvas (R6).
   - **Text (A):** edit the preview text (click into the text box and type).
   - **Hand:** pan the canvas.
   - **Magnifier:** click to zoom in, Shift+click to zoom out.
   - Shapes, Holes and Surprise moved to the Font row (Ramsi, Day 4), so the toolbox holds only Select, Text, Hand, Zoom and Fill.
   - **Fill (paint can):** click the letters to colour them, click the canvas background to colour it (R8).
   - **Surprise me (🎲):** applies a new surprise (spec 4 R9).
2. The active tool SHALL show as pressed, and the status bar SHALL say what it does.

### R6. Canvas and text box

1. The canvas SHALL show the preview text in the **real exported font** (the `.otf` built from the current style, loaded with `FontFace`), so what you see is what you download.
2. The default preview text SHALL be **MAKE SOME MISCHIEF**.
3. The text SHALL sit in a text box with 8 resize handles, as in the mockup. With the Select tool, dragging the box moves it, dragging a handle resizes it, and the text grows or shrinks to fill the box and wraps onto lines.
4. The box SHALL stay inside the canvas.
5. The text SHALL be drawn in the text colour on the background colour (R8). **Show original outline** (View) SHALL draw the starter font's outline behind it.
6. Zoom: 25% to 400%, with Fit canvas. Pan with the Hand tool or the scroll bars.
7. ~~Caption under the box~~ Removed (Ramsi, Day 4: distracting). The canvas shows only the text box.

### R7. Alphabet window

1. A panel titled **Alphabet**, docked at the bottom of the side column right of the canvas (Ramsi, Day 4: no free-floating panels), SHALL show A to Z in the current style, in the text colour, as in the mockup.
2. It SHALL be closeable (View → Show Alphabet window brings it back).
3. Hovering a thickness group's icon or pop-out SHALL highlight that group's edges on the Alphabet letters, as the playground does now.

### R8. Colours

1. The palette SHALL show 28 colours in two rows, as in Paint. Left click sets the primary colour, right click sets the secondary colour.
2. Clicking a palette colour SHALL also switch to the Fill tool, and the cursor SHALL become a paint can over the canvas.
3. With the Fill tool, clicking the letters SHALL set the text colour and clicking anywhere else on the canvas SHALL set the background colour. Left click pours the primary colour, right click the secondary colour. Each pour is one undo step and is saved with the document.
4. The sticker PNG SHALL use the text colour for the letters. Its background SHALL be transparent until a background colour has been poured, and that colour afterwards.
5. Colours affect only the canvas, Alphabet window and sticker. The downloaded font has no colour (fonts cannot hold it), and Help → How to use SHALL say so in one sentence.

### R9. WordArt Gallery (presets)

The goal is the look of the original WordArt gallery tiles (Ramsi's reference, Day 4): the whole text, bent or tilted, with a gradient fill, a 3D extruded side and/or a shadow. A shape alone is not enough.

1. The **WordArt Gallery** SHALL be docked permanently in the side column right of the canvas, above the Alphabet panel, and File → New SHALL also open it as a dialog. It is a grid of preset tiles, like the original WordArt gallery. Each tile shows the preset's name and a word drawn with its font style and full sticker style.
2. There SHALL be 12 presets: Ramsi's golden examples (Future Racer Arcade, Cathedral, The Hollow, Cosmic Candy) and her 8 presets (MARSH MELT, MIDNIGHT MARQUEE, PHANTOM WIRE, INKSTORM, LICORICE TWIST, ARCADE AFTERLIFE, MIRROR REALM, LOVE POTION).
3. Choosing a tile SHALL load its starter font, font style, sticker style and background colour as one undo step. A "Blank" tile SHALL load the plain starter font with the default sticker style.
4. Tiles SHALL render with the engine and the sticker renderer, not from saved images.
5. Each preset SHALL have its **own, different** sticker shape, and the 12 together SHALL look clearly different from each other (mix of solid and gradient fills, with and without 3D depth, with and without shadow). Starting shapes:

   | Preset | Sticker shape |
   |---|---|
   | Future Racer Arcade | Slant Up |
   | Cathedral | Arch Up |
   | The Hollow | Deflate |
   | Cosmic Candy | Circle |
   | MARSH MELT | Inflate |
   | MIDNIGHT MARQUEE | Fade Right |
   | PHANTOM WIRE | Double Wave |
   | INKSTORM | Cascade Up |
   | LICORICE TWIST | Wave |
   | ARCADE AFTERLIFE | Chevron Up |
   | MIRROR REALM | Arch Down |
   | LOVE POTION | Can Up |

   The coder proposes the fill, outline, depth and shadow for each. All of it is plain data in `presets.ts`; Ramsi approves or changes every look in task 14.

### R9a. Sticker styles

1. **Shape:** Straight (default) plus 12 shapes modelled on the classic WordArt shapes (Microsoft's `MsoPresetTextEffectShape` list): Arch Up, Arch Down, Circle, Wave, Double Wave, Slant Up, Chevron Up, Cascade Up (letters grow along a rising line), Inflate (letters grow to the middle, then shrink), Deflate (the reverse), Fade Right (perspective: the right side recedes, letters get shorter) and Can Up (letters stretched tall along a slight upward curve). Each letter is placed, rotated and scaled; bending the inside of a letter is not required.
   The shape applies to the **whole text box**, not one word: a full sentence, wrapped onto several lines, bends as one block (as in WordArt). Each line follows its own copy of the shape, stacked inside the box, so lines never overlap or cross. Moving or resizing the box (R6.3) moves or resizes the shaped block.
2. **Fill:** solid (one colour) or gradient (two colours, direction: top to bottom, left to right, or diagonal), applied across the whole text box as in the reference tile.
3. **Outline:** off, or a letter outline with colour and width.
4. **3D depth:** off, or an extruded side behind the letters, with direction, length and side colour (the side may shade darker towards the back), as in the grey reference tile.
5. **Shadow:** off, or a shadow with offset, blur and colour.
6. A **Sticker** group on the effects toolbar SHALL have pop-outs for Shape (thumbnail grid), Fill, Outline, Depth and Shadow, built like the effect pop-outs (live icons, single undo per drag, reset). In the Fill pop-out, each gradient colour is a swatch: click a swatch, then a palette colour.
7. The paint can (R8) keeps working: pouring on the letters sets a solid fill in that colour; pouring on the background sets the background colour.
8. The sticker style SHALL be saved with the document, undoable, and never change the downloaded font. Help → How to use SHALL say so in the same sentence as colours.
9. Layout SHALL be a pure function (text metrics for every line, box size and shape in, per-letter position, angle and scale out) with property tests: finite values, letters in order along the path, Straight matches the plain layout, every shape stays inside its box, and with several lines no two lines overlap.
10. The sticker style is part of the style file / share link (old files without it load with the default).

### R10. Undo and redo

1. Every change to the style, starter font, preview text, colours, text box position and size SHALL be undoable (Ctrl+Z) and redoable (Ctrl+Y and Ctrl+Shift+Z), at least 100 steps.
2. Dragging a slider SHALL count as one step, not one per pixel.

### R11. Saving, opening and sharing

1. **Save style** SHALL download a `.json` file (spec 3 R7 format plus the starter font id, preview text and colours). **Save style as…** asks for a file name first.
2. **Open style** SHALL load such a file, using `readStyle`, showing a Windows-style message box for warnings or errors.
3. **Share link** SHALL copy a URL that contains the whole style in its `#` part. Opening that URL SHALL load the style.
4. The app SHALL remember the current work in the browser (localStorage) and restore it on the next visit.

### R12. Downloads

1. **Download font (.otf)** (button, toolbar and menu) SHALL ask for a font name (spec 1 R3.3, R3.4 rules and messages), then download the `.otf`.
2. **Download sticker (.png)**: a button next to the big Download font button, plus File → Export sticker image, SHALL download a PNG of the canvas text drawn with its full sticker style (shape, fill, outline, depth, shadow), a rounded border in the secondary colour (white by default, as in the mockup), the background as in R8.4, at 2× the on-screen size, **cropped to the text box** (for curved shapes, the box around the laid-out letters plus the border).

### R13. Status bar and help

1. The status bar SHALL show a hint for whatever is under the pointer, and otherwise "Style an alphabet. Download a real font."
2. Help → How to use, Install your font, Keyboard shortcuts and About SHALL open Windows-style dialogs. Install your font explains installing an `.otf` on Windows and macOS. About lists the starter font credits and licenses, 98.css, and "Made with Kiro for Kiroween 2026".

### R14. Accessibility and keyboard

1. Every icon button SHALL have an accessible name (its effect or action) and a tooltip.
2. Every control SHALL be reachable by keyboard, with a visible focus outline.
3. Shortcuts: Ctrl+Z, Ctrl+Y, Ctrl+S (save style), Ctrl+O (open style), Ctrl+E (download font), Escape (close pop-out or menu), +/- (zoom).

### R15. Speed

1. Moving a slider SHALL update the canvas within 100 ms for Poppins and 250 ms for Creepster, on Ramsi's laptop (spec 3 R1.6).
2. Effect icons and gallery tiles SHALL render without freezing the UI: they are rendered once per starter font and cached.

### R16. Publishing

1. `npm run build` SHALL produce a static site that works from any folder (relative paths, including the starter fonts), so it runs on **itch.io** (uploaded as an HTML5 zip) and on **GitHub Pages**.
2. A script SHALL produce the itch.io zip.
3. The README SHALL link both, and the GitHub Pages URL is the backup link for judges.

## Decisions (Ramsi accepted Kiro's proposals, Day 3)

1. **Title bar buttons (R1.3):** **🎵 Music** toggles a short original
   chiptune loop, generated in code with the Web Audio API (so there is no
   track to license), off by default. **⛶ Fullscreen** uses the browser's
   fullscreen mode. **✕ Quit** opens "Are you sure you want to quit WordArt
   Revival?"; Yes shows a "It is now safe to close this tab" screen (a nod to
   Windows 98) with a Restart button.
2. **Sticker format (R12.2):** PNG only.
3. **Presets (R9.2):** the four golden examples plus 8 starter presets made by
   Kiro from the effects. Ramsi can replace them with her own later.
4. **Default starter font:** Bungee.

## Open questions

None.
