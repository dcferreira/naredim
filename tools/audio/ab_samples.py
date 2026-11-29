"""A/B listening samples for the pt and sl voices (tech lead #97/#99): Daniel picks by ear.

    python3 tools/audio/ab_samples.py search --language pt --accent portuguese   # library, free
    python3 tools/audio/ab_samples.py render                                     # candidates.json -> mp3s

Samples go to design/audio-ab/<lang>/<clip>_<label>.mp3 (gitignored: a decision aid, not shipped),
rendered through gen_tts's POST_FILTER and format so the levels match the shipped clips. The
candidates are listed in design/audio-ab/candidates.json:
    {"pt": [{"label": "C_el-<name>", "voice_id": "...", "voice_name": "...", "model": "...",
             "language_code": null, "slow": {"method": "speed", "value": 0.75}}], "sl": [...]}
Characters sent are logged to tools/audio/elevenlabs-usage.json; responses are cached.
"""
import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import elevenlabs
import gen_tts
from clips import FORMAT, ROOT, load_texts

AB = ROOT / "design" / "audio-ab"
CLIPS = ["o01", "praise_1"]


def search(args):
    client = elevenlabs.Client(elevenlabs.api_key())
    voices = client.shared_voices(language=args.language, accent=args.accent, gender=args.gender,
                                  search=args.search, page_size=args.n, sort="usage_character_count_1y")
    for v in voices:
        verified = ", ".join(f"{x.get('language')}/{x.get('accent')}/{x.get('model_id')}"
                             for x in v.get("verified_languages") or [])
        print(f"{v['name']!r} voice_id={v['voice_id']} owner={v['public_owner_id']} accent={v.get('accent')} "
              f"locale={v.get('locale')} gender={v.get('gender')} age={v.get('age')} "
              f"notice_period={v.get('notice_period')} free_users_allowed={v.get('free_users_allowed')} "
              f"rate={v.get('rate')} used_1y={v.get('usage_character_count_1y')}\n   verified: {verified}\n"
              f"   {(v.get('description') or '')[:160]}")


def render(args):
    cands = json.loads((AB / "candidates.json").read_text(encoding="utf-8"))
    texts = load_texts()
    clips = args.clips.split(",") if args.clips else CLIPS
    todo = [(lang, c, cid) for lang, cs in cands.items() for c in cs for cid in clips
            if args.force or not (AB / lang / f"{cid}_{c['label']}.{FORMAT['ext']}").exists()]
    chars = sum(len(texts[lang][cid]) for lang, _, cid in todo)
    print(f"{len(todo)} samples to render, {chars} characters at most")
    if not todo:
        return
    client = elevenlabs.Client(elevenlabs.api_key())
    elevenlabs.check_budget(client, chars)
    try:
        for lang, c, cid in todo:
            dest = AB / lang / f"{cid}_{c['label']}.{FORMAT['ext']}"
            dest.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.TemporaryDirectory() as tmp:
                raw = Path(tmp) / "raw"
                client.synth(c, texts[lang][cid], slow=cid.endswith("_slow"), dest=raw)
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", gen_tts.POST_FILTER,
                                *FORMAT["ffmpegArgs"], str(dest)], check=True)
            print("wrote", dest.relative_to(ROOT))
    finally:
        if client.chars_sent:
            total = elevenlabs.log_usage(elevenlabs.USAGE, client.chars_sent, client.requests, "ab_samples render")
            print(f"ElevenLabs: sent {client.chars_sent} characters ({total} logged in all)")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search")
    s.add_argument("--language", required=True)
    s.add_argument("--accent")
    s.add_argument("--gender")
    s.add_argument("--search")
    s.add_argument("-n", type=int, default=15)
    r = sub.add_parser("render")
    r.add_argument("--force", action="store_true")
    r.add_argument("--clips", help="comma-separated clip ids (default: o01,praise_1)")
    args = ap.parse_args()
    {"search": search, "render": render}[args.cmd](args)


if __name__ == "__main__":
    sys.exit(main())
