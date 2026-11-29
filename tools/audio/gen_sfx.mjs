// Three language-free sfx via the ls-clad build-sfx engine (algorithmic synthesis: no samples).
//   node tools/audio/gen_sfx.mjs
// Engine location: $AUDIO_ENGINE or the installed ls-clad plugin. Seeds are fixed, so a re-run is identical.
import { createRequire } from "node:module";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FORMAT } from "./format.mjs";

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function findEngine() {
  if (process.env.AUDIO_ENGINE) return process.env.AUDIO_ENGINE;
  const base = join(homedir(), ".claude/plugins/cache/ls-extensions/ls-clad");
  let versions = [];
  try { versions = readdirSync(base); } catch { /* reported below */ }
  if (!versions.length) throw new Error(`build-sfx engine not found under ${base}; set AUDIO_ENGINE to its skills/build-sfx/tools directory`);
  versions.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return join(base, versions[versions.length - 1], "skills/build-sfx/tools");
}

const audio = require(findEngine());
const p = audio.sfx_presets;

// name -> [buffer, master chain]
const SFX = {
  chime: () => p.magicChime({ seed: 11 }),
  step_chime: () => p.uiBlip({ seed: 23, pitch: 4 }),
  pop: () => p.uiPop({ seed: 37 }),
};

// Tech lead #96: the praise waits for the chime (core CHIME_SECONDS = 0.5), so the chime keeps
// its rising glissando (~0.36 s) and is cut at 0.45 s with a fast fade; mp3 framing adds a
// few ms, and check_clips holds every file to <= SFX_SECONDS and <= 0.5 s.
const MAX_SECONDS = { chime: 0.45 };
const FADE_SECONDS = 0.15;
// Every sfx is levelled to this loudness, no louder than the speech (about -19 LUFS).
const TARGET_LUFS = -20;

// Integrated loudness of a clip looped to 3 s: a hit shorter than ebur128's 400 ms gating
// block reads -70 LUFS on its own, so the loop measures the sound while it plays.
function loopLufs(file) {
  const res = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-stream_loop", "40", "-i", file, "-t", "3", "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" });
  const all = [...res.stderr.matchAll(/^\s+I:\s+(-?[\d.]+) LUFS/gm)];
  if (!all.length) throw new Error(`no loudness reading for ${file}`);
  return Number(all[all.length - 1][1]);
}

const out = join(root, "Assets/Audio/sfx");
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "naredim-sfx-"));
const ff = (args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);
for (const [name, make] of Object.entries(SFX)) {
  const buf = make();
  audio.mix_bus.masterChain(buf, { normalize: "peak" });
  const wav = join(tmp, `${name}.wav`);
  audio.WavBuilder.write(buf, wav);
  const max = MAX_SECONDS[name];
  const trim = max ? ["-t", String(max), "-af", `afade=t=out:st=${max - FADE_SECONDS}:d=${FADE_SECONDS}`] : [];
  // Trim at the final rate and channel count, measure, then encode with the gain that lands it on target.
  const cut = join(tmp, `${name}.cut.wav`);
  ff(["-i", wav, ...trim, "-ac", "1", "-ar", "22050", cut]);
  const gain = TARGET_LUFS - loopLufs(cut);
  const dest = join(out, `${name}.${FORMAT.ext}`);
  ff(["-i", cut, "-af", `volume=${gain.toFixed(2)}dB`, ...FORMAT.ffmpegArgs, dest]);
  console.log("wrote", `${name}.${FORMAT.ext}`, `gain ${gain.toFixed(1)} dB ->`, `${loopLufs(dest).toFixed(1)} LUFS (looped)`);
}
rmSync(tmp, { recursive: true, force: true });
