#!/usr/bin/env python3
"""Generate Assets/Textures/GlowRadial.png: the hint glow's soft halo.

A 64 x 64 RGBA image, white with an alpha that falls off from the centre to
nothing at the rim (a smoothstep of the radius, squared for a soft core). The
glow material tints it (design system `glow-bean`) and adds it on screen, so
only the alpha shape matters. Standard library only, so it runs anywhere:

    python3 tools/art/glow_texture.py
"""

import os
import struct
import zlib

SIZE = 64
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "Assets", "Textures", "GlowRadial.png")


def alpha_at(x: int, y: int) -> int:
    c = (SIZE - 1) / 2
    r = min(1.0, ((x - c) ** 2 + (y - c) ** 2) ** 0.5 / c)
    t = 1.0 - r
    s = t * t * (3 - 2 * t)  # smoothstep: 1 at the centre, 0 at the rim
    return round(255 * s * s)


def png(width: int, height: int, rows: list[bytes]) -> bytes:
    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    raw = b"".join(b"\x00" + row for row in rows)  # filter type 0 per row
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)  # 8-bit RGBA
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


def main() -> None:
    rows = [b"".join(bytes((255, 255, 255, alpha_at(x, y))) for x in range(SIZE)) for y in range(SIZE)]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "wb") as f:
        f.write(png(SIZE, SIZE, rows))
    print(f"wrote {os.path.normpath(OUT)}")


if __name__ == "__main__":
    main()
