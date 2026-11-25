# Naredim audio tools

Everything under `Assets/Audio/` and `Assets/Scripts/lens/audioClips.ts` is generated here.
The text of every spoken line lives in one place: `CLIP_TEXT` in `Assets/Scripts/core/orders.ts`.
Change a line there and re-render it with `--lang <l> --id <id>` (the placeholder generator renders
all 116 clips without those flags, and re-rendered mp3s are not guaranteed to be byte-identical).

| Command | Does |
|---|---|
| `python3 tools/audio/gen_placeholders.py` | 116 placeholder clips with macOS `say` (Samantha, Tina, Joana, Anna; slow takes at `-r 120`) |
| `node tools/audio/gen_sfx.mjs` | `sfx/chime`, `step_chime`, `pop` by algorithmic synthesis (ls-clad build-sfx engine, fixed seeds) |
| `python3 tools/audio/gen_table.py` | `Assets/Scripts/lens/audioClips.ts`, the `"<lang>/<id>"` → `AudioTrackAsset` table |
| `python3 tools/audio/check_clips.py` | the gate: exact clip set, codec, durations, praise ≤ 1.8 s, recap_intro ≤ 2.6 s, slow ≥ 1.2× normal, table keys |

Needs `ffmpeg` (`brew install ffmpeg`), Python 3 and Node 24. The output format (mp3, 128 kbit/s,
mono, 22.05 kHz) is set in one file, `format.json`.

`gen_sfx.mjs` finds the synthesis engine in the installed ls-clad plugin; set `AUDIO_ENGINE` to
point at another copy of its `skills/build-sfx/tools` directory.
