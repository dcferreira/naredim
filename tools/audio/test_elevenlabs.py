"""Tests for the ElevenLabs engine in gen_tts (tech lead #97/#99), with a fake HTTP layer: no key,
no network.

    python3 -m unittest discover -s tools/audio -p 'test_*.py' -v
"""
import contextlib
import copy
import io
import json
import subprocess
import tempfile
import unittest
from pathlib import Path

import elevenlabs
import gen_tts
from clips import AUDIO, LANGS, load_texts

SENTINEL = "sk_SENTINEL_never_print_me_0123456789"


def sine_mp3(seconds=0.8):
    with tempfile.TemporaryDirectory() as tmp:
        p = Path(tmp) / "x.mp3"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
                        f"sine=frequency=330:duration={seconds}", "-ar", "44100", str(p)], check=True)
        return p.read_bytes()


class FakeHttp:
    """Records requests; answers TTS with a short mp3 and the subscription with fixed counts."""

    def __init__(self, used=0, limit=30000, fail=False):
        self.requests, self.used, self.limit, self.fail = [], used, limit, fail

    def __call__(self, method, url, headers, body=None):
        self.requests.append((method, url, dict(headers), body))
        if self.fail:
            raise elevenlabs.HttpError(401, '{"detail":"invalid api key"}')
        if url.endswith("/v1/user/subscription"):
            return json.dumps({"character_count": self.used, "character_limit": self.limit}).encode()
        text = json.loads(body)["text"]
        return sine_mp3(0.4 + 0.06 * len(text))


EL_VOICE = {
    "engine": "elevenlabs", "voice_id": "VOICE123", "voice_name": "Test", "model": "eleven_v3",
    "language_code": "sl", "slow": {"method": "speed", "value": 0.75},
    "licence": "ElevenLabs paid plan (Starter), commercial licence",
}


# A Piper voice entry (the en voice before #107), for tests of the Piper path; every shipped
# language is on ElevenLabs now, and Piper stays as the fallback engine.
PIPER_ENTRY = {
    "name": "en_US-kathleen-medium", "path": "en/en_US/kathleen/medium", "licence": "CC0",
    "onnx_sha256": "173115e17ff8efb7aa895a4957fb0bccf7c6d9048d82f8c5821902a68f959cc3",
    "config_sha256": "9cb87b28715abfe6d73a70df52283fe29849950ecce74d2c36556db91d93c124",
}


def voices_with(lang, voice):
    v = copy.deepcopy(gen_tts.VOICES)
    v["voices"][lang] = voice
    return v


class EnvFile(unittest.TestCase):
    def test_reads_key_value_lines_without_a_shell(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "tts.env"
            p.write_text(f"# comment\nexport AZURE_SPEECH_REGION=westeurope\nELEVENLABS_API_KEY=\"{SENTINEL}\"\n\nBAD LINE\n")
            env = elevenlabs.load_env(p)
        self.assertEqual(env["ELEVENLABS_API_KEY"], SENTINEL)
        self.assertEqual(env["AZURE_SPEECH_REGION"], "westeurope")
        self.assertNotIn("BAD LINE", env)

    def test_a_missing_file_names_the_path_only(self):
        with self.assertRaises(SystemExit) as cm:
            elevenlabs.api_key(Path("/nonexistent/tts.env"))
        self.assertIn("/nonexistent/tts.env", str(cm.exception))


class Fingerprints(unittest.TestCase):
    def test_the_shipped_clips_are_current_with_voices_json(self):
        texts = load_texts()
        self.assertEqual(gen_tts.pending(texts, AUDIO, gen_tts.MANIFEST, LANGS), [])

    def test_switching_one_language_to_elevenlabs_rerenders_only_that_language(self):
        texts = load_texts()
        todo = gen_tts.pending(texts, AUDIO, gen_tts.MANIFEST, LANGS, voices=voices_with("sl", EL_VOICE))
        self.assertEqual(len(todo), 45)
        self.assertTrue(all(k.startswith("sl/") for k in todo))

    def test_the_elevenlabs_fingerprint_follows_voice_model_slow_and_text(self):
        base = voices_with("sl", EL_VOICE)
        fp = gen_tts.fingerprint(base, "sl", "o01_slow", "Vzemi jabolko.")
        for field, value in [("voice_id", "OTHER"), ("model", "eleven_multilingual_v2"),
                             ("slow", {"method": "speed", "value": 0.8})]:
            changed = voices_with("sl", {**EL_VOICE, field: value})
            self.assertNotEqual(gen_tts.fingerprint(changed, "sl", "o01_slow", "Vzemi jabolko."), fp, field)
        self.assertNotEqual(gen_tts.fingerprint(base, "sl", "o01_slow", "Vzemi hruško."), fp)
        # The voice's display name and licence note are documentation, not sound.
        renamed = voices_with("sl", {**EL_VOICE, "voice_name": "Renamed", "licence": "x"})
        self.assertEqual(gen_tts.fingerprint(renamed, "sl", "o01_slow", "Vzemi jabolko."), fp)


class Validation(unittest.TestCase):
    def test_atempo_below_0_7_is_refused(self):
        with self.assertRaises(ValueError):
            elevenlabs.check_voice({**EL_VOICE, "slow": {"method": "atempo", "value": 0.65}})
        elevenlabs.check_voice({**EL_VOICE, "slow": {"method": "atempo", "value": 0.7}})

    def test_unknown_slow_method_is_refused(self):
        with self.assertRaises(ValueError):
            elevenlabs.check_voice({**EL_VOICE, "slow": {"method": "stretch", "value": 0.8}})


class Synthesis(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.tmp = Path(self._tmp.name)
        self.http = FakeHttp()
        self.client = elevenlabs.Client(SENTINEL, http=self.http, cache=self.tmp / "cache")

    def tearDown(self):
        self._tmp.cleanup()

    def test_request_shape_speed_and_language_code(self):
        out = self.tmp / "a.mp3"
        self.client.synth(EL_VOICE, "Vzemi jabolko.", slow=True, dest=out)
        method, url, headers, body = self.http.requests[-1]
        self.assertEqual(method, "POST")
        self.assertTrue(url.startswith("https://api.elevenlabs.io/v1/text-to-speech/VOICE123"))
        self.assertEqual(headers["xi-api-key"], SENTINEL)
        sent = json.loads(body)
        self.assertEqual(sent["model_id"], "eleven_v3")
        self.assertEqual(sent["language_code"], "sl")
        self.assertEqual(sent["voice_settings"]["speed"], 0.75)
        self.assertGreater(out.stat().st_size, 1000)

    def test_normal_takes_send_no_speed(self):
        self.client.synth(EL_VOICE, "Vzemi jabolko.", slow=False, dest=self.tmp / "a.mp3")
        self.assertNotIn("speed", json.loads(self.http.requests[-1][3]).get("voice_settings", {}))

    def test_atempo_slow_takes_are_stretched_locally_and_sent_at_normal_speed(self):
        voice = {**EL_VOICE, "slow": {"method": "atempo", "value": 0.75}}
        normal, slow = self.tmp / "n.mp3", self.tmp / "s.mp3"
        self.client.synth(voice, "Vzemi jabolko.", slow=False, dest=normal)
        self.client.synth(voice, "Vzemi jabolko.", slow=True, dest=slow)
        self.assertNotIn("speed", json.loads(self.http.requests[-1][3]).get("voice_settings", {}))
        self.assertGreater(gen_tts.probe_seconds(slow), 1.25 * gen_tts.probe_seconds(normal))

    def test_a_repeat_request_comes_from_the_cache_and_costs_nothing(self):
        self.client.synth(EL_VOICE, "Vzemi jabolko.", slow=False, dest=self.tmp / "a.mp3")
        self.client.synth(EL_VOICE, "Vzemi jabolko.", slow=False, dest=self.tmp / "b.mp3")
        tts = [r for r in self.http.requests if "/text-to-speech/" in r[1]]
        self.assertEqual(len(tts), 1)
        self.assertEqual(self.client.chars_sent, len("Vzemi jabolko."))

    def test_the_key_never_reaches_output_errors_cache_or_usage_log(self):
        client = elevenlabs.Client(SENTINEL, http=FakeHttp(fail=True), cache=self.tmp / "cache")
        buf_out, buf_err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(buf_out), contextlib.redirect_stderr(buf_err):
            with self.assertRaises(RuntimeError) as cm:
                client.synth(EL_VOICE, "Vzemi jabolko.", slow=False, dest=self.tmp / "a.mp3")
            self.client.synth(EL_VOICE, "Odlično!", slow=False, dest=self.tmp / "b.mp3")
            usage = self.tmp / "usage.json"
            elevenlabs.log_usage(usage, self.client.chars_sent, 1, "test run")
        self.assertIn("401", str(cm.exception))
        seen = [str(cm.exception), repr(cm.exception), buf_out.getvalue(), buf_err.getvalue(), usage.read_text()]
        seen += [p.name for p in self.tmp.rglob("*")]
        seen += [p.read_bytes().decode("latin-1") for p in self.tmp.rglob("*") if p.is_file()]
        for s in seen:
            self.assertNotIn(SENTINEL, s)


class Budget(unittest.TestCase):
    def test_refuses_a_run_that_would_eat_into_the_reserve(self):
        client = elevenlabs.Client(SENTINEL, http=FakeHttp(used=27000, limit=30000))
        with self.assertRaises(SystemExit) as cm:
            elevenlabs.check_budget(client, pending_chars=1200, reserve=2000)
        self.assertIn("1200", str(cm.exception))
        elevenlabs.check_budget(client, pending_chars=900, reserve=2000)  # 3000 left - 2000 reserve

    def test_pending_chars_count_only_elevenlabs_clips_not_in_the_cache(self):
        texts = {"sl": {"o01": "Vzemi jabolko.", "o01_slow": "Vzemi jabolko."},
                 "en": {"o01": "Take the apple.", "o01_slow": "Take the apple."}}
        voices = voices_with("sl", EL_VOICE)
        voices["voices"]["en"] = dict(PIPER_ENTRY)
        keys = ["sl/o01", "sl/o01_slow", "en/o01"]
        self.assertEqual(gen_tts.pending_elevenlabs_chars(texts, keys, voices), 2 * len("Vzemi jabolko."))


class RenderWithElevenLabs(unittest.TestCase):
    def test_render_all_with_the_dispatching_synth_writes_clips_through_the_post_filter(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            client = elevenlabs.Client(SENTINEL, http=FakeHttp(), cache=tmp / "cache")
            voices = voices_with("sl", EL_VOICE)
            synth = gen_tts.make_synth(voices, client)
            texts = {"sl": {"o01": "Vzemi jabolko.", "o01_slow": "Vzemi jabolko."}}
            rendered, _ = gen_tts.render_all(texts, synth, tmp / "Audio", tmp / "m.json", ["sl"],
                                             ["o01", "o01_slow"], voices=voices)
            self.assertEqual(rendered, ["sl/o01", "sl/o01_slow"])
            for cid in ("o01", "o01_slow"):
                self.assertGreater(gen_tts.probe_seconds(tmp / "Audio" / "sl" / f"{cid}.mp3"), 0.3)


if __name__ == "__main__":
    unittest.main()
