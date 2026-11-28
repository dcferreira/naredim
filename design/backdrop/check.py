#!/usr/bin/env python3
"""Check design/backdrop against its manifest: files exist and are complete
baseline JPEGs (magic bytes, first SOF is SOF0, ends with EOI), <= max_px per side,
total <= max_total_bytes, pixel aspect matches size_cm within 2%, and the
manifest's px/bytes fields match the files. Exit 0 = OK, 1 = problems."""
import json, subprocess, sys
from pathlib import Path

def dims(p):
    out = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(p)],
                         capture_output=True, text=True, check=True).stdout
    v = {l.split(":")[0].strip(): int(l.split(":")[1]) for l in out.splitlines()[1:] if ":" in l}
    return v["pixelWidth"], v["pixelHeight"]

def jpeg_problem(p):
    b = p.read_bytes()
    if b[:3] != b"\xff\xd8\xff":
        return "not a JPEG (magic bytes)"
    if b[-2:] != b"\xff\xd9":
        return "truncated JPEG (no EOI marker)"
    i = 2
    while i + 4 <= len(b) and b[i] == 0xFF:
        marker, seglen = b[i + 1], int.from_bytes(b[i + 2:i + 4], "big")
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            return None if marker == 0xC0 else f"not baseline (SOF marker 0x{marker:02X})"
        i += 2 + seglen
    return "no SOF marker found"


def check(d):
    d = Path(d)
    m = json.loads((d / "manifest.json").read_text())
    errs, total = [], 0
    for im in m["images"]:
        f = d / im["file"]
        if not f.is_file() or f.stat().st_size == 0:
            errs.append(f"{im['name']}: missing {f}"); continue
        jp = jpeg_problem(f)
        if jp:
            errs.append(f"{im['name']}: {jp}"); continue
        w, h = dims(f); b = f.stat().st_size; total += b
        if max(w, h) > m["budget"]["max_px"]:
            errs.append(f"{im['name']}: {w}x{h} exceeds {m['budget']['max_px']} px")
        want = im["size_cm"]["w"] / im["size_cm"]["h"]
        if abs(w / h - want) / want > 0.02:
            errs.append(f"{im['name']}: aspect {w/h:.3f} != size_cm {want:.3f}")
        if im.get("px") != [w, h] or im.get("bytes") != b:
            errs.append(f"{im['name']}: manifest px/bytes {im.get('px')}/{im.get('bytes')} != file {[w,h]}/{b}")
    if total > m["budget"]["max_total_bytes"]:
        errs.append(f"total {total} B exceeds {m['budget']['max_total_bytes']} B")
    return errs, total

if __name__ == "__main__":
    errs, total = check(sys.argv[1] if len(sys.argv) > 1 else "design/backdrop")
    for e in errs: print("FAIL", e)
    print(f"{'OK' if not errs else 'FAILED'}: {len(errs)} problems, total {total} B")
    sys.exit(1 if errs else 0)
