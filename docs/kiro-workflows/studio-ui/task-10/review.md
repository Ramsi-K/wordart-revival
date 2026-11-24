# Task 10 review: WordArt Gallery and presets (R9)
Verdict: APPROVED. No blockers.

Evidence
- Scope guards: git status shows no change under src/engine, src/fonts/catalog.ts, .kiro/specs/style-engine/golden/ or package files. Golden JSON is only imported (presets.ts), and a test checks the Cathedral preset uses the golden object itself.
- R9.1/R9.2: PRESETS lists the 12 names in the R9 order (test). File -> New runs `view dialog:'gallery'`, and DialogHost renders GalleryDialog, which adds a Blank tile.
- R9.3: choosing a tile dispatches one `replaceDoc` (test: history.past length 1, dialog closes). Blank loads DEFAULT_DOC with the current starter.
- R9.4: tiles load the starter, run applyStyle and draw with StickerArt (SVG renderer). The test waits for 12 sticker-art elements with distinct shapes and non-trivial paths.
- R9.5: shapes match the table. Tests require 12 distinct shapes and looks, both solid and gradient fills, and depth and shadow each both on and off.
- Required tests: every preset passes readStyle with warnings equal to [], its starter exists in the catalog, and its sticker reads back unchanged. Tiles render (GalleryDialog.test). Doc round trip is covered.
- fileActions.test only adapts New to the gallery (clicks Blank); nothing is weakened. Coder records tsc, 317 UI/golden tests and the build as passing.
- Accessibility: tiles are buttons with visible name text, the grid has a group label, and the dialog is titled. Every button does something. No new dependencies, no Microsoft assets (shape names only), no mobile work.

Minor, not blocking: the test named "Cancel and Escape" only exercises Cancel.
