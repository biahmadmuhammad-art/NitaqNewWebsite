# Depth maps for the hero characters (white = near, black = far), one per image.
# Model: Depth Anything V2 Small, Apache-2.0 (the Base/Large models are non-commercial: don't swap them in).
#
# Setup, once, outside the repo:
#   python -m venv .venv-depth && .venv-depth/Scripts/python -m pip install onnxruntime numpy pillow
#   curl -L -o model.onnx https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx
# Run from the repo root (DEPTH_MODEL points at the downloaded file):
#   DEPTH_MODEL=path/to/model.onnx .venv-depth/Scripts/python scripts/make-depth.py design/hero/source design/hero/depth
import sys, glob, os, numpy as np, onnxruntime as ort
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
sess = ort.InferenceSession(os.environ.get("DEPTH_MODEL", "model.onnx"))
MEAN = np.array([0.485, 0.456, 0.406], np.float32); STD = np.array([0.229, 0.224, 0.225], np.float32)
W, H = 700, 1246  # multiples of 14, same aspect as the 1536x2752 sources
for f in sorted(glob.glob(os.path.join(SRC, "*.jpg"))):
    im = Image.open(f).convert("RGB")
    x = (np.asarray(im.resize((W, H), Image.BICUBIC), np.float32) / 255 - MEAN) / STD
    d = sess.run(None, {"pixel_values": x.transpose(2, 0, 1)[None]})[0][0]  # relative inverse depth: higher = nearer
    lo, hi = np.percentile(d, 1), np.percentile(d, 99.5)
    d = np.clip((d - lo) / (hi - lo), 0, 1)
    out = Image.fromarray((d * 255).astype(np.uint8)).resize(im.size, Image.BICUBIC)
    name = os.path.splitext(os.path.basename(f))[0] + "-depth.png"
    out.save(os.path.join(OUT, name)); print(name, out.size)
