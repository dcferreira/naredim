"""Placeholder clips with macOS `say` (design §5). Same names as the real clips.

    python3 tools/audio/gen_placeholders.py [--texts FILE] [--lang sl] [--id o03]

Normal takes use `-r 220`; `_slow` takes use `-r 120` (design §5). The real clips come from
gen_tts.py; this refuses to run once tools/audio/.manifest.json exists, unless --overwrite-real.
"""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

from clips import FORMAT, LANGS, clip_ids, clip_path, is_slow, load_texts

VOICES = {"en": "Samantha", "sl": "Tina", "pt": "Joana", "de": "Anna"}
NORMAL_RATE = "220"  # explicit. say -r only stretches speech a little (pauses stay fixed), so
# 220 vs 120 is what gives a slow take at least 1.2x the normal one for every voice
SLOW_RATE = "120"


def render(lang, clip_id, text):
    dest = clip_path(lang, clip_id)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        aiff = Path(tmp) / "c.aiff"
        rate = SLOW_RATE if is_slow(clip_id) else NORMAL_RATE
        cmd = ["say", "-v", VOICES[lang], "-r", rate, "-o", str(aiff), "--"]
        subprocess.run(cmd + [text], check=True)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(aiff),
             *FORMAT["ffmpegArgs"], str(dest)],
            check=True,
        )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--texts")
    ap.add_argument("--lang", choices=LANGS)
    ap.add_argument("--id")
    ap.add_argument("--overwrite-real", action="store_true",
                    help="allow replacing Piper clips (tools/audio/.manifest.json exists)")
    args = ap.parse_args()
    manifest = Path(__file__).with_name(".manifest.json")
    if manifest.exists() and not args.overwrite_real:
        sys.exit("tools/audio/.manifest.json exists: the clips are real Piper recordings. "
                 "Use gen_tts.py, or pass --overwrite-real to replace them with placeholders.")
    texts = load_texts(args.texts)
    missing = []
    for lang in [args.lang] if args.lang else LANGS:
        for cid in [args.id] if args.id else clip_ids():
            text = texts.get(lang, {}).get(cid)
            if not text:
                missing.append(f"{lang}/{cid}")
                continue
            render(lang, cid, text)
    if missing:
        print("no text for:", ", ".join(missing), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
