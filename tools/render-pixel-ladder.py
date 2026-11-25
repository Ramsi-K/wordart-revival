"""Render scratch/pixel-ladder/<font>.png from the ladder fonts made by pixel-ladder.ts.
Usage: python tools/render-pixel-ladder.py <folder>   (needs Pillow)
"""
import glob
import json
import os
import sys
from PIL import Image, ImageDraw, ImageFont
folder = sys.argv[1]
label = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 22) if os.name == "nt" else ImageFont.load_default()
LINES = ["ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz", "0123456789  .,;:!?'\"-()&@#"]
SIZE = 80
ROW = 100
for meta_path in sorted(glob.glob(os.path.join(folder, "*.json"))):
    meta = json.load(open(meta_path, encoding="utf-8"))
    grids = list(range(40, meta["top"] + 1, 10))
    fonts = {g: ImageFont.truetype(os.path.join(folder, f"{meta['id']}-{g}.otf"), SIZE) for g in grids}
    width = max(f.getbbox(t)[2] for f in fonts.values() for t in LINES) + 160
    img = Image.new("RGB", (width, 50 + len(grids) * (len(LINES) * ROW + 50)), "white")
    d = ImageDraw.Draw(img)
    d.text((20, 12), f"{meta['name']}: Pixel ladder, grids {grids[0]} to {grids[-1]}", fill=(110, 110, 110), font=label)
    y = 50
    for g in grids:
        d.text((20, y), f"grid {g}", fill=(200, 0, 0), font=label)
        y += 30
        for t in LINES:
            d.text((40, y), t, fill="black", font=fonts[g])
            y += ROW
        y += 20
    img.save(os.path.join(folder, f"{meta['id']}.png"))
    print(meta["id"], "ok")
