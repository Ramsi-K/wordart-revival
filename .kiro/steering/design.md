---
inclusion: fileMatch
fileMatchPattern:
  ['src/ui/**/*', 'src/playground/**/*', '**/*.css', 'index.html']
---

# UI design language

Direction chosen by Ramsi (Day 3, from her mockup): **an old-school Windows 98
paint program.** The full spec is `.kiro/specs/studio-ui/requirements.md`.

- Look: Windows 98, built with 98.css (MIT). Grey chrome, bevelled buttons,
  blue title bars, a cream canvas. No Microsoft logos or icons.
- Static layout like classic Paint: menu bar, icon toolbars, left toolbox,
  canvas in the middle, WordArt Gallery and Alphabet docked on the right, colour palette and the
  Download font button at the bottom, status bar.
- Icons, not words, for effects. Effect icons are live previews (an "A" with
  only that effect on). Names appear in tooltips, the status bar and the Effects menu.
- The canvas is the hero, and it shows the real exported font.
- Every button does something real. Nothing decorative.
- Halloween touch only in presets and default text ("MAKE SOME MISCHIEF"),
  not in the chrome.
- Every control is keyboard reachable, with a visible focus outline and an
  accessible name.
- Starter font credits stay visible (Help → About and Font information).
- **Big by default** (Ramsi, Day 3 and Day 4: "everything you are making is on a
  tiny scale"). Written UI text is at least 17px (`--ui-font` in
  `src/ui/styles.css`), never 98.css's 11px. Toolbar and toolbox icons are at
  least 34px on 46-48px buttons, palette swatches 28px, and main action buttons
  bold 20px. New UI uses these sizes from the start; nobody should have to ask.
  The Alphabet window is the one exception: it keeps its compact 11px size.
