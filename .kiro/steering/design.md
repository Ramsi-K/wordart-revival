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
  canvas in the middle, floating Alphabet window, colour palette and the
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
