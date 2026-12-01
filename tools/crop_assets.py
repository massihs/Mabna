"""Extract site images from the reference screenshots.

Coordinates are given in a 2000x1500 reference frame and scaled to the
real screenshot size. Replace the generated files with the original
high-resolution assets whenever they are available.
Usage: python3 tools/crop_assets.py <screenshots_dir>
"""
import sys, os
from PIL import Image, ImageFilter, ImageOps

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "img")
SHOTS = {
    "hero": "d8bac696-image.png",
    "biz": "4a1954d5-image.png",
    "solar": "c068ce2d-image.png",
    "logos": "bfa196cf-image.png",
    "cnc": "2d91385a-image.png",
    "atlas": "52ca3388-image.png",
    "products": "9b1071e8-image.png",
}
_cache = {}

def shot(key):
    if key not in _cache:
        _cache[key] = Image.open(os.path.join(SRC, SHOTS[key])).convert("RGB")
    return _cache[key]

def crop(key, box):
    im = shot(key)
    s = im.width / 2000
    return im.crop(tuple(round(v * s) for v in box))

def save_jpg(img, path, sharpen=True):
    if sharpen:
        img = img.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    img.save(os.path.join(OUT, path), "JPEG", quality=88, optimize=True, progressive=True)

def save_logo(img, path, pad=6):
    """Dark-on-white logo -> black ink with alpha (themeable via CSS)."""
    g = ImageOps.grayscale(img)
    alpha = g.point(lambda v: 0 if v > 245 else min(255, int((255 - v) * 1.08)))
    bbox = alpha.getbbox()
    alpha = alpha.crop(bbox)
    out = Image.new("RGBA", (alpha.width + 2 * pad, alpha.height + 2 * pad), (0, 0, 0, 0))
    ink = Image.new("RGBA", alpha.size, (20, 20, 22, 255))
    ink.putalpha(alpha)
    out.paste(ink, (pad, pad))
    out.save(os.path.join(OUT, path), optimize=True)

# Hero panels (rounded corners trimmed)
hero = [
    ("trade-port", 780), ("mining-pit", 971), ("molten-steel", 1161),
    ("nano-lab", 1351), ("wind-solar", 1541), ("saffron-agri", 1732),
]
for name, x in hero:
    save_jpg(crop("hero", (x + 9, 562, x + 147, 1040)), f"hero/{name}.jpg")

# Business area cards (below the number badge)
biz = [("trading", 70), ("investment", 447), ("industrial", 824), ("energy", 1202), ("mining", 1579)]
for name, x in biz:
    save_jpg(crop("biz", (x, 921, x + 351, 1303)), f"business/{name}.jpg")

# Wide feature images
save_jpg(crop("solar", (0, 490, 1332, 1234)), "business/energy-wide.jpg")
save_jpg(crop("cnc", (668, 370, 2000, 1114)), "business/industrial-wide.jpg")

# Project atlas map
save_jpg(crop("atlas", (96, 560, 566, 1000)), "projects/iran-atlas.jpg", sharpen=False)

# Logos
logos = {
    "mabna-holding": ("hero", (872, 285, 1122, 348)),
    "mabna-foolad-asia": ("logos", (238, 615, 368, 730)),
    "mabna-foolad-parsian": ("logos", (708, 612, 828, 730)),
    "mabna-steel-caspian": ("logos", (1170, 608, 1295, 730)),
    "talayeh-afrooz-tirana": ("logos", (1645, 615, 1750, 728)),
    "arna-nano-faravar": ("logos", (245, 870, 360, 985)),
    "ferro-poulad-alborz": ("logos", (688, 872, 850, 985)),
    "dirgodaz-azar-mahan": ("logos", (1405, 895, 1520, 962)),
}
for name, (key, box) in logos.items():
    save_logo(crop(key, box), f"logos/{name}.png")

# Products (two rows of five)
products = [
    "nano", "steel-billet", "copper-cathode", "iron-ore-concentrate", "copper-concentrate",
    "steel-balls", "iron-ore-pellets", "magnesium-carbonate", "chromite-sand", "direct-reduced-iron",
]
cols = [72, 449, 826, 1204, 1581]
for i, name in enumerate(products):
    x = cols[i % 5]
    y = 440 if i < 5 else 978
    save_jpg(crop("products", (x + 6, y, x + 342, y + 300)), f"products/{name}.jpg")
print("done")

# Holding mark only (for the header, wordmark is set in CSS)
save_logo(crop("hero", (872, 285, 935, 348)), "logos/mabna-mark.png", pad=2)
