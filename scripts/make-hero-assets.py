# Builds the hero's web images from design/hero/source + design/hero/depth (run make-depth.py first).
# Output (public/hero): <name>-640.webp / <name>-1080.webp with an alpha matte, and <name>-depth.webp.
# The matte: subject = depth above the background, holes filled (a face inside a hood sits deeper than
# the hood rim), edge feathered; bright glow (spells, light trails) kept even outside the silhouette;
# the bottom 14% fades out so figures melt into the hero's lower edge.
#   python scripts/make-hero-assets.py
import os, numpy as np, cv2
from PIL import Image

SRC, DEPTH, OUT = "design/hero/source", "design/hero/depth", "public/hero"
NAMES = [f"{r}-{v}" for r in ("developer", "writer", "designer") for v in ("base", "wizard")]
os.makedirs(OUT, exist_ok=True)

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

for n in NAMES:
    im = np.asarray(Image.open(f"{SRC}/{n}.jpg").convert("RGB"), np.float32) / 255
    d = np.asarray(Image.open(f"{DEPTH}/{n}-depth.png").convert("L"), np.float32) / 255
    h, w = d.shape
    solid = (d > 0.22).astype(np.uint8) * 255
    flood, ffmask = solid.copy(), np.zeros((h + 2, w + 2), np.uint8)
    for seed in ((0, 0), (w - 1, 0)):
        if flood[seed[1], seed[0]] == 0:
            cv2.floodFill(flood, ffmask, seed, 128)
    solid = np.where(flood == 128, 0, 255).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    solid = cv2.erode(solid, np.ones((3, 3), np.uint8), iterations=2)
    alpha = cv2.GaussianBlur(solid, (0, 0), 2.2).astype(np.float32) / 255
    luma = im @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    alpha = np.maximum(alpha, smooth(0.16, 0.40, luma))
    alpha *= smooth(1.0, 0.86, np.linspace(0, 1, h, dtype=np.float32))[:, None]
    rgba = np.dstack([im, alpha])
    full = Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA")
    for width in (640, 1080):
        full.resize((width, round(width * h / w)), Image.LANCZOS).save(f"{OUT}/{n}-{width}.webp", "WEBP", quality=82, method=6)
    Image.open(f"{DEPTH}/{n}-depth.png").convert("L").resize((512, 918), Image.LANCZOS).save(f"{OUT}/{n}-depth.webp", "WEBP", quality=90, method=6)
    print(n, "ok")
