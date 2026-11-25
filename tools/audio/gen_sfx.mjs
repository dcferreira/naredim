// Three language-free sfx via the ls-clad build-sfx engine (algorithmic synthesis: no samples).
//   node tools/audio/gen_sfx.mjs
// Engine location: $AUDIO_ENGINE or the installed ls-clad plugin. Seeds are fixed, so a re-run is identical.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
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

// The reward timeline is short (design §3), so the long magicChime tail is cut with a fade.
const MAX_SECONDS = { chime: 1.2 };

const out = join(root, "Assets/Audio/sfx");
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "naredim-sfx-"));
for (const [name, make] of Object.entries(SFX)) {
  const buf = make();
  audio.mix_bus.masterChain(buf, { normalize: "peak" });
  const wav = join(tmp, `${name}.wav`);
  audio.WavBuilder.write(buf, wav);
  const max = MAX_SECONDS[name];
  const trim = max ? ["-t", String(max), "-af", `afade=t=out:st=${max - 0.3}:d=0.3`] : [];
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, ...trim, ...FORMAT.ffmpegArgs, join(out, `${name}.${FORMAT.ext}`)]);
  console.log("wrote", `${name}.${FORMAT.ext}`);
}
rmSync(tmp, { recursive: true, force: true });
