# WordArt Revival

A customizable typography playground. Pick a starter font, tweak a few controls,
and download your own font. Inspired by Microsoft WordArt, built for the
Kiroween 2026 hackathon (category: Resurrection) with Kiro.

Play it: [itch.io page](https://ramsi-k.itch.io/wordart-revival) (placeholder until the page exists) or the
[GitHub Pages build](https://ramsi-k.github.io/wordart-revival/) (backup link for judges).

See [DEVLOG.md](DEVLOG.md) for the development log, and [docs/kiro-workflows/](docs/kiro-workflows/)
for the coder notes and reviews of every task Kiro built in a workflow.

![The Studio with the Cathedral preset: font effects on the Font row, an arched WordArt shape with 3D depth, and the A-Z of the downloadable font in the Alphabet panel](docs/images/studio.png)

- **Download font** saves a real, installable `.otf`. It contains 76 characters: capitals A-Z, lowercase a-z,
  digits 0-9 and the symbols `. , ; : ! ? ' " - ( ) & @ #`. Other characters, such as `%`, are not in the font.
- **Download sticker (.png)** saves the picture on the canvas, with its WordArt shape, colours,
  3D depth and shadow.

![The WordArt Gallery: twelve presets, each a font style plus a WordArt look](docs/images/gallery.png)

## Run it

Requires Node 22 or newer.

```bash
npm install
npm run dev     # start the app
npm test        # unit and property-based tests
npm run build   # typecheck and production build
npm run zip:itch   # build, then zip dist/ into wordart-revival-itch.zip
```

## Publishing

- **itch.io:** run `npm run zip:itch` and upload `wordart-revival-itch.zip` as an HTML5 project
  ("This file will be played in the browser"). The zip is not committed.
- **GitHub Pages:** `.github/workflows/pages.yml` builds and deploys when started by hand
  (Actions > Deploy to GitHub Pages > Run workflow). Enable it once under Settings > Pages >
  Source: GitHub Actions.

## Optional dev tooling

These are only needed for development, not to run the app.

**Font validation script** (Python 3.10 or newer):

```bash
python -m venv tools/.venv
tools/.venv/Scripts/python -m pip install -r tools/requirements.txt   # Windows
python tools/validate_font.py path/to/font.otf
```

**FontForge MCP** lets Kiro inspect and preview fonts while building.

1. Install [FontForge](https://github.com/fontforge/fontforge/releases).
2. Clone [LHxis/fontforge-mcp](https://github.com/LHxis/fontforge-mcp), create a
   venv, install its `requirements.txt`, then run `bridge.py` and `selftest.py`.
3. Add it to your Kiro MCP config with absolute paths to the venv's `python.exe`
   and `server.py` (the MCP README shows the JSON).
4. Ask Kiro to run `ff_status` to confirm it connects.

## Project layout

- `src/` app and font engine
- `tools/` Python dev scripts
- `.kiro/` steering docs, specs and hooks used to build this project
- `DEVLOG.md` running development log

## Starter fonts

All bundled fonts are under the SIL Open Font License 1.1. Each folder in
`public/fonts/` holds the font, its `OFL.txt` and a `CREDITS.md`.

| Font          | Designer                                       |
| ------------- | ---------------------------------------------- |
| Poppins       | Indian Type Foundry, Jonny Pinhorn, Ninad Kale |
| Source Sans 3 | Paul D. Hunt, Adobe                            |
| Zilla Slab    | Typotheque for Mozilla                         |
| Abril Fatface | TypeTogether                                   |
| Bungee        | David Jonathan Ross                            |
| Creepster     | Sideshow (Font Diner)                          |

Fonts you export are modified versions and get a new name. Reserved Font
Names (Source, Abril, Abril Fatface, Creepster) are never used in exports.

## Credits

The Windows 98 look uses [98.css](https://github.com/jdan/98.css) by Jordan Scales (MIT).
Dev and test tools: jsdom, Testing Library, fflate (zip for itch.io) (all MIT).

## License

The code is MIT licensed. Bundled starter fonts keep their own licenses (above).
