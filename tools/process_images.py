"""Extract, upscale and export all site imagery.

Crops come from the reference screenshots (coordinates in a 2000x1500 frame).
When an EDSR x4 model is given, small crops are upscaled with super-resolution
(OpenCV dnn_superres) before being exported as WebP.

Usage:
  python3 tools/process_images.py <screenshots_dir> [EDSR_x4.pb] [cache_dir]

Replace files in assets/img/ with original high-resolution assets whenever
they become available (keep the same names).
"""
import os
import sys

from PIL import Image, ImageFilter, ImageOps

SRC = sys.argv[1]
MODEL = sys.argv[2] if len(sys.argv) > 2 else None
CACHE = sys.argv[3] if len(sys.argv) > 3 else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "img")

SHOTS = {
    "hero": "d8bac696-image.png",
    "biz": "4a1954d5-image.png",
    "solar": "c068ce2d-image.png",
    "logos": "bfa196cf-image.png",
    "cnc": "2d91385a-image.png",
    "products": "9b1071e8-image.png",
}
_shots = {}
_sr = None


def shot(key):
    if key not in _shots:
        _shots[key] = Image.open(os.path.join(SRC, SHOTS[key])).convert("RGB")
    return _shots[key]


def crop(key, box):
    im = shot(key)
    s = im.width / 2000
    return im.crop(tuple(round(v * s) for v in box))


def upscale(img, name):
    """EDSR x4 (cached) or Lanczos fallback."""
    global _sr
    if CACHE:
        cached = os.path.join(CACHE, name.replace("/", "__") + ".png")
        if os.path.exists(cached):
            return Image.open(cached).convert("RGB")
    if MODEL:
        import cv2
        import numpy as np
        if _sr is None:
            _sr = cv2.dnn_superres.DnnSuperResImpl_create()
            _sr.readModel(MODEL)
            _sr.setModel("edsr", 4)
        arr = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)
        out = Image.fromarray(cv2.cvtColor(_sr.upsample(arr), cv2.COLOR_BGR2RGB))
    else:
        out = img.resize((img.width * 4, img.height * 4), Image.LANCZOS)
    if CACHE:
        os.makedirs(CACHE, exist_ok=True)
        out.save(cached)
    print("  upscaled", name, out.size, flush=True)
    return out


def export(img, path, width, sharpen=40, quality=82):
    if img.width > width:
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    if sharpen:
        img = img.filter(ImageFilter.UnsharpMask(radius=1.0, percent=sharpen, threshold=2))
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    img.save(full, "WEBP", quality=quality, method=6)
    print("wrote", path, img.size, flush=True)


def export_logo(img, path, pad=12):
    """Dark-on-white logo -> near-black ink with alpha (themeable via CSS filter)."""
    g = ImageOps.grayscale(img)
    alpha = g.point(lambda v: 0 if v > 242 else min(255, int((255 - v) * 1.1)))
    alpha = alpha.crop(alpha.getbbox())
    out = Image.new("RGBA", (alpha.width + 2 * pad, alpha.height + 2 * pad), (0, 0, 0, 0))
    ink = Image.new("RGBA", alpha.size, (18, 18, 20, 255))
    ink.putalpha(alpha)
    out.paste(ink, (pad, pad))
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    out.save(full, optimize=True)
    print("wrote", path, out.size, flush=True)


HERO = [("trade-port", 780), ("mining-pit", 971), ("molten-steel", 1161),
        ("nano-lab", 1351), ("wind-solar", 1541), ("saffron-agri", 1732)]
BUSINESS = [("trading", 70), ("investment", 447), ("industrial", 824), ("energy", 1202), ("mining", 1579)]
PRODUCTS = ["nano", "steel-billet", "copper-cathode", "iron-ore-concentrate", "copper-concentrate",
            "steel-balls", "iron-ore-pellets", "magnesium-carbonate", "chromite-sand", "direct-reduced-iron"]
LOGOS = {
    "mabna-mark": ("hero", (872, 285, 935, 348)),
    "mabna-foolad-asia": ("logos", (238, 615, 368, 730)),
    "mabna-foolad-parsian": ("logos", (708, 612, 828, 730)),
    "mabna-steel-caspian": ("logos", (1170, 608, 1295, 730)),
    "talayeh-afrooz-tirana": ("logos", (1645, 615, 1750, 728)),
    "arna-nano-faravar": ("logos", (245, 870, 360, 985)),
    "ferro-poulad-alborz": ("logos", (688, 872, 850, 985)),
    "dirgodaz-azar-mahan": ("logos", (1405, 895, 1520, 962)),
}

if __name__ == "__main__":
    for name, (key, box) in LOGOS.items():
        export_logo(upscale(crop(key, box), "logo/" + name), f"logos/{name}.png")

    for name, x in HERO:
        export(upscale(crop("hero", (x + 9, 562, x + 147, 1040)), "hero/" + name), f"hero/{name}.webp", 640)

    for name, x in BUSINESS:
        export(upscale(crop("biz", (x, 921, x + 351, 1303)), "biz/" + name), f"business/{name}.webp", 1400)

    export(crop("solar", (0, 490, 1332, 1234)), "business/energy-wide.webp", 2000, sharpen=30)
    export(crop("cnc", (668, 370, 2000, 1114)), "business/industrial-wide.webp", 2000, sharpen=30)

    cols = [72, 449, 826, 1204, 1581]
    for i, name in enumerate(PRODUCTS):
        x = cols[i % 5]
        y = 440 if i < 5 else 978
        export(upscale(crop("products", (x + 6, y, x + 342, y + 300)), "prod/" + name),
               f"products/{name}.webp", 960, quality=86)
