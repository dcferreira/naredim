import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ACTIVE_SCALE,
  FLAG_PLATE,
  FLAGS,
  LANG_H,
  LANG_W,
  LEVEL_H,
  LEVEL_PLATE,
  LEVEL_W,
  PANEL,
  RING_CM,
  flagSize,
  levelBars,
} from "../../Assets/Scripts/core/panelIcons";

const ROOT = join(__dirname, "..", "..");
const LANGS = ["en", "sl", "pt", "de"] as const;

// Width and height from a PNG's IHDR chunk.
function pngSize(file: string): { w: number; h: number } {
  const b = readFileSync(file);
  expect(b.subarray(1, 4).toString("latin1"), `${file} is not a PNG`).toBe("PNG");
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

describe("the language flags", () => {
  it("has one flag per language, English as the US flag", () => {
    expect(Object.keys(FLAGS).sort()).toEqual([...LANGS].sort());
    expect(FLAGS.en.svg).toMatch(/United_States/);
    expect(FLAGS.sl.svg).toMatch(/Slovenia/);
    expect(FLAGS.pt.svg).toMatch(/Portugal/);
    expect(FLAGS.de.svg).toMatch(/Germany/);
  });

  it("sets every flag at about 60% of its button's width, at its own proportions", () => {
    for (const l of LANGS) {
      const s = flagSize(l);
      expect(s.w / LANG_W, l).toBeCloseTo(0.6, 6);
      expect(s.w / s.h).toBeCloseTo(FLAGS[l].aspect, 6);
    }
  });

  it("centres each flag on one cream plate, the same for all four, inside the ring", () => {
    for (const l of LANGS) {
      const s = flagSize(l);
      expect(s.w, l).toBeLessThan(FLAG_PLATE.w);
      expect(s.h, l).toBeLessThan(FLAG_PLATE.h);
    }
    expect(FLAG_PLATE.w).toBeLessThanOrEqual(LANG_W - 2 * (RING_CM + 0.5));
    expect(FLAG_PLATE.h).toBeLessThanOrEqual(LANG_H - 2 * (RING_CM + 0.5));
  });

  it("matches each texture's proportions, at most 256 px, with its meta", () => {
    for (const l of LANGS) {
      const f = join(ROOT, "Assets", "Textures", FLAGS[l].file);
      expect(statSync(`${f}.meta`).isFile(), `${FLAGS[l].file}.meta`).toBe(true);
      const { w, h } = pngSize(f);
      expect(Math.max(w, h), l).toBeLessThanOrEqual(256);
      expect(Math.abs(w / h - FLAGS[l].aspect), l).toBeLessThan(0.02);
    }
  });

  it("keeps each flag's source SVG and records where it came from", () => {
    const record = readFileSync(join(ROOT, "LICENSES", "flags-public-domain.md"), "utf8");
    for (const l of LANGS) {
      expect(statSync(join(ROOT, "Assets", "Art", FLAGS[l].svg)).isFile(), FLAGS[l].svg).toBe(true);
      expect(record, FLAGS[l].svg).toContain(`https://commons.wikimedia.org/wiki/File:${FLAGS[l].svg}`);
    }
    // Slovenia's coat of arms is what tells its white-blue-red from Russia's.
    expect(readFileSync(join(ROOT, "Assets", "Art", FLAGS.sl.svg), "utf8")).toMatch(/<g transform=/);
  });
});

describe("the level buttons", () => {
  it("are pills, wider than tall, unlike the language buttons", () => {
    expect(LEVEL_W).toBeGreaterThan(LEVEL_H);
    expect([LEVEL_W, LEVEL_H]).not.toEqual([LANG_W, LANG_H]);
  });

  it("show two ascending bars: Level 1 fills the first, Level 2 both", () => {
    const one = levelBars(1);
    const two = levelBars(2);
    expect(one.map((b) => b.filled)).toEqual([true, false]);
    expect(two.map((b) => b.filled)).toEqual([true, true]);
    for (const bars of [one, two]) {
      const [a, b] = bars;
      expect(b.x - b.w / 2).toBeGreaterThan(a.x + a.w / 2); // side by side, the second to the right
      expect(b.h).toBeGreaterThan(a.h); // ascending
      expect(a.y - a.h / 2).toBeCloseTo(b.y - b.h / 2, 9); // on one baseline
    }
    // The same geometry at both levels: only the fill differs.
    expect(two.map(({ x, y, w, h }) => [x, y, w, h])).toEqual(one.map(({ x, y, w, h }) => [x, y, w, h]));
  });

  it("centres the bars on a cream plate inside the pill's ring", () => {
    const bars = levelBars(2);
    const left = Math.min(...bars.map((k) => k.x - k.w / 2));
    const right = Math.max(...bars.map((k) => k.x + k.w / 2));
    const top = Math.max(...bars.map((k) => k.y + k.h / 2));
    const bottom = Math.min(...bars.map((k) => k.y - k.h / 2));
    expect(left + right).toBeCloseTo(0, 9);
    expect(top + bottom).toBeCloseTo(0, 9);
    expect(right - left).toBeLessThan(LEVEL_PLATE.w);
    expect(top - bottom).toBeLessThan(LEVEL_PLATE.h);
    expect(LEVEL_PLATE.w).toBeLessThanOrEqual(LEVEL_W - LEVEL_H); // clear of the pill's round ends
    expect(LEVEL_PLATE.h).toBeLessThanOrEqual(LEVEL_H - 2 * (RING_CM + 0.3));
  });
});

describe("the panel's two groups", () => {
  it("puts the four languages in one row, then a divider, then the two levels centred below", () => {
    expect(PANEL.columns).toBe(4);
    expect(PANEL.langRowW).toBeCloseTo(4 * LANG_W + 3 * PANEL.gap, 9);
    expect(PANEL.rows).toEqual([LANG_H, PANEL.dividerRow, LEVEL_H]);
    expect(PANEL.levelColumns).toEqual([1, 2]); // the middle two of four: centred
    expect(PANEL.dividerRow).toBeGreaterThan(PANEL.gap); // a clearer gap between the groups than within one
    expect(PANEL.dividerW).toBeLessThan(PANEL.langRowW);
    expect(PANEL.langRowW + 2).toBeLessThanOrEqual(PANEL.maxW); // the panel, with its 1 cm border, fits the view
    expect(LEVEL_W).toBeLessThanOrEqual(LANG_W); // each level pill fits its column
  });
});

it("grows the current language and level a tenth", () => {
  expect(ACTIVE_SCALE).toBe(1.1);
});
