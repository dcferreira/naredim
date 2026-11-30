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
| `python3 tools/audio/check_clips.py` | the gate: exact clip set, codec, durations, praise ≤ `PRAISE_SECONDS` in `core/commands.ts`, recap_intro ≤ 2.6 s, slow ≥ 1.2× normal, table keys; each sfx ≤ 0.5 s and ≤ its `SFX_SECONDS` in `core/commands.ts`, ≤ −18 LUFS on a 3 s loop |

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

## ElevenLabs voices (per language)

A language whose `voices.json` entry has `"engine": "elevenlabs"` is rendered through the ElevenLabs
API instead of Piper (`elevenlabs.py`); the rest stay on Piper, and their fingerprints are unchanged.
Such an entry has `voice_id`, `voice_name`, `model` (`eleven_v3` for Slovenian, the only model that
supports it; `eleven_multilingual_v2` for Portuguese, whose Portuguese covers Brazil and Portugal, so
the European accent comes from the voice), an optional `language_code` (ISO 639-1, only where the
model takes it), `slow` (`{"method": "speed", "value": 0.75}` sends `voice_settings.speed`;
`"atempo"` stretches locally with ffmpeg, never below 0.7) and `licence` (plan licence plus the
library voice's own terms). The pick and why are recorded with the entry.

All four languages use `eleven_v4`, with voices picked by Daniel by ear on 30 Nov 2026: en Hope,
sl Blax, pt Joana, de Lea. v4 ignores `voice_settings.speed`, so their slow takes are `atempo` 0.75 (about 1.3x longer). The stretch
reuses the cached normal take, so a slow take costs no characters.

The praise may be longer than 1 s. Core waits `PRAISE_SECONDS` + `PRAISE_GAP` after the praise
before the next order (`core/commands.ts`). check_clips fails any praise longer than
`PRAISE_SECONDS`, so a new voice with a longer praise has to raise that constant, which slows
every order (tech lead #105).

- The key is read from `~/.config/naredim/tts.env` (`ELEVENLABS_API_KEY=...`, chmod 600), never
  from the repo, and is sent only in the `xi-api-key` header.
- `gen_tts.py --list` shows the characters a run would send. A run checks the quota first and refuses
  anything that would leave less than 2,000 characters (kept for corrections).
- Responses are cached in `tools/audio/cache/` (gitignored), so a re-run never pays twice; characters
  sent are appended to `elevenlabs-usage.json` (committed). The mp3s in `Assets/Audio` are the
  deliverable: nothing needs the API at submission time.
- Fix a line in `orders.ts`, then `python3 tools/audio/gen_tts.py`: only the changed clips are sent.
- `python3 tools/audio/ab_samples.py search --language pt --accent portuguese` lists library voices
  (free); `ab_samples.py render` renders `design/audio-ab/candidates.json` for the A/B (gitignored).

## Known limits

- The budget guard counts every pending ElevenLabs clip, even when its response is cached or it is
  an atempo slow take, which reuse the cached normal take and cost nothing. Near the end of the quota
  (fewer than about 3,000 characters left), a forced re-render can be refused although it would be
  free.
- An atempo slow take is a stretch of the cached normal response. If `tools/audio/cache/` is lost
  and a voice's `slow` changes, each slow take fetches its normal line again: that is paid again,
  and the result may be a different performance from the shipped normal take. Keep the cache, or
  re-render normal and slow together (`gen_tts.py --lang <xx> --force`).
- A timeout while a response is being read is not retried and its characters are not counted, so
  `elevenlabs-usage.json` can undercount. The quota shown by the API is the real figure.

## Credits

- English (US) "Hope - Professional, Clear and Natural", Slovene "Blax - Social media",
  Portuguese (European) "Joana - Natural and gentle" and German "Lea - Clear and Feminine":
  ElevenLabs Voice Library voices, rendered with Eleven v4 on the ElevenLabs Starter plan
  (commercial licence; we own the output, ToS 4(c)(ii)).
- Hope (en/american), Joana (pt/european) and Lea (de/standard) are verified by ElevenLabs for
  their language. Blax is described as Slovenian by its owner, not verified for Slovene by
  ElevenLabs, and was checked by ear.
- All four have a 730-day notice period. Under Voice Library Addendum s.4, output generated
  before a voice is removed stays usable. If ElevenLabs removed one, the fallback is a Piper
  re-render. Terms read 30 Nov 2026.
- No shipped clip uses a Piper voice any more, so there is no Piper voice credit. The Piper
  section above stays for the fallback.

