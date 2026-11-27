// Static check of the LEAF scenarios (Assets/Scripts/leaf/). LEAF scenarios only run inside
// Lens Studio, so this is what catches a wrong scene-object name or an unregistered scenario
// before anyone opens the preview.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..", "..");
const LEAF_DIR = join(ROOT, "Assets", "Scripts", "leaf");
const SCENE = readFileSync(join(ROOT, "Assets", "Scene.scene"), "utf8");

// Every scene object a scenario may look up by name. Each must exist in Scene.scene.
const NAMES = ["Naredim", "Bean", "apple", "cup", "spoon", "plate", "bowl", "Repeat", "Slower", "Restart"];

// A SceneObject entry (not a component entry, which also has a "Name:" line).
const isSceneObject = (n: string) =>
  new RegExp(`^- !<SceneObject/[^>]+>\\s+PrefabRemaps:\\s+\\[\\]\\s+Name: ${n}$`, "m").test(SCENE);

// Names from the scene (language panel, hints), used by c5 only. The panel is the marker:
// once "PanelSurface" is in Scene.scene, ALL of them must be. Until then the check is
// reported as todo, never as passed.
const M2_NAMES = ["Gear", "PanelSurface", "Lang_sl"];
// Level 2 names (naredim-scene, 25 Nov): the level buttons are in Scene.scene once its package
// lands; the rings are made at run time by Hints.ts.
const L2_BUTTONS = ["Level_1", "Level_2"];
const L2_RUNTIME = ["Ring_zone", "Ring_bean"];
const M2_LANDED = isSceneObject("PanelSurface");

const REQUIRED = [
  { file: "Criterion5Scenario.ts", cls: "Criterion5Scenario" },
  { file: "Criterion2bScenario.ts", cls: "Criterion2bScenario" },
  { file: "Criterion1Scenario.ts", cls: "Criterion1Scenario" },
  { file: "Criterion2Scenario.ts", cls: "Criterion2Scenario" },
  { file: "Criterion3Scenario.ts", cls: "Criterion3Scenario" },
  { file: "Criterion4Scenario.ts", cls: "Criterion4Scenario" },
  { file: "Criterion6Scenario.ts", cls: "Criterion6Scenario" },
  { file: "Criterion7Scenario.ts", cls: "Criterion7Scenario" },
  { file: "Criterion8Scenario.ts", cls: "Criterion8Scenario" },
];

function leafFiles(): string[] {
  try {
    return readdirSync(LEAF_DIR).filter((f) => f.endsWith(".ts"));
  } catch {
    return [];
  }
}
const read = (f: string) => readFileSync(join(LEAF_DIR, f), "utf8");

describe("scene object names the scenarios use", () => {
  it("every name in NAMES is a SceneObject in Scene.scene", () => {
    for (const n of NAMES) expect(isSceneObject(n), `no SceneObject "${n}" in Scene.scene`).toBe(true);
  });

  (M2_LANDED ? it : it.todo)("every M2 name is a SceneObject in Scene.scene", () => {
    for (const n of M2_NAMES) expect(isSceneObject(n), `no SceneObject "${n}" in Scene.scene`).toBe(true);
  });

  it("every literal passed to a scene lookup is in NAMES", () => {
    const files = leafFiles();
    expect(files.length, "no scenario files under Assets/Scripts/leaf/").toBeGreaterThan(0);
    const lookup = /(?:findSceneObjectByName|findSceneObjectsByName|findInteractableByName|findInteractablesByName|\.dropAt|\.press|\.pinch|untilSceneAt|sceneTablePos|untilShown|untilGone|untilHidden|optionalObject|tagWord)\(\s*["']([^"']+)["']/g;
    // Created while the lens runs (Hints.ts, Wordmark.ts), so they are not in Scene.scene.
    const runtime = /^(?:(?:Tag|Glow|Ring)_(?:apple|cup|spoon|plate|bowl)|Wordmark)$/;
    let seen = 0;
    for (const f of files) {
      for (const m of read(f).matchAll(lookup)) {
        seen++;
        const ok = [...NAMES, ...M2_NAMES, ...L2_BUTTONS].includes(m[1]) || runtime.test(m[1]);
        expect(ok, `${f}: unknown scene object "${m[1]}"`).toBe(true);
      }
    }
    expect(seen, "no scene lookups found: the check would pass vacuously").toBeGreaterThan(0);
  });

  it("the names in the L2_NAMES block of NaredimLeafSupport.ts are known Level 2 names", () => {
    const block = read("NaredimLeafSupport.ts").match(/export const L2_NAMES = \{([\s\S]*?)\n\}/);
    expect(block, "no L2_NAMES block").not.toBeNull();
    const names = [...(block as RegExpMatchArray)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect(names.length, "the L2_NAMES block holds no names").toBeGreaterThan(5);
    const known = [...NAMES, ...M2_NAMES, ...L2_BUTTONS, ...L2_RUNTIME];
    for (const n of names) expect(known, `L2_NAMES has an unknown name "${n}"`).toContain(n);
  });

  it("the level buttons are SceneObjects in Scene.scene", () => {
    for (const n of L2_BUTTONS) expect(isSceneObject(n), `no SceneObject "${n}" in Scene.scene`).toBe(true);
  });

  it("the runtime names are the ones Hints.ts and Wordmark.ts create", () => {
    const hints = readFileSync(join(ROOT, "Assets", "Scripts", "lens", "Hints.ts"), "utf8");
    for (const t of ["`Tag_${", "`Glow_${", "`Ring_${", '"TagText"']) expect(hints, `Hints.ts no longer makes ${t}`).toContain(t);
    const wordmark = readFileSync(join(ROOT, "Assets", "Scripts", "lens", "art", "Wordmark.ts"), "utf8");
    expect(wordmark, "Wordmark.ts no longer makes \"Wordmark\"").toContain('createSceneObject("Wordmark")');
  });
});

// Done criteria are what the user sees and hears: every scenario must also check
// the scene effect its criterion is about, from SceneObject transforms, visibility or audio,
// never only from the probe (which is core-side data and cannot see a command that is
// logged but not carried out).
describe("scenarios assert the scene, not only the probe", () => {
  const SCENE_EFFECT: Record<string, string[]> = {
    "Criterion1Scenario.ts": ["untilSceneAt(", "untilBeanPulses("],
    "Criterion2Scenario.ts": ["untilSceneAt(", "expectSceneAt("], // stays where dropped, still there later
    "Criterion2bScenario.ts": ["untilSceneAt(", "sceneHeight("], // the placement was carried out (lift)
    "Criterion3Scenario.ts": ["untilShown(", "tagWord(", "untilGone(", "sceneHeight(", "untilSpeech(true"],
    "Criterion4Scenario.ts": ["untilSpeech(false", "untilSpeech(true"],
    "Criterion5Scenario.ts": ["PanelSurface", "tagWord(", "untilShown(", "untilGone(", "untilSpeech(true"],
    "Criterion6Scenario.ts": ["untilSceneAt(", "expectSceneAt(", "untilAllHome(", "untilShown(", "untilGone(", "untilSpeech(true"],
    "Criterion7Scenario.ts": ["untilSceneAt(", "expectSceneAt(", "untilSpeech(true"],
    "Criterion8Scenario.ts": ["untilAllHome(", "PanelSurface", "untilHidden(", "untilHeld("],
  };
  for (const [file, needles] of Object.entries(SCENE_EFFECT)) {
    it(`${file} checks the scene (${needles.join(", ")})`, () => {
      const src = leafFiles().includes(file) ? read(file) : "";
      for (const n of needles) expect(src, `${file} never calls ${n}`).toContain(n);
    });
  }
});

describe("scenario registration", () => {
  it("each required scenario file exists and extends Scenario", () => {
    for (const r of REQUIRED) {
      expect(leafFiles(), `missing ${r.file}`).toContain(r.file);
      expect(read(r.file)).toMatch(new RegExp(`export class ${r.cls} extends Scenario`));
    }
  });

  it("LeafIndex registers every Scenario subclass, once", () => {
    expect(leafFiles(), "missing LeafIndex.ts").toContain("LeafIndex.ts");
    const index = read("LeafIndex.ts");
    const classes = leafFiles().flatMap((f) => [...read(f).matchAll(/export class (\w+) extends Scenario/g)].map((m) => m[1]));
    expect(classes.length).toBeGreaterThanOrEqual(REQUIRED.length);
    for (const c of classes) {
      const hits = index.match(new RegExp(`typename:\\s*${c}\\.getTypeName\\(\\)`, "g")) ?? [];
      expect(hits, `${c} must be registered exactly once in LeafIndex`).toHaveLength(1);
    }
  });

  it("scenario ids are unique", () => {
    const ids = [...read("LeafIndex.ts").matchAll(/id:\s*"([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("does not require the InternetModule (the lens runs offline)", () => {
    for (const f of leafFiles()) expect(read(f)).not.toContain("InternetModule");
  });
});
