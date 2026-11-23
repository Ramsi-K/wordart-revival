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
- `reference.otf`: built by the **prototype** engine (`npm run golden`).
- `reference.png`: rendered from `reference.otf` (`python tools/render-golden.py`).

Rules:
- A reference is only replaced with Ramsi's approval, noted in `DEVLOG.md`.
- Expected one-time differences when the engine is rebuilt: B's holes no longer
  overlap (R2.6). Construction tags (R3.2) were already fixed in the prototype
  before these references were made.
- Ramsi checked Future Racer Arcade, Cathedral, The Hollow and Cosmic Candy
  against her playground screenshots on 2026-11-23.
