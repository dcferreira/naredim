#!/usr/bin/env python3
"""Flat start-view mock of the backdrop: ray-casts the five cards at their
manifest poses (table frame) from the preview eye, unlit, like the cards.

  uv run --no-project --with numpy --with pillow python -I mock.py DIR OUT.jpg \
      [--pitch -34.3] [--vfov 36.6] [--w 1200 --h 1372]

DIR holds manifest.json and the five JPGs. The eye is at (0, 45, 50): 45 cm above
the tabletop, 50 cm back from the near edge (core/tableFrame.ts).
"""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

EYE = np.array([0.0, 45.0, 50.0])


def cards(d, m):
    """(name, image, centre, u axis (image right), v axis (image down), w, h) per card."""
    # u = image right, v = image down, as seen from inside the room (naredim-scene's mapping)
    axes = {
        "back_wall": ((1, 0, 0), (0, -1, 0)),          # image left = room left
        "side_wall_left": ((0, 0, -1), (0, -1, 0)),    # image right = toward the back wall (-z)
        "side_wall_right": ((0, 0, 1), (0, -1, 0)),    # image left = toward the back wall
        "floor": ((1, 0, 0), (0, 0, 1)),               # image top = toward the back wall
        "tabletop": ((1, 0, 0), (0, 0, 1)),            # image top = the table's far edge
    }
    out = []
    for im in m["images"]:
        u, v = (np.array(a, float) for a in axes[im["name"]])
        img = np.asarray(Image.open(d / im["file"]).convert("RGB"))
        out.append((im["name"], img, np.array(im["suggested_pose"]["center_cm"], float), u, v,
                    im["size_cm"]["w"], im["size_cm"]["h"]))
    # stand-in for the lens's table slab: its 3 cm front face with the cream edge line (design.md §2)
    out.append(("table_edge", np.full((2, 2, 3), (236, 224, 198), np.uint8), np.array([0.0, -1.5, 0.0]),
                np.array([1.0, 0, 0]), np.array([0, -1.0, 0]), 120, 3))
    return out


def render(d, w, h, pitch_deg, vfov_deg):
    m = json.loads((d / "manifest.json").read_text())
    f = (h / 2) / math.tan(math.radians(vfov_deg) / 2)
    xs = (np.arange(w) + 0.5 - w / 2) / f
    ys = (h / 2 - np.arange(h) - 0.5) / f
    X, Y = np.meshgrid(xs, ys)
    dirs = np.stack([X, Y, -np.ones_like(X)], -1)
    a = math.radians(pitch_deg)
    rot = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    dirs = dirs @ rot.T
    best_t = np.full((h, w), np.inf)
    out = np.full((h, w, 3), 40, np.uint8)
    for name, img, c, u, v, cw, ch in cards(d, m):
        n = np.cross(v, u)  # any normal; we take both sides
        denom = dirs @ n
        with np.errstate(divide="ignore", invalid="ignore"):
            t = ((c - EYE) @ n) / denom
        p = EYE + dirs * t[..., None]
        su = ((p - c) @ u) / cw + 0.5
        sv = ((p - c) @ v) / ch + 0.5
        hit = (t > 0) & (t < best_t) & (su >= 0) & (su < 1) & (sv >= 0) & (sv < 1)
        ih, iw = img.shape[:2]
        px = np.clip((su * iw).astype(int), 0, iw - 1)
        py = np.clip((sv * ih).astype(int), 0, ih - 1)
        out[hit] = img[py[hit], px[hit]]
        best_t[hit] = t[hit]
    return Image.fromarray(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dir"); ap.add_argument("out")
    ap.add_argument("--pitch", type=float, default=-34.3)
    ap.add_argument("--vfov", type=float, default=36.6)
    ap.add_argument("--w", type=int, default=1200)
    ap.add_argument("--h", type=int, default=1372)
    a = ap.parse_args()
    render(Path(a.dir), a.w, a.h, a.pitch, a.vfov).save(a.out, quality=90)
    print(f"{a.out}: {a.w}x{a.h} pitch {a.pitch} vfov {a.vfov}")


if __name__ == "__main__":
    main()
