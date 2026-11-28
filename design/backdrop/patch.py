#!/usr/bin/env python3
"""Patch out a rectangle of an image, in place.

Used to remove the wall sign from the back-wall photo. The box is refilled with a
smooth surface spanned by its four borders, so the wall's light gradient carries
through, plus the fine plaster texture of a clean rectangle at an offset (the
wall directly above the sign). Leave a margin >= feather around what is removed.

  uv run --no-project --with numpy --with pillow python -I patch.py IMG.jpg \
      --box x0,y0,x1,y1 --src-dy -330 [--feather 8] [--quality 95]
"""
import argparse

import numpy as np
from PIL import Image


def _smooth1d(x, k):
    """Moving average along axis 0 (edge-padded), to drop texture from a boundary line."""
    k = max(1, min(k, len(x)) | 1)
    pad = np.pad(x, ((k // 2, k // 2), (0, 0)), mode="edge")
    c = np.cumsum(np.vstack([np.zeros((1, x.shape[1])), pad]), axis=0)
    return (c[k:] - c[:-k]) / k


def _blur(img, r):
    """Separable box blur (edge-padded), used to split the source into base + detail."""
    k = 2 * r + 1
    out = img
    for axis in (0, 1):
        pad = [(0, 0)] * 3; pad[axis] = (r, r)
        p = np.pad(out, pad, mode="edge")
        c = np.cumsum(p, axis=axis, dtype=np.float64)
        c = np.concatenate([np.zeros_like(np.take(c, [0], axis=axis)), c], axis=axis)
        n = out.shape[axis]
        out = (np.take(c, range(k, k + n), axis=axis) - np.take(c, range(0, n), axis=axis)) / k
    return out


def clone_patch(a, box, dx, dy, feather, smooth=31, detail_r=12):
    """Fill box with a smooth surface spanned by its four (smoothed) borders (a Coons patch),
    plus the fine detail of the source rectangle at offset (dx, dy); feather the seam."""
    x0, y0, x1, y1 = box
    out = a.astype(np.float32).copy()
    h, w = y1 - y0, x1 - x0
    top = _smooth1d(out[y0 - 1, x0:x1], smooth); bot = _smooth1d(out[y1, x0:x1], smooth)
    lef = _smooth1d(out[y0:y1, x0 - 1], smooth); rig = _smooth1d(out[y0:y1, x1], smooth)
    u = ((np.arange(w) + 0.5) / w)[None, :, None]; v = ((np.arange(h) + 0.5) / h)[:, None, None]
    c00, c10, c01, c11 = top[0], top[-1], bot[0], bot[-1]
    base = ((1 - v) * top[None] + v * bot[None] + (1 - u) * lef[:, None] + u * rig[:, None]
            - ((1 - u) * (1 - v) * c00 + u * (1 - v) * c10 + (1 - u) * v * c01 + u * v * c11))
    src = out[y0 + dy:y1 + dy, x0 + dx:x1 + dx]
    fill = base + (src - _blur(src, detail_r))
    r = max(1, feather)
    wy = np.clip(np.minimum(np.arange(h) + 1, h - np.arange(h)) / r, 0, 1)
    wx = np.clip(np.minimum(np.arange(w) + 1, w - np.arange(w)) / r, 0, 1)
    alpha = np.minimum.outer(wy, wx)[..., None]
    out[y0:y1, x0:x1] = alpha * fill + (1 - alpha) * out[y0:y1, x0:x1]
    return np.clip(out, 0, 255).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("img")
    ap.add_argument("--box", required=True)
    ap.add_argument("--src-dx", type=int, default=0)
    ap.add_argument("--src-dy", type=int, required=True)
    ap.add_argument("--feather", type=int, default=24)
    ap.add_argument("--quality", type=int, default=95)
    a = ap.parse_args()
    box = tuple(int(v) for v in a.box.split(","))
    img = clone_patch(np.asarray(Image.open(a.img).convert("RGB")), box, a.src_dx, a.src_dy, a.feather)
    Image.fromarray(img).save(a.img, quality=a.quality, optimize=True)
    print(f"{a.img}: patched {box} from offset ({a.src_dx},{a.src_dy}), feather {a.feather}")


if __name__ == "__main__":
    main()
