"""Create portrait crops of the wide photos for phones (assets/img/m/).

Phones show full-screen sections in portrait, so they only ever see the centre
of a landscape photo. Serving that centre alone keeps full sharpness while
cutting the download roughly in half.

Usage: python3 tools/make_mobile.py
"""
import os
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "assets", "img", "business")
OUT = os.path.join(ROOT, "assets", "img", "m")
RATIO = 0.62  # width / height of the crop, a little wider than a phone screen

os.makedirs(OUT, exist_ok=True)
for name in sorted(os.listdir(SRC)):
    if not name.endswith(".webp"):
        continue
    im = Image.open(os.path.join(SRC, name)).convert("RGB")
    w, h = im.size
    cw = min(w, round(h * RATIO))
    x0 = (w - cw) // 2
    crop = im.crop((x0, 0, x0 + cw, h))
    path = os.path.join(OUT, name)
    crop.save(path, "WEBP", quality=78, method=6)
    print(f"{name}: {w}x{h} -> {crop.size[0]}x{crop.size[1]}, {os.path.getsize(path) // 1024} KB")
