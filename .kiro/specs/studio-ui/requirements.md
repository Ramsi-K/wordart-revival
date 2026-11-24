# Spec 5: Studio UI

Status: requirements draft, from Ramsi's mockup and answers. Open questions at the end.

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

- **Primary colour / secondary colour:** the two swatches left of the palette, as in Paint. Primary colours the letters on the canvas. Secondary colours the sticker border.
- **Pop-out:** the small panel that opens under a toolbar icon with that effect's sliders, as in the mockup.
- **Pinned pop-out:** a pop-out kept open as a small floating window.
- **Preset:** a named, saved style with its starter font (spec 3 R7 style file plus a starter id).
- **Sticker:** an image of the canvas text in the chosen colours with a border, for sharing.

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
1. **File toolbar** (top row): New, Open, Save, Undo, Redo, Download font. Each icon has a tooltip and the same action as its menu item.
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
   - **Shapes:** one button with a small grid of shapes, like Paint's shape tool. Clicking it opens a dropdown of the envelope shapes (spec 3 R2.1). Choosing one applies it.
   - **Holes:** same, for hole shapes (spec 3 R2.4).
   - **Surprise me (🎲):** applies a new surprise (spec 4 R9).
2. The active tool SHALL show as pressed, and the status bar SHALL say what it does.

### R6. Canvas and text box
1. The canvas SHALL show the preview text in the **real exported font** (the `.otf` built from the current style, loaded with `FontFace`), so what you see is what you download.
2. The default preview text SHALL be **MAKE SOME MISCHIEF**.
3. The text SHALL sit in a text box with 8 resize handles, as in the mockup. With the Select tool, dragging the box moves it, dragging a handle resizes it, and the text grows or shrinks to fill the box and wraps onto lines.
4. The box SHALL stay inside the canvas.
5. The text SHALL be drawn in the primary colour. **Show original outline** (View) SHALL draw the starter font's outline behind it.
6. Zoom: 25% to 400%, with Fit canvas. Pan with the Hand tool or the scroll bars.
7. A short caption under the box SHALL read **YOUR LETTERS. YOUR FONT.**, as in the mockup.

### R7. Alphabet window
1. A floating, draggable window titled **Alphabet** SHALL show A to Z in the current style, in the primary colour, as in the mockup.
2. It SHALL be closeable (View → Show Alphabet window brings it back) and remember its position during the session.
3. Hovering a thickness group's icon or pop-out SHALL highlight that group's edges on the Alphabet letters, as the playground does now.

### R8. Colours
1. The palette SHALL show 28 colours in two rows, as in Paint. Left click sets the primary colour, right click sets the secondary colour.
2. Colours affect only the canvas, Alphabet window and sticker. The downloaded font has no colour (fonts cannot hold it), and Help → How to use SHALL say so in one sentence.

### R9. WordArt Gallery (presets)
1. File → New SHALL open a **WordArt Gallery** dialog: a grid of preset tiles, like the original WordArt gallery. Each tile shows the preset's name and a word rendered in its style.
2. The gallery SHALL include Ramsi's golden examples (Future Racer Arcade, Cathedral, The Hollow, Cosmic Candy) and new presets, with a spooky Halloween touch in names and choice (Open question 3).
3. Choosing a tile SHALL load its starter font and style (undoable). A "Blank" tile SHALL load the plain starter font.
4. Tiles SHALL render with the engine, not from saved images, so they always match the current engine.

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
2. **Export sticker image** SHALL download a PNG of the canvas text: letters in the primary colour, a rounded border in the secondary colour (white by default, as in the mockup), on a transparent background, at 2× the on-screen size.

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

## Open questions

1. **Title bar buttons (R1.3).** Ideas from Ramsi: settings, music, pause or
   exit. Proposal: **🎵 Music** (toggle a short chiptune loop, off by
   default), **⛶ Fullscreen**, and **✕ Quit** (opens a "Are you sure you want
   to quit WordArt Revival?" message box; Yes shows a small "It is now safe to
   close this tab" screen, a nod to Windows 98). If music, it must be an
   original or openly licensed track, credited.
2. **Sticker format (R12.2):** PNG only (proposed), or also SVG?
3. **Presets (R9.2):** which ones and what names? Proposal: the four golden
   examples plus about 8 new ones made by Ramsi in the playground once spec 4
   is done (for example a melting one, a pixel one, an outline one).
4. **Default starter font** when the app first opens: proposal Bungee, as in
   the mockup's chunky letters.
