#!/usr/bin/env python3
"""raw/<name>.<ext> -> design/backdrop/<file>: centre-crop to the manifest's
size_cm aspect, fit long side <= max_px, JPEG at QUALITY, then write px/bytes
back into the manifest. Usage: process.py [design/backdrop] [quality]"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from check import dims

d = Path(sys.argv[1] if len(sys.argv) > 1 else "design/backdrop")
q = sys.argv[2] if len(sys.argv) > 2 else "82"
mp = d / "manifest.json"; m = json.loads(mp.read_text())
for im in m["images"]:
    src = next((d / "raw").glob(im["name"] + ".*"))
    out = d / im["file"]
    w, h = dims(src); want = im["size_cm"]["w"] / im["size_cm"]["h"]
    if abs(w / h - want) / want <= 0.005:   # already the card's aspect (reproject/tile output): no crop
        cw, ch = w, h
    else:
        cw, ch = (round(h * want), h) if w / h > want else (w, round(w / want))
    run = lambda *a: subprocess.run(["sips", *a], capture_output=True, check=True)
    run("-s", "format", "jpeg", "-s", "formatOptions", q, "-c", str(ch), str(cw), str(src), "--out", str(out))
    if max(cw, ch) > m["budget"]["max_px"]:
        run("-Z", str(m["budget"]["max_px"]), str(out))
    run("-s", "format", "jpeg", "-s", "formatOptions", q, str(out), "--out", str(out))
    im["px"] = list(dims(out)); im["bytes"] = out.stat().st_size
mp.write_text(json.dumps(m, indent=2) + "\n")
print("processed", [ (i["name"], i["px"], i["bytes"]) for i in m["images"] ])
