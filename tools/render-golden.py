"""Render reference.png for every golden example from its reference.otf.

Usage: python tools/render-golden.py   (needs Pillow)
"""
import json
import os

from PIL import Image, ImageDraw, ImageFont

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".kiro", "specs", "style-engine", "golden")
label = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 22) if os.name == "nt" else ImageFont.load_default()

for name in sorted(os.listdir(root)):
    folder = os.path.join(root, name)
    otf = os.path.join(folder, "reference.otf")
    if not os.path.exists(otf):
        continue
    title = json.load(open(os.path.join(folder, "style.json"), encoding="utf-8"))["name"]
    font = ImageFont.truetype(otf, 110)
    lines = ["ABCDEFGHIJKLM", "NOPQRSTUVWXYZ", "abcdefghijklm", "nopqrstuvwxyz", "0123456789", ".,;:!?'\"-()&@#", title.upper()]
    widths = [font.getbbox(t)[2] for t in lines]
    img = Image.new("RGB", (max(widths) + 80, 60 + 170 * len(lines)), "white")
    d = ImageDraw.Draw(img)
    d.text((20, 15), f"{title}  (golden example)", fill=(110, 110, 110), font=label)
    for i, t in enumerate(lines):
        d.text((40, 60 + i * 170), t, fill="black", font=font)
    img.save(os.path.join(folder, "reference.png"))
    print(name, "ok")
