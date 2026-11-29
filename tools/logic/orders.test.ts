import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CLIP_IDS,
  CLIP_TEXT,
  LANGS,
  LEVELS,
  levelOrders,
  NOUNS,
  OBJECT_IDS,
  ORDERS,
  PRAISE_COUNT,
} from "../../Assets/Scripts/core/orders";

describe("orders data", () => {
  it("has 20 orders: 5 take, 11 put, 4 two-step; level 1 = o01-o12, level 2 = o13-o20", () => {
    expect(ORDERS.map((o) => o.id)).toEqual(
      Array.from({ length: 20 }, (_, i) => `o${String(i + 1).padStart(2, "0")}`),
    );
    const n = (k: string) => ORDERS.filter((o) => o.kind === k).length;
    expect([n("take"), n("put"), n("two")]).toEqual([5, 11, 4]);
    expect(LEVELS[1]).toEqual(ORDERS.slice(0, 12).map((o) => o.id));
    expect(LEVELS[2]).toEqual(ORDERS.slice(12).map((o) => o.id));
    expect(levelOrders(1).map((o) => o.id)).toEqual(LEVELS[1]);
    expect(levelOrders(2).map((o) => o.id)).toEqual(LEVELS[2]);
  });

  it("steps are consistent with kind and use valid objects", () => {
    for (const o of levelOrders(1)) {
      expect(o.steps.length).toBe(o.kind === "two" ? 2 : 1);
      for (const s of o.steps) {
        expect(OBJECT_IDS).toContain(s.object);
        if (s.container) expect(OBJECT_IDS).toContain(s.container);
        if (o.kind === "take") expect(s.container).toBeUndefined();
        else expect(s.container).toBeDefined();
      }
    }
  });

  it("has 45 clip ids and a non-empty text for each of them in every language", () => {
    expect(CLIP_IDS.length).toBe(45);
    expect(new Set(CLIP_IDS).size).toBe(45);
    expect(PRAISE_COUNT).toBe(3);
    let total = 0;
    for (const lang of LANGS) {
      expect(Object.keys(CLIP_TEXT[lang]).sort()).toEqual([...CLIP_IDS].sort());
      for (const id of CLIP_IDS) {
        expect(CLIP_TEXT[lang][id].trim().length).toBeGreaterThan(0);
        total++;
      }
    }
    expect(total).toBe(180);
  });

  it("slow clips default to the same text as the normal take", () => {
    for (const lang of LANGS)
      for (const o of ORDERS) expect(CLIP_TEXT[lang][`${o.id}_slow`]).toBe(CLIP_TEXT[lang][o.id]);
  });

  it("english order text names every object of its steps", () => {
    for (const o of ORDERS) {
      const text = CLIP_TEXT.en[o.id].toLowerCase();
      for (const s of o.steps)
        for (const id of [s.object, s.container]) if (id) expect(text).toContain(NOUNS.en[id]);
    }
  });

  it("sl/pt/de order texts are real translations: differ from en and from each other", () => {
    for (const o of ORDERS) {
      const texts = LANGS.map((l) => CLIP_TEXT[l][o.id]);
      expect(new Set(texts).size).toBe(4);
    }
  });

  it("praise lines stay short (a text proxy; check_clips holds the audio to PRAISE_SECONDS)", () => {
    for (const lang of LANGS)
      for (const id of ["praise_1", "praise_2", "praise_3"] as const) {
        const text = CLIP_TEXT[lang][id];
        expect(text.length).toBeLessThanOrEqual(20);
        expect(text.split(/\s+/).length).toBeLessThanOrEqual(3);
      }
  });

  it("flags every sl/pt/de draft for Daniel's native-speaker check", () => {
    const src = readFileSync(new URL("../../Assets/Scripts/core/orders.ts", import.meta.url), "utf8");
    // 1 header + 3 order tables + (praise, recap_intro, closing) x 3 languages + the level-2 block
    expect((src.match(/NEEDS NATIVE-SPEAKER CHECK \(Daniel\)/g) ?? []).length).toBe(14);
  });

  it("nouns follow the design table", () => {
    expect(NOUNS).toEqual({
      en: { apple: "apple", cup: "cup", spoon: "spoon", plate: "plate", bowl: "bowl" },
      sl: { apple: "jabolko", cup: "skodelica", spoon: "žlica", plate: "krožnik", bowl: "skleda" },
      pt: { apple: "maçã", cup: "chávena", spoon: "colher", plate: "prato", bowl: "taça" },
      de: { apple: "Apfel", cup: "Tasse", spoon: "Löffel", plate: "Teller", bowl: "Schüssel" },
    });
  });

  it("put orders end in the container named by the design brief", () => {
    const targets = levelOrders(1).map((o) => o.steps.map((s) => `${s.object}>${s.container ?? "-"}`).join(","));
    expect(targets).toEqual([
      "apple>-", "cup>-", "spoon>-", "plate>-", "bowl>-",
      "apple>plate", "spoon>cup", "apple>bowl", "cup>plate", "spoon>bowl",
      "apple>bowl,spoon>cup", "cup>plate,apple>bowl",
    ]);
  });

  it("orders.ts has no imports and is importable by bare node (type stripping)", () => {
    const path = new URL("../../Assets/Scripts/core/orders.ts", import.meta.url);
    expect(readFileSync(path, "utf8")).not.toMatch(/^\s*import\s|\bimport\s*\(|\brequire\s*\(|^\s*export\s[^;]*\sfrom\s/m);
    const out = execFileSync(
      process.execPath,
      ["--input-type=module", "-e", `import { CLIP_TEXT } from ${JSON.stringify(path.href)}; console.log(Object.keys(CLIP_TEXT.en).length)`],
      { encoding: "utf8" },
    );
    expect(out.trim()).toBe("45");
  });
});
