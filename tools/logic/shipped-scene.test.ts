// The shipped scene carries no dev-only scripts. Scripts under an Assets/Scripts/**/dev/
// folder (layout measuring and the like) are tools for building the lens; they may stay in
// the project, but nothing in Assets/Scene.scene may attach them.

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FLAGS } from "../../Assets/Scripts/core/panelIcons";

const ROOT = join(__dirname, "..", "..");
const SCRIPTS = join(ROOT, "Assets", "Scripts");
const SCENE = readFileSync(join(ROOT, "Assets", "Scene.scene"), "utf8");

// Every .ts under a dev/ folder, with the asset id a ScriptComponent references it by.
function devScripts(dir: string, inDev = false): { file: string; id: string }[] {
  const out: { file: string; id: string }[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...devScripts(p, inDev || name === "dev"));
    else if (inDev && name.endsWith(".ts")) {
      const meta = readFileSync(`${p}.meta`, "utf8");
      const m = meta.match(/PrimaryAsset: !<reference> ([0-9a-f-]{36})/);
      expect(m, `${p}.meta has no PrimaryAsset id`).not.toBeNull();
      out.push({ file: p.slice(ROOT.length + 1), id: (m as RegExpMatchArray)[1] });
    }
  }
  return out;
}

describe("the shipped scene", () => {
  const dev = devScripts(SCRIPTS);

  it("finds the dev scripts (the check would pass vacuously otherwise)", () => {
    expect(dev.length).toBeGreaterThan(0);
  });

  it("attaches no dev-only script", () => {
    for (const s of dev) {
      const attached = SCENE.includes(`ScriptAsset: !<reference> ${s.id}`);
      expect(attached, `${s.file} is attached in Scene.scene`).toBe(false);
    }
  });
});

// The shipped lens shuffles the orders within each tier: the director hands the session a
// random source. Without one the session silently falls back to the fixed order.
describe("the shipped lens", () => {
  const director = readFileSync(join(SCRIPTS, "lens", "NaredimDirector.ts"), "utf8");
  const calls = [...director.matchAll(/createSession\(([^)]*)\)/g)].map((m) => m[1].trim());

  it("creates its session in one place", () => {
    expect(calls.length).toBe(1);
  });

  it("gives the session a random source, so the orders are shuffled within their tiers", () => {
    expect(calls[0]).toMatch(/^\{\s*random:\s*Math\.random\s*\}$/);
  });
});

// The language panel is text-free: a flag on each language button, a bar icon on each level
// button, both built by the panel script on the authored button hosts.
describe("the language panel", () => {
  const blocks = SCENE.split(/\n(?=- !<)/);
  const byId = (id: string) => blocks.find((b) => b.startsWith(`- !<`) && b.includes(`/${id}>`)) ?? "";
  const named = (name: string) => blocks.filter((b) => b.startsWith("- !<SceneObject/") && new RegExp(`\\n  Name: ${name}\\n`).test(b));
  const idOf = (b: string) => (b.match(/^- !<SceneObject\/([0-9a-f-]{36})>/) as RegExpMatchArray)[1];
  const childIds = (b: string) => {
    const m = b.match(/\n  Children:\n((?:    - !<own> [0-9a-f-]{36}\n)*)/);
    return m ? [...m[1].matchAll(/([0-9a-f-]{36})/g)].map((x) => x[1]) : [];
  };
  const ownIds = (b: string) => [...b.matchAll(/!<own> ([0-9a-f-]{36})/g)].map((m) => m[1]);
  const subtree = (b: string): string[] => [b, ...childIds(b).flatMap((id) => subtree(byId(id)))];
  const src = readFileSync(join(SCRIPTS, "lens", "LanguagePanel.ts"), "utf8");

  it("keeps the six button hosts under Grid, so every pinch by name still lands", () => {
    const grid = named("Grid");
    expect(grid).toHaveLength(1);
    const kids = childIds(grid[0]);
    for (const n of ["Lang_en", "Lang_sl", "Lang_pt", "Lang_de", "Level_1", "Level_2"]) {
      const host = named(n);
      expect(host, n).toHaveLength(1);
      expect(kids, n).toContain(idOf(host[0]));
    }
  });

  it("has no text in the authored panel", () => {
    const panel = named("PanelSurface");
    expect(panel).toHaveLength(1);
    const comps = subtree(panel[0]).flatMap(ownIds).map(byId);
    expect(comps.filter((b) => /^- !<Text\//.test(b))).toHaveLength(0);
  });

  it("builds no label: the script gives each language its flag and each level its bars", () => {
    expect(src).not.toMatch(/addContentToElement|ElementContent|Component\.Text/);
    for (const l of ["en", "sl", "pt", "de"] as const) {
      expect(src, l).toContain(`requireAsset("../../Textures/${FLAGS[l].file}")`);
    }
    expect(src).toMatch(/this\.addFlag\(host, lang\)/);
    expect(src).toMatch(/this\.addBars\(host, level\)/);
  });
});

// The Restart puck: a PuckButton with action "restart" under the pucks' parent, disabled in the
// scene so it has no collider or hover until the director shows it at the end.
describe("the Restart puck", () => {
  // Scene.scene is a list of "- !<Type/uuid>" blocks.
  const blocks = SCENE.split(/\n(?=- !<)/);
  const byId = (id: string) => blocks.find((b) => b.startsWith(`- !<`) && b.includes(`/${id}>`)) ?? "";
  const named = (name: string) => blocks.filter((b) => b.startsWith("- !<SceneObject/") && new RegExp(`\\n  Name: ${name}\\n`).test(b));
  const ownIds = (b: string) => [...b.matchAll(/!<own> ([0-9a-f-]{36})/g)].map((m) => m[1]);
  const puckMeta = readFileSync(join(SCRIPTS, "lens", "PuckButton.ts.meta"), "utf8");
  const puckScript = (puckMeta.match(/PrimaryAsset: !<reference> ([0-9a-f-]{36})/) as RegExpMatchArray)[1];

  it("is one scene object under Buttons, next to Repeat", () => {
    const restart = named("Restart");
    expect(restart).toHaveLength(1);
    const id = (restart[0].match(/^- !<SceneObject\/([0-9a-f-]{36})>/) as RegExpMatchArray)[1];
    const buttons = named("Buttons");
    expect(buttons).toHaveLength(1);
    expect(ownIds(buttons[0])).toContain(id);
  });

  it("starts disabled", () => {
    expect(named("Restart")[0]).toMatch(/\n  Enabled: false\n/);
  });

  it("carries a PuckButton whose action is restart", () => {
    const scripts = ownIds(named("Restart")[0]).map(byId).filter((b) => b.startsWith("- !<ScriptComponent/"));
    const puck = scripts.filter((b) => b.includes(`ScriptAsset: !<reference> ${puckScript}`));
    expect(puck).toHaveLength(1);
    expect(puck[0]).toMatch(/\n      action: restart\n/);
  });
});
