# Golden examples

Ramsi's approved styles (spec 3 R9). The rebuilt engine must reproduce them.

| Folder | Name | Starter | What makes it |
|---|---|---|---|
| `future-racer-arcade` | Future Racer Arcade | Poppins | Square holes, heavy strokes, 114% width, 75% height, thin bottoms |
| `cathedral` | Cathedral | Bungee | Arch envelope, heart holes, thin verticals, flared feet |
| `the-hollow` | The Hollow | Creepster | Diamond envelope at 50%, star holes, Wavy, Curved +250, tight gap |
| `cosmic-candy` | Cosmic Candy | Zilla Slab | Circle envelope at 50%, heart holes, Wavy, Bounce, tight gap |

Each folder holds:
- `style.json`: the exact settings, copied from the playground with "Copy settings".
- `reference.otf`: built with `npm run golden`. Cosmic Candy's was built by the
  **prototype** engine. Cathedral, The Hollow and Future Racer Arcade were
  rebuilt by the **new engine** (`applyStyle`), see below.
- `reference.png`: rendered from `reference.otf` (`python tools/render-golden.py`).

Rules:
- A reference is only replaced with Ramsi's approval, noted in `DEVLOG.md`.
- Expected one-time differences when the engine is rebuilt: B's holes no longer
  overlap (R2.6). Construction tags (R3.2) were already fixed in the prototype
  before these references were made.
- Ramsi confirmed Future Racer Arcade matches the playground. For Cathedral,
  The Hollow and Cosmic Candy, Kiro compared the reference with her screenshots
  and they matched; she has not explicitly confirmed those three yet.
- **2026-11-23, approved by Ramsi (R9.4):** Cathedral, The Hollow and Future
  Racer Arcade were regenerated with the new engine after the R3.9 thinning
  fix (spec 3 task 4) changed their look. She compared the old and new images
  (`scratch/golden-diff/`) and chose the new look for all three. Cosmic Candy has
  no negative groups, matched unchanged, and keeps its prototype reference.
  To rebuild only some folders: `GOLDEN_ONLY=name1,name2 npm run golden`.

- 2026-11-23, task 9: Cosmic Candy reference.otf regenerated with the new engine. Outlines are identical (golden test passes, rendered image byte-identical), but the old prototype file had a Windows ascent (usWinAscent) of 699 under ink reaching 944, which could clip in Windows apps. The new file has 944. Covered by Ramsi's approval of the new engine's output for all fonts.
- **Day 5, approved by Ramsi (spec 6 task 11, R8.2):** all 10 references rebuilt with the full
  76-character set (A–Z, a–z, 0–9, symbols) after she approved the sheets in
  `.kiro/specs/lowercase-digits/golden-sheets/`, and for MARSH MELT the lowercase Melt foot fix
  (`marsh-melt-m-fix.png`, bottom block). A–Z outlines and advance widths are byte-identical to the
  previous references; only ascent/descent grew to contain the new ink. `reference.png` now shows
  all 76 characters, and the golden test compares all 76.
