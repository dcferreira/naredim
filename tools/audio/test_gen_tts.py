"""Tests for gen_tts.render_all against a fake synthesizer (no Piper needed).

    python3 -m unittest discover -s tools/audio -p 'test_*.py' -v
"""
import copy
import json
import subprocess
import tempfile
import unittest
from pathlib import Path

import gen_tts
from clips import FORMAT


class FakeSynth:
    """Writes a sine wave whose length follows the text length and the length scale."""

    def __init__(self):
        self.calls = []

    def __call__(self, lang, text, length_scale, wav_path):
        self.calls.append((lang, text, length_scale))
        seconds = 0.05 * len(text) * length_scale + 0.4
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
             f"sine=frequency=330:duration={seconds:.3f}", str(wav_path)], check=True)


TEXTS = {
    "en": {"o01": "Take the apple.", "o01_slow": "Take the apple.", "praise_1": "Well done!"},
    "sl": {"o01": "Vzemi jabolko.", "o01_slow": "Vzemi jabolko.", "praise_1": "Bravo!"},
}
IDS = ["o01", "o01_slow", "praise_1"]

# A Piper voice entry (the en voice before #107), for tests of the Piper path; every shipped
# language is on ElevenLabs now, and Piper stays as the fallback engine.
PIPER_ENTRY = {
    "name": "en_US-kathleen-medium", "path": "en/en_US/kathleen/medium", "licence": "CC0",
    "onnx_sha256": "173115e17ff8efb7aa895a4957fb0bccf7c6d9048d82f8c5821902a68f959cc3",
    "config_sha256": "9cb87b28715abfe6d73a70df52283fe29849950ecce74d2c36556db91d93c124",
}

# These tests cover the Piper path, so both test languages are Piper voices here, whatever the
# real voices.json says (test_elevenlabs covers the ElevenLabs path).
PIPER_VOICES = copy.deepcopy(gen_tts.VOICES)
PIPER_VOICES["voices"]["en"] = dict(PIPER_ENTRY)
PIPER_VOICES["voices"]["sl"] = dict(PIPER_ENTRY, name="sl_test-piper", onnx_sha256="1" * 64, config_sha256="2" * 64)


class RenderAll(unittest.TestCase):
    def setUp(self):
        self._real_voices = gen_tts.VOICES
        gen_tts.VOICES = copy.deepcopy(PIPER_VOICES)
        self.addCleanup(setattr, gen_tts, "VOICES", self._real_voices)
        self._tmp = tempfile.TemporaryDirectory()
        self.out = Path(self._tmp.name) / "Audio"
        self.manifest = Path(self._tmp.name) / "manifest.json"
        self.synth = FakeSynth()

    def tearDown(self):
        self._tmp.cleanup()

    def run_all(self, texts=TEXTS, **kw):
        kw.setdefault("langs", ["en", "sl"])
        kw.setdefault("ids", IDS)
        return gen_tts.render_all(texts, self.synth, self.out, self.manifest, **kw)

    def test_renders_every_clip_and_records_the_manifest(self):
        rendered, skipped = self.run_all()
        self.assertEqual((len(rendered), len(skipped)), (6, 0))
        for lang in ("en", "sl"):
            for cid in IDS:
                self.assertTrue((self.out / lang / f"{cid}.{FORMAT['ext']}").is_file(), f"{lang}/{cid}")
        self.assertEqual(sorted(json.loads(self.manifest.read_text())),
                         sorted(f"{l}/{c}" for l in ("en", "sl") for c in IDS))

    def test_unusable_output_is_rejected_and_leaves_no_file_or_manifest_entry(self):
        def silent(lang, text, scale, wav):
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
                            "anullsrc=r=22050:cl=mono", "-t", "0.5", str(wav)], check=True)
        with self.assertRaises(RuntimeError):
            gen_tts.render_all(TEXTS, silent, self.out, self.manifest, ["en"], ["o01"])
        self.assertFalse((self.out / "en" / f"o01.{FORMAT['ext']}").exists())
        self.assertEqual(list((self.out / "en").glob("*")), [])
        self.assertNotIn("en/o01", json.loads(self.manifest.read_text()) if self.manifest.exists() else {})

    def test_manifest_is_saved_after_every_clip_so_a_crash_keeps_earlier_work(self):
        ok = self.synth

        class Boom(Exception):
            pass

        def flaky(lang, text, scale, wav):
            if lang == "sl":
                raise Boom()
            ok(lang, text, scale, wav)
        with self.assertRaises(Boom):
            gen_tts.render_all(TEXTS, flaky, self.out, self.manifest, ["en", "sl"], IDS)
        self.assertEqual(sorted(json.loads(self.manifest.read_text())), sorted(f"en/{c}" for c in IDS))

    def test_a_failed_render_leaves_the_previous_clip_untouched(self):
        self.run_all()
        dest = self.out / "en" / f"o01.{FORMAT['ext']}"
        before = dest.read_bytes()

        def boom(lang, text, scale, wav):
            wav.write_bytes(b"RIFF not really a wav")  # ffmpeg will fail on this
        edited = copy.deepcopy(TEXTS)
        edited["en"]["o01"] = "Pick up the apple."
        with self.assertRaises(subprocess.CalledProcessError):
            gen_tts.render_all(edited, boom, self.out, self.manifest, ["en"], ["o01"])
        self.assertEqual(dest.read_bytes(), before)

    def test_stale_manifest_entries_are_dropped_on_a_full_run(self):
        ids = gen_tts.clip_ids()
        full = {"en": {cid: f"Line {cid}." for cid in ids}}
        self.manifest.write_text(json.dumps({"en/o99": "old", "sl/o01": "other language, kept"}))
        gen_tts.render_all(full, self.synth, self.out, self.manifest, ["en"])
        m = json.loads(self.manifest.read_text())
        self.assertNotIn("en/o99", m)
        self.assertIn("sl/o01", m)
        self.assertEqual(len([k for k in m if k.startswith("en/")]), len(ids))

    def test_engine_and_model_config_are_part_of_the_fingerprint(self):
        self.run_all()
        v = copy.deepcopy(gen_tts.VOICES)
        v["engine"] = "piper-tts==9.9.9"
        self.assertEqual(len(self.run_all(voices=v)[0]), 6)
        self.assertEqual(len(self.run_all()[0]), 6)  # back on the pinned engine: all stale again
        self.assertEqual(self.run_all()[0], [])
        v2 = copy.deepcopy(gen_tts.VOICES)
        v2["voices"]["sl"]["config_sha256"] = "0" * 64
        self.assertEqual(sorted(self.run_all(voices=v2)[0]), sorted(f"sl/{c}" for c in IDS))

    def test_leading_and_trailing_silence_is_trimmed(self):
        def padded(lang, text, scale, wav):
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
                            "sine=frequency=330:duration=1", "-af", "adelay=800|800,apad=pad_dur=0.8",
                            str(wav)], check=True)
        gen_tts.render_all(TEXTS, padded, self.out, self.manifest, ["en"], ["o01"])
        dur = float(subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
             str(self.out / "en" / f"o01.{FORMAT['ext']}")], capture_output=True, text=True).stdout)
        self.assertLess(dur, 1.6)  # raw was 2.6 s

    def test_second_run_renders_nothing(self):
        self.run_all()
        n = len(self.synth.calls)
        rendered, skipped = self.run_all()
        self.assertEqual((len(rendered), len(skipped)), (0, 6))
        self.assertEqual(len(self.synth.calls), n)

    def test_changing_one_text_rerenders_only_that_clip(self):
        self.run_all()
        edited = copy.deepcopy(TEXTS)
        edited["sl"]["praise_1"] = "Odlično!"
        rendered, skipped = self.run_all(edited)
        self.assertEqual(rendered, ["sl/praise_1"])
        self.assertEqual(len(skipped), 5)

    def test_slow_takes_use_the_slow_length_scale(self):
        self.run_all()
        scales = {(lang, text, ls) for lang, text, ls in self.synth.calls}
        self.assertIn(("en", "Take the apple.", 1.0), scales)
        self.assertIn(("en", "Take the apple.", gen_tts.VOICES["slow_length_scale"]), scales)
        self.assertEqual([ls for _, t, ls in self.synth.calls if t == "Well done!"], [1.0])

    def test_changing_the_slow_scale_rerenders_only_slow_takes(self):
        self.run_all()
        voices = copy.deepcopy(gen_tts.VOICES)
        voices["slow_length_scale"] = 1.5
        rendered, _ = self.run_all(voices=voices)
        self.assertEqual(sorted(rendered), ["en/o01_slow", "sl/o01_slow"])

    def test_changing_a_voice_rerenders_that_language_only(self):
        self.run_all()
        voices = copy.deepcopy(gen_tts.VOICES)
        voices["voices"]["sl"]["onnx_sha256"] = "0" * 64
        rendered, _ = self.run_all(voices=voices)
        self.assertEqual(sorted(rendered), sorted(f"sl/{c}" for c in IDS))

    def test_a_deleted_file_is_rendered_again(self):
        self.run_all()
        (self.out / "en" / f"o01.{FORMAT['ext']}").unlink()
        rendered, _ = self.run_all()
        self.assertEqual(rendered, ["en/o01"])

    def test_pending_matches_what_a_run_would_render_and_renders_nothing(self):
        self.assertEqual(len(gen_tts.pending(TEXTS, self.out, self.manifest, ["en", "sl"], IDS)), 6)
        self.assertEqual(self.synth.calls, [])
        self.assertFalse(self.out.exists())
        self.run_all()
        edited = copy.deepcopy(TEXTS)
        edited["en"]["o01"] = "Pick up the apple."
        self.assertEqual(gen_tts.pending(edited, self.out, self.manifest, ["en", "sl"], IDS), ["en/o01"])

    def test_force_rerenders_everything(self):
        self.run_all()
        rendered, _ = self.run_all(force=True)
        self.assertEqual(len(rendered), 6)

    def test_lang_and_id_filters(self):
        rendered, _ = self.run_all(langs=["sl"], ids=["praise_1"])
        self.assertEqual(rendered, ["sl/praise_1"])

    def test_a_clip_with_no_text_is_an_error(self):
        broken = copy.deepcopy(TEXTS)
        del broken["en"]["praise_1"]
        with self.assertRaises(KeyError):
            self.run_all(broken)

    def test_output_is_in_the_configured_format_and_trimmed(self):
        self.run_all()
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "stream=codec_name,sample_rate,channels",
             "-of", "default=nw=1", str(self.out / "en" / f"o01.{FORMAT['ext']}")],
            capture_output=True, text=True).stdout
        self.assertIn("codec_name=mp3", out)
        self.assertIn("sample_rate=22050", out)
        self.assertIn("channels=1", out)


if __name__ == "__main__":
    unittest.main()
