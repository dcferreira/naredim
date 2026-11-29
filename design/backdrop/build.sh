#!/usr/bin/env bash
# Rebuild the five backdrop JPGs from their CC0 Poly Haven sources.
# Usage: design/backdrop/build.sh DLDIR    (DLDIR: a download folder OUTSIDE the repo)
# Downloads are treated as untrusted data: each goes into its own folder, must be a
# JPEG by magic bytes, and is only ever read as an image. Needs uv (numpy + pillow).
set -euo pipefail
DL=${1:?usage: build.sh DLDIR (outside the repo)}
HERE=$(cd "$(dirname "$0")" && pwd -P)
ROOT=$(cd "$HERE/../.." && pwd -P)          # the repo (or jj workspace) root
mkdir -p "$DL"; DL=$(cd "$DL" && pwd -P)     # absolute and symlink-free from here on
case "$DL/" in "$ROOT"/*) echo "DLDIR must be outside the repo ($ROOT)" >&2; exit 2;; esac
fetch() {  # name url
  mkdir -p "$DL/$1"; local f="$DL/$1/src.jpg"
  # a cached file is reused only if it is a complete JPEG (magic bytes + EOI marker)
  ok() { [ -s "$f" ] && [ "$(head -c3 "$f" | xxd -p)" = "ffd8ff" ] && [ "$(tail -c2 "$f" | xxd -p)" = "ffd9" ]; }
  ok || { rm -f "$f"; curl -sS -f -A 'backdrop-build/1.0' "$2" -o "$f.part" && mv "$f.part" "$f"; }
  ok || { echo "$f is not a complete JPEG" >&2; exit 3; }
}
fetch hdri_studio_country_hall 'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/studio_country_hall.jpg'
fetch tex_plastered_wall_04 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/plastered_wall_04/plastered_wall_04_diff_4k.jpg'
fetch tex_laminate_floor_02 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/laminate_floor_02/laminate_floor_02_diff_4k.jpg'
fetch tex_oak_veneer_01 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/oak_veneer_01/oak_veneer_01_diff_4k.jpg'
py() { uv run --no-project --with numpy --with pillow python -I "$@"; }
cd "$HERE"; mkdir -p raw
# back wall 40 cm behind the table's far edge (z=-120, 170 cm from the eye); the panorama's horizon is
# put 27 cm below eye level (--eye-cm 93 instead of 120), so its counter top sits just above the far edge
py reproject.py "$DL/hdri_studio_country_hall/src.jpg" raw/back_wall.jpg --yaw 0.5122 --zoom 1.0 \
   --dist-cm 170 --eye-cm 93 --quality 95
py patch.py raw/back_wall.jpg --box 1507,828,1716,1052 --src-dy -230 --feather 5   # remove the wall sign (text)
WALL=(--card 220x270 --tex-cm 320 --quality 95 --match raw/back_wall.jpg --match-box 1520,600,1700,820)
py tile.py "$DL/tex_plastered_wall_04/src.jpg" raw/side_wall_left.jpg "${WALL[@]}"
py tile.py "$DL/tex_plastered_wall_04/src.jpg" raw/side_wall_right.jpg "${WALL[@]}" --offset 0.5,0.3
py tile.py "$DL/tex_laminate_floor_02/src.jpg" raw/floor.jpg --card 400x220 --tex-cm 170 --rotate --quality 95 \
   --match raw/back_wall.jpg --match-box 1140,1245,1300,1378
py tile.py "$DL/tex_oak_veneer_01/src.jpg" raw/tabletop.jpg --card 120x80 --tex-cm 183 --rotate --quality 95
python3 -I process.py . 82
python3 -I check.py .
