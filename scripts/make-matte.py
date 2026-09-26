# Background mattes for the hero characters (white = person, black = background), one per image.
# Model: BiRefNet (full, general) — the best of the open matting models; the lite one works too.
#
# Setup, once, outside the repo (the same venv as make-depth.py works):
#   .venv-depth/Scripts/python -m pip install onnxruntime numpy pillow
#   curl -L -o birefnet.onnx https://huggingface.co/onnx-community/BiRefNet-ONNX/resolve/main/onnx/model.onnx
# Run from the repo root:
#   MATTE_MODEL=path/to/birefnet.onnx .venv-depth/Scripts/python scripts/make-matte.py design/hero/source design/hero/matte
# Then rebuild the web images: python scripts/make-hero-assets.py (it uses these mattes when present).
import sys, glob, os, numpy as np, onnxruntime as ort
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
sess = ort.InferenceSession(os.environ.get("MATTE_MODEL", "birefnet.onnx"))
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)

for f in sorted(glob.glob(os.path.join(SRC, "*.jpg"))):
    im = Image.open(f).convert("RGB")
    x = (np.asarray(im.resize((1024, 1024), Image.BICUBIC), np.float32) / 255 - MEAN) / STD
    y = sess.run(None, {"input_image": x.transpose(2, 0, 1)[None]})[0][0, 0]
    if y.min() < 0 or y.max() > 1:  # logits → probability
        y = 1 / (1 + np.exp(-y))
    out = Image.fromarray((np.clip(y, 0, 1) * 255).astype(np.uint8)).resize(im.size, Image.BICUBIC)
    name = os.path.splitext(os.path.basename(f))[0] + "-matte.png"
    out.save(os.path.join(OUT, name))
    print(name, out.size)
