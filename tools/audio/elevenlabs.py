"""ElevenLabs text-to-speech for gen_tts.py and ab_samples.py (tech lead #97/#99).

The API key is read from ~/.config/naredim/tts.env (KEY=VALUE lines, never shell-sourced) and goes
only into the `xi-api-key` request header: it is never printed, logged, cached or written to the
repo, and errors carry only the HTTP status and the response body.

Responses are cached under tools/audio/cache/elevenlabs/ (gitignored), keyed by a hash of the
request (voice, model, settings, text), so re-running a render never pays twice. Characters sent
are counted per run and appended to tools/audio/elevenlabs-usage.json (committed).
Endpoint and fields per https://elevenlabs.io/docs/api-reference/text-to-speech/convert.
"""
import hashlib
import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
ENV_FILE = Path.home() / ".config" / "naredim" / "tts.env"
CACHE = HERE / "cache" / "elevenlabs"
USAGE = HERE / "elevenlabs-usage.json"
API = "https://api.elevenlabs.io"
OUTPUT_FORMAT = "mp3_44100_128"
ATEMPO_MIN = 0.7  # below this the stretch is audible (tech lead #99)
SLOW_METHODS = ("speed", "atempo")
RESERVE = 2000  # characters kept back for corrections after the native-speaker check


class HttpError(Exception):
    def __init__(self, code, body):
        super().__init__(f"HTTP {code}: {body[:300]}")
        self.code, self.body = code, body


def load_env(path):
    env = {}
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[len("export "):].strip()
        name, sep, value = line.partition("=")
        if not sep or not name.isidentifier():
            continue
        env[name] = value.strip().strip("'\"")
    return env


def api_key(path=ENV_FILE):
    path = Path(path)
    if not path.is_file():
        raise SystemExit(f"no TTS key file at {path} (Daniel puts ELEVENLABS_API_KEY= there, chmod 600)")
    key = load_env(path).get("ELEVENLABS_API_KEY", "")
    if not key:
        raise SystemExit(f"{path} has no ELEVENLABS_API_KEY line")
    return key


def check_voice(voice):
    for field in ("voice_id", "model", "slow"):
        if field not in voice:
            raise ValueError(f"ElevenLabs voice needs {field!r}")
    slow = voice["slow"]
    if slow.get("method") not in SLOW_METHODS:
        raise ValueError(f"slow.method must be one of {SLOW_METHODS}, got {slow.get('method')!r}")
    value = float(slow["value"])
    if slow["method"] == "atempo" and value < ATEMPO_MIN:
        raise ValueError(f"atempo {value} is below {ATEMPO_MIN}")
    if not 0.5 <= value < 1.0:
        raise ValueError(f"slow value {value} must be in [0.5, 1.0)")


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """urllib keeps custom headers on a redirect; refuse redirects so the key goes only to API."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, f"refused redirect to {urllib.parse.urlsplit(newurl).netloc}",
                                     headers, fp)


_OPENER = urllib.request.build_opener(_NoRedirect)


def urllib_http(method, url, headers, body=None):
    req = urllib.request.Request(url, data=body.encode() if isinstance(body, str) else body,
                                 headers=headers, method=method)
    for attempt in range(3):
        try:
            with _OPENER.open(req, timeout=60) as resp:
                return resp.read()
        except urllib.error.HTTPError as e:
            text = e.read().decode("utf-8", "replace")
            if e.code in (429, 500, 502, 503) and attempt < 2:
                time.sleep(2 * (attempt + 1))
                continue
            raise HttpError(e.code, text) from None
        except urllib.error.URLError as e:
            raise HttpError("network", str(e.reason)) from None
    raise HttpError("retries", "gave up after 3 attempts")


class Client:
    def __init__(self, key, http=None, cache=CACHE):
        self._key = key
        self._http = http or urllib_http
        self.cache = Path(cache) if cache else None
        self.chars_sent = 0
        self.requests = 0

    def __repr__(self):  # never show the key
        return f"<elevenlabs.Client chars_sent={self.chars_sent}>"

    def _headers(self, json_body=True):
        h = {"xi-api-key": self._key, "Accept": "audio/mpeg" if json_body else "application/json"}
        if json_body:
            h["Content-Type"] = "application/json"
        return h

    def _call(self, method, path, body=None, json_body=True):
        try:
            return self._http(method, API + path, self._headers(json_body), body)
        except HttpError as e:
            raise RuntimeError(f"ElevenLabs {path.split('?')[0]}: {e}") from None

    def subscription(self):
        """(characters used, character limit) this billing period."""
        data = json.loads(self._call("GET", "/v1/user/subscription", json_body=False))
        return int(data["character_count"]), int(data["character_limit"])

    def shared_voices(self, **params):
        """The public voice library (GET /v1/shared-voices); costs no characters."""
        query = urllib.parse.urlencode({k: v for k, v in params.items() if v is not None})
        return json.loads(self._call("GET", f"/v1/shared-voices?{query}", json_body=False))["voices"]

    def request_body(self, voice, text, slow):
        body = {"text": text, "model_id": voice["model"]}
        if voice.get("language_code"):
            body["language_code"] = voice["language_code"]
        settings = dict(voice.get("voice_settings", {}))
        if slow and voice["slow"]["method"] == "speed":
            settings["speed"] = float(voice["slow"]["value"])
        if settings:
            body["voice_settings"] = settings
        return body

    def fetch(self, voice, text, slow):
        """The API's mp3 for this line, from the cache when this exact request was made before."""
        check_voice(voice)
        body = json.dumps(self.request_body(voice, text, slow), ensure_ascii=False, sort_keys=True)
        path = f"/v1/text-to-speech/{voice['voice_id']}?output_format={OUTPUT_FORMAT}"
        digest = hashlib.sha256((path + "\n" + body).encode()).hexdigest()
        cached = self.cache / f"{digest}.mp3" if self.cache else None
        if cached and cached.is_file():
            return cached.read_bytes()
        audio = self._call("POST", path, body)
        self.chars_sent += len(text)
        self.requests += 1
        if len(audio) < 500:
            raise RuntimeError(f"ElevenLabs returned {len(audio)} bytes for {text!r}")
        if cached:
            cached.parent.mkdir(parents=True, exist_ok=True)
            tmp = cached.with_suffix(".part")
            tmp.write_bytes(audio)
            os.replace(tmp, cached)
        return audio

    def synth(self, voice, text, slow, dest):
        """Write this line's audio to dest; an atempo slow take is stretched here, locally."""
        audio = self.fetch(voice, text, slow)
        dest = Path(dest)
        if slow and voice["slow"]["method"] == "atempo":
            with tempfile.TemporaryDirectory() as tmp:
                src = Path(tmp) / "in.mp3"
                src.write_bytes(audio)
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af",
                                f"atempo={float(voice['slow']['value'])}", "-f", "wav", str(dest)], check=True)
        else:
            dest.write_bytes(audio)


def check_budget(client, pending_chars, reserve=RESERVE):
    used, limit = client.subscription()
    left = limit - used
    if pending_chars > left - reserve:
        raise SystemExit(f"refusing: {pending_chars} characters pending, {left} left this period "
                         f"and {reserve} kept in reserve")
    return left


def log_usage(path, chars, clips, note):
    path = Path(path)
    log = json.loads(path.read_text()) if path.exists() else []
    log.append({"date": time.strftime("%Y-%m-%d %H:%M"), "chars": chars, "requests": clips, "note": note})
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(log, indent=1, ensure_ascii=False) + "\n")
    os.replace(tmp, path)
    return sum(e["chars"] for e in log)
