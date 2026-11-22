"""Check that a font file opens and report basic facts.

Usage: python tools/validate_font.py path/to/font.otf  (also accepts .ttf)
Exit code 0 when the font parses and has all capital letters A-Z.
"""

import sys

from fontTools.ttLib import TTFont

CAPS = [chr(c) for c in range(ord("A"), ord("Z") + 1)]


def main(path: str) -> int:
    font = TTFont(path)
    cmap = font.getBestCmap()
    missing = [c for c in CAPS if ord(c) not in cmap]
    print(f"family: {font['name'].getDebugName(1)}")
    print(f"unitsPerEm: {font['head'].unitsPerEm}")
    print(f"glyphs: {len(font.getGlyphOrder())}")
    if missing:
        print(f"missing capitals: {''.join(missing)}")
        return 1
    print("all capitals present")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
