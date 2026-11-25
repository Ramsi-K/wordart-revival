"""Render scratch/golden-sheets/<name>.png from the fonts made by golden-sheets.ts.
Usage: python tools/render-golden-sheets.py <folder>   (needs Pillow)
"""
import glob
import json
import os
import sys
from PIL import Image, ImageDraw, ImageFont
folder = sys.argv[1]
label = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 22) if os.name == "nt" else ImageFont.load_default()
LINES = ["abcdefghijklm", "nopqrstuvwxyz", "0123456789", ".,;:!?'\"-()&@#", "Make Some Mischief 2026!", "The Quick Brown Fox (Jumps) & Naps."]
SIZE = 110
ROW = 170
for meta_path in sorted(glob.glob(os.path.join(folder, "*.json"))):
    meta = json.load(open(meta_path, encoding="utf-8"))
    font = ImageFont.truetype(os.path.join(folder, f"{meta['id']}.otf"), SIZE)
    width = max(font.getbbox(t)[2] for t in LINES) + 80
    img = Image.new("RGB", (width, 60 + ROW * len(LINES)), "white")
    d = ImageDraw.Draw(img)
    d.text((20, 15), f"{meta['name']}: new characters and mixed case (for approval)", fill=(110, 110, 110), font=label)
    for i, t in enumerate(LINES):
        d.text((40, 60 + i * ROW), t, fill="black", font=font)
    img.save(os.path.join(folder, f"{meta['id']}.png"))
    print(meta["id"], "ok")
