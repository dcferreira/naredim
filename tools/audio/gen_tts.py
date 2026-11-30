"""The spoken clips, from CLIP_TEXT in orders.ts, with each language's engine in voices.json:
ElevenLabs (all four languages since #107, via elevenlabs.py) or Piper (local neural TTS, the fallback).

    python3 tools/audio/gen_tts.py [--lang sl] [--id o03] [--force] [--list]

One command renders what changed: each clip has a fingerprint (engine, voice, model and config
hashes, speed, output format, post-processing, text) in tools/audio/.manifest.json, and a clip whose
fingerprint and file are unchanged is skipped. Piper slow takes are separate syntheses at length
scale `slow_length_scale` (in voices.json, tuned so a slow take is at least 1.2x as long); an
ElevenLabs voice sets its own `slow` (Eleven v4 ignores speed, so ours stretch the normal take
with atempo 0.75). A clip is written to a temporary file, checked, and only then moved into place; the
manifest is saved after every clip, so an interrupted run keeps what it finished.
Piper languages need a `piper` on PATH (`uv tool install piper-tts==1.8.0`) or the venv in tools/audio/README.md.
"""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

import elevenlabs
from clips import AUDIO, FORMAT, LANGS, ROOT, clip_ids, is_slow, load_texts

HERE = ROOT / "tools" / "audio"
VOICES = json.loads((HERE / "voices.json").read_text(encoding="utf-8"))
MANIFEST = HERE / ".manifest.json"
MODELS = HERE / "models"
VENV_PYTHON = HERE / ".venv" / "bin" / "python"

# Trim leading and trailing silence, then even out loudness. Part of every fingerprint.
POST_FILTER = (
    "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,"
    "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse,"
    "loudnorm=I=-18:TP=-2:LRA=7"
)
# Extra piper arguments, if any are ever needed. They feed both the command and the fingerprint.
PIPER_ARGS = []
MIN_CLIP_SECONDS = 0.2


def engine_of(voices, lang):
    return voices["voices"][lang].get("engine", "piper")


def fingerprint(voices, lang, clip_id, text):
    voice = voices["voices"][lang]
    if engine_of(voices, lang) == "elevenlabs":
        # Sound-relevant fields only: renaming a voice or editing its licence note re-renders nothing.
        slow = voice["slow"] if is_slow(clip_id) else None
        payload = ["elevenlabs", elevenlabs.OUTPUT_FORMAT, voice["model"], voice["voice_id"],
                   voice.get("language_code"), voice.get("voice_settings"), slow, FORMAT, POST_FILTER, text]
        return hashlib.sha256(json.dumps(payload, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
    scale = voices["slow_length_scale"] if is_slow(clip_id) else 1.0
    payload = [voices["engine"], voice["name"], voice["onnx_sha256"], voice["config_sha256"],
               voices["revision"], scale, PIPER_ARGS, FORMAT, POST_FILTER, text]
    return hashlib.sha256(json.dumps(payload, ensure_ascii=False, sort_keys=True).encode()).hexdigest()


def is_current(manifest, key, fp, dest, force):
    return not force and manifest.get(key) == fp and dest.is_file()


def pending(texts, out_dir, manifest_path, langs=LANGS, ids=None, force=False, voices=None):
    """Keys of the clips render_all would render now, without rendering anything."""
    voices = voices or VOICES
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
    return [f"{lang}/{cid}" for lang in langs for cid in ids or clip_ids()
            if not is_current(manifest, f"{lang}/{cid}", fingerprint(voices, lang, cid, texts[lang][cid]),
                              out_dir / lang / f"{cid}.{FORMAT['ext']}", force)]


def probe_seconds(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                          str(path)], capture_output=True, text=True).stdout.strip()
    try:
        return float(out)
    except ValueError:
        return 0.0


def save_manifest(path, manifest):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(manifest, indent=1, sort_keys=True) + "\n")
    os.replace(tmp, path)


def render_all(texts, synth, out_dir, manifest_path, langs=LANGS, ids=None, force=False, voices=None):
    """Render the clips whose fingerprint or file changed. Returns (rendered, skipped) key lists.

    `synth(lang, text, length_scale, wav_path)` writes a wav; tests pass a fake.
    """
    voices = voices or VOICES
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
    if ids is None:  # a full run: forget clips that no longer exist in these languages
        live = {f"{lang}/{cid}" for lang in langs for cid in clip_ids()}
        for key in [k for k in manifest if k.split("/")[0] in langs and k not in live]:
            del manifest[key]
    rendered, skipped = [], []
    for lang in langs:
        for cid in ids or clip_ids():
            key = f"{lang}/{cid}"
            text = texts[lang][cid]  # KeyError on a missing line, on purpose
            fp = fingerprint(voices, lang, cid, text)
            dest = out_dir / lang / f"{cid}.{FORMAT['ext']}"
            if is_current(manifest, key, fp, dest, force):
                skipped.append(key)
                continue
            scale = voices["slow_length_scale"] if is_slow(cid) else 1.0
            dest.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.TemporaryDirectory() as tmp:
                wav, part = Path(tmp) / "raw.wav", Path(tmp) / f"clip.{FORMAT['ext']}"
                synth(lang, text, scale, wav)
                subprocess.run(
                    ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", POST_FILTER,
                     *FORMAT["ffmpegArgs"], str(part)], check=True)
                if probe_seconds(part) < MIN_CLIP_SECONDS:
                    raise RuntimeError(f"{key}: rendered clip is empty or unreadable (all silence trimmed?)")
                shutil.move(str(part), str(dest.with_suffix(".part")))
            os.replace(dest.with_suffix(".part"), dest)
            manifest[key] = fp
            save_manifest(manifest_path, manifest)
            rendered.append(key)
    save_manifest(manifest_path, manifest)
    return rendered, skipped


def fetch(url, dest, sha256):
    """Download to a temporary file, verify the hash, then move into place."""
    tmp = dest.with_suffix(dest.suffix + ".part")
    try:
        with urllib.request.urlopen(url, timeout=120) as r, open(tmp, "wb") as f:
            shutil.copyfileobj(r, f)
    except OSError as e:
        tmp.unlink(missing_ok=True)
        raise SystemExit(f"download failed: {url}: {e}")
    got = hashlib.sha256(tmp.read_bytes()).hexdigest()
    if got != sha256:
        tmp.unlink()
        raise SystemExit(f"{dest.name}: sha256 {got} does not match voices.json")
    os.replace(tmp, dest)


def sha_of(path):
    return hashlib.sha256(path.read_bytes()).hexdigest() if path.exists() else None


def ensure_model(lang):
    """Fetch the voice and its config from the pinned piper-voices revision, verified by hash."""
    v = VOICES["voices"][lang]
    MODELS.mkdir(exist_ok=True)
    base = (f"https://huggingface.co/{VOICES['repo']}/resolve/{VOICES['revision']}/"
            f"{urllib.parse.quote(v['path'])}/{urllib.parse.quote(v['name'])}")
    onnx, cfg = MODELS / f"{v['name']}.onnx", MODELS / f"{v['name']}.onnx.json"
    if sha_of(onnx) != v["onnx_sha256"]:
        fetch(base + ".onnx", onnx, v["onnx_sha256"])
    if sha_of(cfg) != v["config_sha256"]:
        fetch(base + ".onnx.json", cfg, v["config_sha256"])
    return onnx


def piper_command():
    """The piper executable: $PIPER, the project venv, or one on PATH (e.g. `uv tool install piper-tts`)."""
    if os.environ.get("PIPER"):
        return [os.environ["PIPER"]]
    if VENV_PYTHON.exists():
        return [str(VENV_PYTHON), "-m", "piper"]
    if shutil.which("piper"):
        return ["piper"]
    raise SystemExit("piper not found: `uv tool install piper-tts==1.8.0`, or see tools/audio/README.md for the venv")


def check_engine():
    """The fingerprint names the engine version; refuse to render with a different one."""
    want = VOICES["engine"].split("==")[1]
    cmd = piper_command()
    if len(cmd) == 1:  # a script: its first line names the interpreter that holds piper-tts
        exe = shutil.which(cmd[0]) or cmd[0]
        first = Path(exe).read_text(errors="replace").splitlines()[0]
        cmd = [first[2:].strip().split()[0]] if first.startswith("#!") else [sys.executable]
    got = subprocess.run([cmd[0], "-c", "import importlib.metadata as m; print(m.version('piper-tts'))"],
                         capture_output=True, text=True)
    version = got.stdout.strip() or "unknown"
    if version != want:
        raise SystemExit(f"piper {version} is installed, voices.json pins {VOICES['engine']}")


def piper_synth(lang, text, length_scale, wav_path):
    onnx = ensure_model(lang)
    # Piper reads the text from stdin (it has no positional text argument).
    subprocess.run([*piper_command(), "-m", str(onnx), "-f", str(wav_path),
                    "--length-scale", str(length_scale), *PIPER_ARGS], input=text, text=True, check=True)


def make_synth(voices, client=None):
    """A synth for render_all that sends each language to its engine (voices.json `engine`)."""
    def synth(lang, text, length_scale, wav_path):
        if engine_of(voices, lang) == "elevenlabs":
            client.synth(voices["voices"][lang], text, slow=length_scale != 1.0, dest=wav_path)
        else:
            piper_synth(lang, text, length_scale, wav_path)
    return synth


def pending_elevenlabs_chars(texts, keys, voices):
    """Characters the pending ElevenLabs clips would send (an upper bound: cache hits are free)."""
    return sum(len(texts[k.split("/")[0]][k.split("/")[1]]) for k in keys
               if engine_of(voices, k.split("/")[0]) == "elevenlabs")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--texts")
    ap.add_argument("--lang", choices=LANGS)
    ap.add_argument("--id")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--list", action="store_true", help="only print what would be rendered")
    args = ap.parse_args()
    texts = load_texts(args.texts)
    langs, ids = [args.lang] if args.lang else LANGS, [args.id] if args.id else None
    todo = pending(texts, AUDIO, MANIFEST, langs, ids, args.force)
    chars = pending_elevenlabs_chars(texts, todo, VOICES)
    if args.list:
        print(f"{len(todo)} clips would be rendered ({chars} ElevenLabs characters at most)")
        for k in todo:
            print(" ", k)
        return
    if any(engine_of(VOICES, k.split("/")[0]) == "piper" for k in todo):
        check_engine()
    client = None
    if chars:
        client = elevenlabs.Client(elevenlabs.api_key())
        left = elevenlabs.check_budget(client, chars)
        print(f"ElevenLabs: {chars} characters pending at most, {left} left this period")
    try:
        rendered, skipped = render_all(texts, make_synth(VOICES, client), AUDIO, MANIFEST, langs, ids, args.force)
    finally:
        if client and client.chars_sent:
            total = elevenlabs.log_usage(elevenlabs.USAGE, client.chars_sent, client.requests,
                                         f"gen_tts {' '.join(sys.argv[1:])}".strip())
            print(f"ElevenLabs: sent {client.chars_sent} characters ({total} logged in all)")
    print(f"rendered {len(rendered)}, unchanged {len(skipped)}")


if __name__ == "__main__":
    sys.exit(main())
