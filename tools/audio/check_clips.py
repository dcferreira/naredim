"""Check that Assets/Audio holds exactly the clips CLIP_TEXT asks for, and that they are sane.

    python3 tools/audio/check_clips.py [--texts FILE]

Per clip: exists, mp3 codec, 0.3-15 s, not silent (mean > -50 dB). Per pair: the _slow
take is at least 1.2x as long as the normal take. praise_* are at most PRAISE_SECONDS from
Assets/Scripts/core/commands.ts (core starts the next order only PRAISE_SECONDS + PRAISE_GAP
after the praise, and a new clip cuts the speech off; tech lead #105: one source, no second
literal here); recap_intro is at most 2.6 s (3.0 s slot). Files on disk equal CLIP_TEXT's keys
exactly: nothing missing, nothing extra.
The 3 sfx must exist, each no longer than its SFX_SECONDS entry in Assets/Scripts/core/commands.ts
and than 0.5 s (core starts no spoken clip while an sfx sounds, tech lead #96), and no louder
than -18 LUFS. Loudness is measured on the clip looped to 3 s: a hit shorter than ebur128's
400 ms gating block reads -70 LUFS on its own, which would pass any limit.
Exit status 0 only when every check passes; the last line is the summary with counts.
"""
import argparse
import json
import re
import subprocess
import sys

from clips import AUDIO, FORMAT, LANGS, ROOT, clip_ids, clip_path, load_texts
from gen_table import TABLE, table_keys

SFX = ["chime", "step_chime", "pop"]
SFX_MIN_S = 0.05  # UI sfx are short by design
SFX_MAX_S, SFX_MAX_LUFS = 0.5, -18.0


def core_constant(name):
    """A constant exported by core/commands.ts (Node 24 strips the types on import)."""
    url = (ROOT / "Assets" / "Scripts" / "core" / "commands.ts").as_uri()
    out = subprocess.run(
        ["node", "-e", f'import("{url}").then(m => process.stdout.write(JSON.stringify(m.{name})))'],
        capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def sfx_seconds():
    return core_constant("SFX_SECONDS")


def loop_lufs(path):
    """Integrated loudness of the clip looped to 3 s (see the module docstring)."""
    out = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-stream_loop", "40", "-i", str(path), "-t", "3",
         "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    found = re.findall(r"^\s+I:\s+(-?[\d.]+) LUFS", out.stderr, re.M)
    return float(found[-1]) if found else float("inf")
RECAP_MAX_S = 2.6  # core gives recap_intro a fixed 3.0 s before the first recap order
MIN_S, MAX_S, SLOW_RATIO, SILENT_DB = 0.3, 15.0, 1.2, -50.0


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "format=duration:stream=codec_name,sample_rate,channels",
         "-of", "default=nw=1", str(path)], capture_output=True, text=True)
    codec = re.search(r"codec_name=(\S+)", out.stdout)
    dur = re.search(r"duration=([\d.]+)", out.stdout)
    rate = re.search(r"sample_rate=(\d+)", out.stdout)
    chans = re.search(r"channels=(\d+)", out.stdout)
    return (codec.group(1) if codec else None, float(dur.group(1)) if dur else None,
            int(rate.group(1)) if rate else None, int(chans.group(1)) if chans else None)


def mean_db(path):
    out = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True)
    m = re.search(r"mean_volume: (-?[\d.]+|-inf) dB", out.stderr)
    return float(m.group(1)) if m else float("-inf")


def check_file(path, errors, label, durations, min_s=MIN_S):
    codec, dur, rate, chans = probe(path)
    if codec != FORMAT["ext"]:
        errors.append(f"{label}: codec {codec!r}, want {FORMAT['ext']!r}")
        return
    args = FORMAT["ffmpegArgs"]
    want_rate, want_chans = int(args[args.index("-ar") + 1]), int(args[args.index("-ac") + 1])
    if (rate, chans) != (want_rate, want_chans):
        errors.append(f"{label}: {rate} Hz x {chans} ch, format.json says {want_rate} Hz x {want_chans} ch")
    if dur is None or not (min_s <= dur <= MAX_S):
        errors.append(f"{label}: duration {dur} outside {min_s}-{MAX_S} s")
    durations[label] = dur
    if mean_db(path) < SILENT_DB:
        errors.append(f"{label}: silent (mean volume below {SILENT_DB} dB)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--texts")
    args = ap.parse_args()
    texts = load_texts(args.texts)
    want = clip_ids()
    errors, durations, checked = [], {}, 0

    praise_max = float(core_constant("PRAISE_SECONDS"))
    for lang in LANGS:
        keys = set(texts.get(lang, {}))
        if keys != set(want):
            errors.append(f"{lang}: CLIP_TEXT keys differ from the clip list: "
                          f"missing {sorted(set(want) - keys)}, extra {sorted(keys - set(want))}")
        on_disk = {p.stem for p in (AUDIO / lang).glob(f"*.{FORMAT['ext']}")} if (AUDIO / lang).is_dir() else set()
        for cid in sorted(keys - on_disk):
            errors.append(f"{lang}/{cid}: missing file")
        for cid in sorted(on_disk - keys):
            errors.append(f"{lang}/{cid}: extra file, not in CLIP_TEXT")
        for cid in sorted(keys & on_disk):
            label = f"{lang}/{cid}"
            check_file(clip_path(lang, cid), errors, label, durations)
            checked += 1
            if cid == "recap_intro" and durations.get(label, 0) > RECAP_MAX_S:
                errors.append(f"{label}: {durations[label]:.2f} s, recap_intro must be at most {RECAP_MAX_S} s")
            if cid.startswith("praise_") and durations.get(label, 0) > praise_max:
                errors.append(f"{label}: {durations[label]:.2f} s, praise must be at most "
                              f"PRAISE_SECONDS = {praise_max} s (core/commands.ts)")
        for n in range(1, 21):
            a, b = durations.get(f"{lang}/o{n:02d}"), durations.get(f"{lang}/o{n:02d}_slow")
            if a and b and b < SLOW_RATIO * a:
                errors.append(f"{lang}/o{n:02d}_slow: {b:.2f} s is under {SLOW_RATIO}x the normal take ({a:.2f} s)")

    sfx_dir = AUDIO / "sfx"
    on_disk = {p.stem for p in sfx_dir.glob(f"*.{FORMAT['ext']}")} if sfx_dir.is_dir() else set()
    limits = sfx_seconds()
    if set(limits) != set(SFX):
        errors.append(f"SFX_SECONDS keys {sorted(limits)} differ from the sfx list {sorted(SFX)}")
    for name in SFX:
        if name not in on_disk:
            errors.append(f"sfx/{name}: missing file")
        else:
            label, path = f"sfx/{name}", sfx_dir / f"{name}.{FORMAT['ext']}"
            check_file(path, errors, label, durations, SFX_MIN_S)
            checked += 1
            limit = min(SFX_MAX_S, limits.get(name, 0))
            if durations.get(label) is not None and durations[label] > limit:
                errors.append(f"{label}: {durations[label]:.3f} s, must be at most {limit} s "
                              f"(min of {SFX_MAX_S} s and SFX_SECONDS)")
            lufs = loop_lufs(path)
            if lufs > SFX_MAX_LUFS:
                errors.append(f"{label}: {lufs:.1f} LUFS (looped), must be at most {SFX_MAX_LUFS} LUFS")
    for name in sorted(on_disk - set(SFX)):
        errors.append(f"sfx/{name}: extra file")

    # The generated table's keys must equal the clip set, and its paths must point at real files.
    table_text = TABLE.read_text(encoding="utf-8") if TABLE.exists() else ""
    line_re = re.compile(r'^  "([^"]+)": requireAsset\("([^"]+)"\) as AudioTrackAsset,$')
    in_table = []
    for ln in table_text.splitlines():
        if ln.startswith('  "'):
            m = line_re.match(ln)
            if m:
                in_table.append(m.groups())
            else:
                errors.append(f"audioClips.ts: malformed line {ln!r}")
    want_keys = set(table_keys())
    got_keys = [k for k, _ in in_table]
    if not table_text:
        errors.append("audioClips.ts: missing file")
    else:
        if len(got_keys) != len(set(got_keys)):
            errors.append("audioClips.ts: duplicate keys")
        for k in sorted(want_keys - set(got_keys)):
            errors.append(f"audioClips.ts: missing key {k}")
        for k in sorted(set(got_keys) - want_keys):
            errors.append(f"audioClips.ts: extra key {k}")
        for k, rel in in_table:
            if rel != f"../../Audio/{k}.{FORMAT['ext']}":
                errors.append(f"audioClips.ts: {k} points at {rel}")

    for e in errors:
        print("FAIL", e)
    expected = len(want) * len(LANGS) + len(SFX)
    if checked != expected:
        errors.append(f"checked {checked} clips, expected {expected}")
        print("FAIL", errors[-1])
    print(f"{'PASS' if not errors else 'FAIL'}: {checked}/{expected} clips checked, {len(errors)} problems")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
