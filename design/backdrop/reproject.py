#!/usr/bin/env python3
"""Rectilinear back-wall view from an equirectangular (LDR, tonemapped) panorama.

A level pinhole camera at the viewer's eye looks straight at a flat wall card;
at --zoom 1 each output pixel samples the panorama along the ray through the
matching point on the card (a true through-the-wall view). --zoom z scales that
view about the eye-level point: z < 1 shows a wider slice of the room than the
card subtends, z > 1 a narrower one. A panorama has no scale of its own: things in it
come out at real size on the card when z = (the panorama camera's distance to them) /
(the card's distance from the eye). The camera never
pitches, so verticals stay vertical, and the horizon (eye level) stays where the
card puts it (eye height above the card's bottom) at any zoom.

--eye-cm is where the panorama's horizon lands, in cm above the card's bottom. Set
it to the real eye height for a true through-the-wall view; set it lower to aim the
view higher (a lens shift: verticals stay vertical). The shipped back wall stands at
z=-120 (--dist-cm 170 from the eye at z=+50) with its bottom on the floor 120 cm
below the eye, and uses --zoom 2.68 --eye-cm 170.5: the panorama was shot about 455 cm
from its counter wall from 170.5 cm up, so near the card's middle its counter comes out
about 85-90 cm tall with its feet on the floor (the wall is a little aslant, so less so
toward the edges; see build.sh and the manifest's scale block).

Run (needs numpy + pillow):
  uv run --no-project --with numpy --with pillow python -I reproject.py \
      SRC.jpg OUT.jpg --yaw 0.25 [--zoom 1.0] [--px 2048]
--yaw: panorama column (0..1 of its width) the camera looks at.
--zoom: >1 shows less of the room (narrower view), <1 shows more.
"""
import argparse
import math

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = 200_000_000


def view(pano, out_w, out_h, yaw, width_cm, height_cm, dist_cm, eye_cm, zoom, pitch_deg=0.0):
    ph, pw = pano.shape[:2]
    u = (np.arange(out_w) + 0.5) / out_w
    v = (np.arange(out_h) + 0.5) / out_h
    x = (u - 0.5) * width_cm / zoom                      # cm right of the eye axis
    y = ((height_cm - eye_cm) - v * height_cm) / zoom    # cm above eye level (row 0 = top)
    X, Y = np.meshgrid(x, y)
    Z = np.full_like(X, float(dist_cm))
    if pitch_deg:
        # optional tilt for checking views; the backdrop itself uses 0
        a = math.radians(pitch_deg)
        Y, Z = Y * math.cos(a) + Z * math.sin(a), -Y * math.sin(a) + Z * math.cos(a)
    lon = np.arctan2(X, Z)                     # + = right
    lat = np.arctan2(Y, np.hypot(X, Z))        # + = up
    sx = ((yaw + lon / (2 * math.pi)) % 1.0) * pw - 0.5
    sy = (0.5 - lat / math.pi) * ph - 0.5
    x0 = np.floor(sx).astype(int); y0 = np.clip(np.floor(sy).astype(int), 0, ph - 2)
    fx = (sx - x0)[..., None]; fy = np.clip(sy - y0, 0, 1)[..., None]
    x0 %= pw; x1 = (x0 + 1) % pw
    p = pano.astype(np.float32)
    top = p[y0, x0] * (1 - fx) + p[y0, x1] * fx
    bot = p[y0 + 1, x0] * (1 - fx) + p[y0 + 1, x1] * fx
    return np.clip(top * (1 - fy) + bot * fy, 0, 255).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--yaw", type=float, required=True)
    ap.add_argument("--zoom", type=float, default=1.0)
    ap.add_argument("--px", type=int, default=2048, help="long side")
    ap.add_argument("--width-cm", type=float, default=400)
    ap.add_argument("--height-cm", type=float, default=270)
    ap.add_argument("--dist-cm", type=float, default=330)
    ap.add_argument("--eye-cm", type=float, default=120, help="height of the panorama's horizon above the card's bottom (the eye height, or lower to aim higher)")
    ap.add_argument("--quality", type=int, default=85)
    a = ap.parse_args()
    pano = np.asarray(Image.open(a.src).convert("RGB"))
    asp = a.width_cm / a.height_cm
    w, h = (a.px, round(a.px / asp)) if asp >= 1 else (round(a.px * asp), a.px)
    img = view(pano, w, h, a.yaw, a.width_cm, a.height_cm, a.dist_cm, a.eye_cm, a.zoom)
    Image.fromarray(img).save(a.out, quality=a.quality, optimize=True)
    print(f"{a.out}: {w}x{h} yaw={a.yaw} zoom={a.zoom} horizon at {a.eye_cm / a.height_cm:.1%} from bottom")


if __name__ == "__main__":
    main()
