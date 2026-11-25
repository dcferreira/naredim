"""Shared clip list and text loading for the audio tools.

The text source is `Assets/Scripts/core/orders.ts`, dumped to JSON by
`dump_texts.mjs` as {lang: {clip_id: text}}. `--texts FILE` reads the same JSON shape
from a file instead (for experiments).
"""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIO = ROOT / "Assets" / "Audio"
LANGS = ["en", "sl", "pt", "de"]
FORMAT = json.loads((ROOT / "tools" / "audio" / "format.json").read_text())


def clip_ids():
    ids = []
    for n in range(1, 21):
        ids += [f"o{n:02d}", f"o{n:02d}_slow"]
    ids += [f"praise_{n}" for n in (1, 2, 3)]
    ids += ["recap_intro", "closing"]
    return ids  # 45


def is_slow(clip_id):
    return clip_id.endswith("_slow")


def load_texts(texts_path=None):
    if texts_path:
        return json.loads(Path(texts_path).read_text(encoding="utf-8"))
    out = subprocess.run(
        ["node", str(ROOT / "tools" / "audio" / "dump_texts.mjs")],
        check=True, capture_output=True, text=True,
    ).stdout
    return json.loads(out)


def clip_path(lang, clip_id):
    return AUDIO / lang / f"{clip_id}.{FORMAT['ext']}"
