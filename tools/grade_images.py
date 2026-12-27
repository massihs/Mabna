"""Give every photograph the same grade: blue shadows, warm highlights, slightly lower saturation.

Run once on new original images (grading is cumulative):
    python3 tools/grade_images.py assets/img/business/new.webp ...
Without arguments it grades the business, hero and mobile folders.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHADOW = np.array([0.047, 0.118, 0.235])     # deep blue, close to the brand navy
HIGHLIGHT = np.array([1.0, 0.93, 0.80])      # warm champagne


def grade(path):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32) / 255
    lum = a @ np.array([0.2126, 0.7152, 0.0722])
    lum3 = lum[..., None]
    # 1. saturation down 12 %
    a = lum3 + (a - lum3) * 0.88
    # 2. split tone: blend shadows towards blue, highlights towards champagne
    ws = (1 - lum3) ** 2.2
    wh = lum3 ** 2.4
    a = a * (1 - 0.22 * ws) + SHADOW * 0.22 * ws
    a = a * (1 - 0.10 * wh) + a * HIGHLIGHT * 0.10 * wh
    # 3. gentle S-curve
    a = np.clip(a, 0, 1)
    a = a + 0.10 * (a - a * a) * (2 * a - 1) * -1 + 0.06 * (a - 0.5) * (1 - abs(2 * a - 1))
    out = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    out.save(path, "WEBP", quality=86, method=6)
    print("graded", os.path.relpath(path, ROOT))


if __name__ == "__main__":
    files = sys.argv[1:] or sum((glob.glob(os.path.join(ROOT, "assets/img", d, "*.webp")) for d in ("business", "hero", "m")), [])
    for f in files:
        grade(f)
