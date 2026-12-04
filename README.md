# WordArt Revival

**[▶ Play it on itch.io](https://ramsi-k.itch.io/wordart-font-generator)** ·
**[Demo video](https://youtu.be/lM5kuHhkaWU)** ·
[How I built it with Kiro (devlog)](https://ramsi-k.itch.io/wordart-font-generator/devlog/1831652/wordart-revival-what-it-is-why-i-made-it-and-how-i-built-it-with-kiro) ·
[Post on X](https://x.com/ramsi_k_/status/2128908350423445670)

WordArt is back from the dead. WordArt Revival is a lettering playground dressed up as a
Windows 98 paint program, and it makes two things: **WordArt stickers** (text bent into arches,
circles and waves, with gradients, outlines, 3D depth and shadows) and **your own installable
font**. Made by Ramsi K with Kiro for the Kiroween Hackathon 2026, category Resurrection.

It runs in the browser on itch.io. The app has no backend and no AI features; everything runs
locally in your browser.

See [DEVLOG.md](DEVLOG.md) for the development log, and [docs/kiro-workflows/](docs/kiro-workflows/)
for the coder notes and reviews of every task Kiro built in a workflow.

![The Studio with the Cathedral preset: font effects on the Font row, an arched WordArt shape with 3D depth, and the A-Z of the downloadable font in the Alphabet panel](docs/images/studio.png)

- **Download font** saves a real, installable `.otf`. It contains 76 characters: capitals A-Z, lowercase a-z,
  digits 0-9 and the symbols `. , ; : ! ? ' " - ( ) & @ #`. Other characters, such as `%`, are not in the font.
- **Download sticker (.png)** saves the picture on the canvas, with its WordArt shape, colours,
  3D depth and shadow.

![The WordArt Gallery: twelve presets, each a font style plus a WordArt look](docs/images/gallery.png)

## How it was built with Kiro

- **Specs:** five built features, each with requirements, design and tasks in
  [`.kiro/specs/`](.kiro/specs/): the font engine (`glyph-model`), the style engine, the
  effects pack, the Studio UI, and lowercase and digits.
- **Workflows:** 48 tasks were built by a coder agent and checked by a separate reviewer agent
  against the spec. Every coder note, review and verdict is in
  [`docs/kiro-workflows/`](docs/kiro-workflows/).
- **Steering and hooks:** [`.kiro/steering/`](.kiro/steering/) holds the project rules (font
  engine invariants, test rules, UI design rules, DevLog rules), and [`.kiro/hooks/`](.kiro/hooks/)
  holds the automation, including a guard that stops Windows running out of terminals.
- **MCP:** FontForge MCP to open and validate real font files, Playwright MCP to drive and
  screenshot the app.
- **Tests:** over 870 Vitest tests, many of them fast-check property tests across all six
  starter fonts, plus ten golden reference fonts approved by Ramsi.
- **Story:** [DEVLOG.md](DEVLOG.md) records each day, and
  [docs/caught-and-fixed.md](docs/caught-and-fixed.md) lists the problems Kiro caught.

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
- `docs/kiro-workflows/` coder notes and reviews for every workflow task
- `docs/itch/` the itch.io page kit (cover, banner, screenshots, GIFs, description)
- `docs/blog/` blog post drafts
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

Made by **Ramsi K** ([ramsi-k.itch.io](https://ramsi-k.itch.io/)), with Kiro.

The Windows 98 look uses [98.css](https://github.com/jdan/98.css) by Jordan Scales (MIT).
Dev and test tools: jsdom, Testing Library, fflate (zip for itch.io) (all MIT).

## License

The code is MIT licensed. Bundled starter fonts keep their own licenses (above).
