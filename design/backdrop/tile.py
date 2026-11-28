#!/usr/bin/env python3
"""Fill a backdrop card with a seamless CC0 albedo texture at real-world scale.

The card is card_w x card_h cm; the texture covers tex_cm x tex_cm (from the
asset page's dimensions). Output long side = --px; the texture repeats as often
as the card's size needs (no stretching), optionally rotated 90 degrees first
(e.g. to run wood grain along the image width).

  uv run --no-project --with numpy --with pillow python -I tile.py \
      SRC.jpg OUT.jpg --card 400x380 --tex-cm 170 [--rotate] [--px 2048] \
      [--match REF.jpg --match-box x0,y0,x1,y1]
--match: per-channel gain so the card's mean colour equals the mean of a box in
REF (e.g. a plain-plaster patch of the back-wall photo), so unlit cards agree.
"""
import argparse
import math

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = 200_000_000


def tile(src, card_w, card_h, tex_cm, px, rotate=False, offset=(0.0, 0.0)):
    if rotate:
        src = src.transpose(Image.Transpose.ROTATE_90)
    out_w, out_h = (px, round(px * card_h / card_w)) if card_w >= card_h else (round(px * card_w / card_h), px)
    tex_px = round(out_w * tex_cm / card_w)              # texture size in output pixels
    t = np.asarray(src.convert("RGB").resize((tex_px, tex_px), Image.Resampling.LANCZOS))
    ox, oy = int(offset[0] * tex_px), int(offset[1] * tex_px)
    reps_y, reps_x = math.ceil((out_h + oy) / tex_px), math.ceil((out_w + ox) / tex_px)
    big = np.tile(t, (reps_y, reps_x, 1))
    return Image.fromarray(big[oy:oy + out_h, ox:ox + out_w])


def match_mean(img, ref, box):
    a = np.asarray(img).astype(np.float32)
    target = np.asarray(ref.convert("RGB").crop(box)).reshape(-1, 3).astype(np.float32).mean(0)
    gain = target / a.reshape(-1, 3).mean(0)
    return Image.fromarray(np.clip(a * gain, 0, 255).astype(np.uint8)), gain


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--card", required=True, help="WxH in cm, e.g. 400x380")
    ap.add_argument("--tex-cm", type=float, required=True)
    ap.add_argument("--rotate", action="store_true")
    ap.add_argument("--offset", default="0,0", help="start offset as a fraction of one tile, x,y")
    ap.add_argument("--px", type=int, default=2048)
    ap.add_argument("--match", help="reference image for colour matching")
    ap.add_argument("--match-box", help="x0,y0,x1,y1 in the reference image")
    ap.add_argument("--quality", type=int, default=85)
    a = ap.parse_args()
    w, h = (float(v) for v in a.card.lower().split("x"))
    off = tuple(float(v) for v in a.offset.split(","))
    img = tile(Image.open(a.src), w, h, a.tex_cm, a.px, a.rotate, off)
    if a.match:
        box = tuple(int(v) for v in a.match_box.split(","))
        img, gain = match_mean(img, Image.open(a.match), box)
        print(f"colour gain {gain.round(3).tolist()} to match {a.match} box {box}")
    img.save(a.out, quality=a.quality, optimize=True)
    print(f"{a.out}: {img.size[0]}x{img.size[1]} card {w:g}x{h:g} cm, tile {a.tex_cm:g} cm "
          f"({w / a.tex_cm:.2f} x {h / a.tex_cm:.2f} repeats)")


if __name__ == "__main__":
    main()
