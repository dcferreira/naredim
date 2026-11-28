#!/usr/bin/env bash
# Rebuild the five backdrop JPGs from their CC0 Poly Haven sources.
# Usage: design/backdrop/build.sh DLDIR    (DLDIR: a download folder OUTSIDE the repo)
# Downloads are treated as untrusted data: each goes into its own folder, must be a
# JPEG by magic bytes, and is only ever read as an image. Needs uv (numpy + pillow).
set -euo pipefail
DL=${1:?usage: build.sh DLDIR (outside the repo)}
HERE=$(cd "$(dirname "$0")" && pwd)
case "$(cd "$DL" 2>/dev/null && pwd || echo "$DL")/" in "$(git -C "$HERE" rev-parse --show-toplevel 2>/dev/null || echo /nonexistent)"/*) echo "DLDIR must be outside the repo" >&2; exit 2;; esac
fetch() {  # name url
  mkdir -p "$DL/$1"; local f="$DL/$1/src.jpg"
  [ -s "$f" ] || curl -sS -f -A 'backdrop-build/1.0' "$2" -o "$f"
  [ "$(head -c3 "$f" | xxd -p)" = "ffd8ff" ] || { echo "$f is not a JPEG" >&2; exit 3; }
}
fetch hdri_studio_country_hall 'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/studio_country_hall.jpg'
fetch tex_plastered_wall_04 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/plastered_wall_04/plastered_wall_04_diff_4k.jpg'
fetch tex_laminate_floor_02 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/laminate_floor_02/laminate_floor_02_diff_4k.jpg'
fetch tex_oak_veneer_01 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/oak_veneer_01/oak_veneer_01_diff_4k.jpg'
py() { uv run --no-project --with numpy --with pillow python -I "$@"; }
cd "$HERE"; mkdir -p raw
py reproject.py "$DL/hdri_studio_country_hall/src.jpg" raw/back_wall.jpg --yaw 0.54 --zoom 0.8 --quality 95
WALL=(--card 380x270 --tex-cm 320 --quality 95 --match raw/back_wall.jpg --match-box 1502,228,1729,637)
py tile.py "$DL/tex_plastered_wall_04/src.jpg" raw/side_wall_left.jpg "${WALL[@]}"
py tile.py "$DL/tex_plastered_wall_04/src.jpg" raw/side_wall_right.jpg "${WALL[@]}" --offset 0.5,0.3
py tile.py "$DL/tex_laminate_floor_02/src.jpg" raw/floor.jpg --card 400x380 --tex-cm 170 --rotate --quality 95 \
   --match raw/back_wall.jpg --match-box 91,1297,1138,1366
py tile.py "$DL/tex_oak_veneer_01/src.jpg" raw/tabletop.jpg --card 120x80 --tex-cm 183 --rotate --quality 95
python3 -I process.py . 82
python3 -I check.py .
