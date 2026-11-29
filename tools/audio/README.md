# Naredim audio tools

Everything under `Assets/Audio/` and `Assets/Scripts/lens/audioClips.ts` is generated here.
The text of every spoken line lives in one place: `CLIP_TEXT` in `Assets/Scripts/core/orders.ts`.
Change a line there and run `gen_tts.py`: it renders only the clips whose text changed. (The
placeholder generator renders all 116 clips and refuses to run once the real clips exist.)

| Command | Does |
|---|---|
| `python3 tools/audio/gen_placeholders.py` | 116 placeholder clips with macOS `say` (Samantha, Tina, Joana, Anna; slow takes at `-r 120`) |
| `node tools/audio/gen_sfx.mjs` | `sfx/chime`, `step_chime`, `pop` by algorithmic synthesis (ls-clad build-sfx engine, fixed seeds); chime cut to 0.45 s, each levelled to −20 LUFS measured on a loop |
| `python3 tools/audio/gen_table.py` | `Assets/Scripts/lens/audioClips.ts`, the `"<lang>/<id>"` → `AudioTrackAsset` table |
| `python3 tools/audio/check_clips.py` | the gate: exact clip set, codec, durations, praise ≤ 1.0 s, recap_intro ≤ 2.6 s, slow ≥ 1.2× normal, table keys; each sfx ≤ 0.5 s and ≤ its `SFX_SECONDS` in `core/commands.ts`, ≤ −18 LUFS on a 3 s loop |

Needs `ffmpeg` (`brew install ffmpeg`), Python 3 and Node 24. The output format (mp3, 128 kbit/s,
mono, 22.05 kHz) is set in one file, `format.json`.

`gen_sfx.mjs` finds the synthesis engine in the installed ls-clad plugin; set `AUDIO_ENGINE` to
point at another copy of its `skills/build-sfx/tools` directory.

## Real clips (Piper)

`gen_tts.py` replaces the placeholders with Piper (local neural TTS, CPU) clips. Voices and the pinned
piper-voices revision are in `voices.json`; the models are downloaded into `tools/audio/models/`
(gitignored) and checked against the sha256 recorded there.

```sh
uv tool install piper-tts==1.8.0         # puts `piper` on PATH; the pinned version is checked before rendering
# or, a project venv (used in preference when present):
#   uv venv tools/audio/.venv && uv pip install --python tools/audio/.venv/bin/python -r tools/audio/requirements.txt
python3 tools/audio/gen_tts.py            # renders only the clips whose text/voice/settings changed
python3 tools/audio/gen_tts.py --list     # what would be rendered
python3 tools/audio/gen_tts.py --lang sl --id o03 --force
python3 tools/audio/gen_table.py && python3 tools/audio/check_clips.py
python3 -m unittest discover -s tools/audio -p 'test_*.py'   # manifest logic, fake synthesizer
```

Slow takes are separate syntheses at length scale 1.6 (`slow_length_scale` in `voices.json`), never
time-stretched. Piper stretches the phonemes but not the pauses, so 1.33 (the nominal 0.75x speed)
gave takes only 1.06-1.31x longer than the normal ones; at 1.6 every slow take passes the 1.2x gate.
`tools/audio/.manifest.json` (committed) records each clip's fingerprint (engine version, voice,
model and config hashes, speed, format, filter, text); fix a line in `orders.ts`, rerun, and only that
clip is rendered again. Piper is stochastic, so a re-rendered clip is not byte-identical. Clips are
written to a temporary file, checked and moved into place, and the manifest is saved after each clip.

Known limit: loudness is levelled per clip with a single-pass `loudnorm`, so integrated loudness
varies between roughly -22 and -17 LUFS across the 180 clips (medians about -18.5). A two-pass
`loudnorm` would tighten it.

## Credits

- Slovene voice `sl_SI-artur-medium`: Artur Slovenian TTS studio dataset (ppisljar/artur_studio_tts),
  voice trained by @ppisljar, licensed CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/).
- Portuguese `pt_PT-tugão-medium`, German `de_DE-thorsten-medium` (Thorsten-Voice) and English
  `en_US-kathleen-medium`: CC0.
- Voices are from https://huggingface.co/rhasspy/piper-voices (revision pinned in `voices.json`).

