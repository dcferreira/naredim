import { describe, expect, it } from "vitest";
import {
  BAND_LIGHT_AT,
  BAND_SHADOW_BELOW,
  LIGHT_DIR,
  RIM_MAX_FACING,
  bandFor,
  bounds,
  buildObject,
  hexToRgb,
  lathe,
  OBJECT_SPECS,
  PLATE_WELL,
} from "../../Assets/Scripts/art/artMath";

const len = (v: { x: number; y: number; z: number }) => Math.hypot(v.x, v.y, v.z);
const dot = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) =>
  a.x * b.x + a.y * b.y + a.z * b.z;

describe("cel bands (design system recipe: hard steps at 0.55 and 0.15, light from the upper left)", () => {
  it("keeps the recipe's thresholds and a unit light from the upper left, in front", () => {
    expect(BAND_LIGHT_AT).toBe(0.55);
    expect(BAND_SHADOW_BELOW).toBe(0.15);
    expect(len(LIGHT_DIR)).toBeCloseTo(1, 9);
    expect(LIGHT_DIR.x).toBeLessThan(0); // from the left
    expect(LIGHT_DIR.y).toBeGreaterThan(0); // from above
    expect(LIGHT_DIR.z).toBeGreaterThan(0); // from the viewer's side (table frame: +z is toward the eye)
  });

  it("picks light facing the light, mid in between, shadow facing away", () => {
    expect(bandFor(LIGHT_DIR, { x: 0, y: 0, z: 1 })).toBe("light");
    const side = { x: 1, y: 0.25, z: 0 }; // dot just under 0.15 with the light
    const s = len(side);
    const n = { x: side.x / s, y: side.y / s, z: side.z / s };
    expect(dot(n, LIGHT_DIR)).toBeLessThan(BAND_SHADOW_BELOW);
    expect(bandFor(n, { x: 0, y: 0, z: 1 })).not.toBe("light");
    expect(bandFor({ x: -LIGHT_DIR.x, y: -LIGHT_DIR.y, z: -LIGHT_DIR.z }, { x: 0, y: 0, z: 1 })).toBe("shadow");
    expect(bandFor({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 })).toBe(dot({ x: 0, y: 1, z: 0 }, LIGHT_DIR) >= 0.55 ? "light" : "mid");
  });

  it("puts the rim on edge-on faces away from the light, never on lit or eye-facing ones", () => {
    const toEye = { x: 0, y: 0, z: 1 };
    // Edge-on to the eye, turned away from the light (to the right): rim.
    expect(bandFor({ x: 1, y: 0, z: 0 }, toEye)).toBe("rim");
    // Facing the eye: never rim.
    expect(bandFor({ x: 0, y: 0, z: 1 }, toEye)).not.toBe("rim");
    // Edge-on but toward the light (left): lit, not rim.
    expect(bandFor({ x: -1, y: 0, z: 0 }, toEye)).not.toBe("rim");
    expect(RIM_MAX_FACING).toBeCloseTo(Math.cos((70 * Math.PI) / 180), 9);
  });
});

describe("lathe", () => {
  it("revolves a profile into a closed surface with outward normals", () => {
    // A cylinder r=2, h=4, centred: bottom centre, rim, top rim, top centre.
    const tris = lathe(
      [
        [0, -2],
        [2, -2],
        [2, 2],
        [0, 2],
      ],
      16,
    );
    expect(tris.length).toBe(16 * 4); // bottom fan, side quad (2), top fan; degenerate centre tris dropped
    for (const t of tris) {
      const c = { x: (t.p[0].x + t.p[1].x + t.p[2].x) / 3, y: (t.p[0].y + t.p[1].y + t.p[2].y) / 3, z: (t.p[0].z + t.p[1].z + t.p[2].z) / 3 };
      expect(len(t.n)).toBeCloseTo(1, 6);
      expect(dot(t.n, c)).toBeGreaterThan(0); // outward from the centre of this convex solid
    }
    const b = bounds(tris);
    expect(b.max.y - b.min.y).toBeCloseTo(4, 9);
    expect(b.max.x).toBeCloseTo(2, 9);
  });
});

describe("lathe flat discs", () => {
  it("a disc on its own faces up (and down when inward), never ambiguous", () => {
    const disc = lathe([[3, 0], [0, 0]], 12);
    expect(disc.length).toBe(12);
    for (const t of disc) expect(t.n.y).toBeGreaterThan(0.99);
    for (const t of lathe([[3, 0], [0, 0]], 12, true)) expect(t.n.y).toBeLessThan(-0.99);
  });
});

describe("objects at the design's real sizes, centred on their rest height", () => {
  const cases: Array<[keyof typeof OBJECT_SPECS, { w: number; h: number }]> = [
    ["plate", { w: 26, h: 1.5 }],
    ["bowl", { w: 15, h: 6 }],
    ["apple", { w: 8, h: 8 }],
    ["cup", { w: 7, h: 9 }],
    ["bean", { w: 5, h: 4 }],
  ];
  for (const [id, size] of cases) {
    it(`${id} is ${size.w} cm across and ${size.h} cm tall, centred`, () => {
      const tris = buildObject(id, { x: 0, y: 0, z: 1 });
      const b = bounds(tris.filter((t) => t.part === "body"));
      expect(b.max.x - b.min.x).toBeCloseTo(size.w, 0);
      expect(b.max.y - b.min.y).toBeCloseTo(size.h, 0);
      expect(b.max.y + b.min.y).toBeCloseTo(0, 0);
    });
  }

  it("spoon is 18 cm long on its local x and lies flat, 1 cm thick and centred (it rests at 0.5 cm)", () => {
    const b = bounds(buildObject("spoon", { x: 0, y: 0, z: 1 }));
    expect(b.max.x - b.min.x).toBeCloseTo(18, 0);
    expect(b.max.y - b.min.y).toBeCloseTo(1, 1);
    expect(b.max.y + b.min.y).toBeCloseTo(0, 1);
    expect(b.max.z - b.min.z).toBeLessThan(5);
  });

  it("colours every face from its object's tokens, and openings as holes (black)", () => {
    const cup = buildObject("cup", { x: 0, y: 0, z: 1 });
    const palette = OBJECT_SPECS.cup.palette;
    const allowed = new Set([palette.light, palette.mid, palette.shadow, palette.rim].map((h) => JSON.stringify(hexToRgb(h))));
    for (const t of cup) {
      if (t.part === "hole") expect(t.color).toEqual({ r: 0, g: 0, b: 0 });
      else expect(allowed.has(JSON.stringify(t.color))).toBe(true);
    }
    expect(cup.some((t) => t.part === "hole")).toBe(true);
    expect(buildObject("bowl", { x: 0, y: 0, z: 1 }).some((t) => t.part === "hole")).toBe(true);
  });

  it("gives the plate an upward-facing well in the well colour (a flat disc must not face down and be culled)", () => {
    const plate = buildObject("plate", { x: 0, y: 0.6, z: 0.8 });
    const well = plate.filter((t) => JSON.stringify(t.color) === JSON.stringify(hexToRgb(PLATE_WELL)));
    expect(well.length).toBeGreaterThan(0);
    for (const t of well) expect(t.n.y).toBeGreaterThan(0.99);
  });

  it("never points a plate or bowl face downward in its upper half (a downward face is culled from above and leaves a see-through gap)", () => {
    for (const id of ["plate", "bowl"] as const) {
      const tris = buildObject(id, { x: 0, y: 0.6, z: 0.8 }).filter((t) => t.part !== "hole");
      const b = bounds(tris);
      for (const t of tris) {
        const cy = (t.p[0].y + t.p[1].y + t.p[2].y) / 3;
        if (cy > (b.min.y + b.max.y) / 2) expect(t.n.y).toBeGreaterThan(-0.1);
      }
    }
  });

  it("uses all three bands on a round object (the cel look is visible)", () => {
    const apple = buildObject("apple", { x: 0, y: 0.6, z: 0.8 });
    const p = OBJECT_SPECS.apple.palette;
    const used = new Set(apple.filter((t) => t.part === "body").map((t) => JSON.stringify(t.color)));
    for (const h of [p.light, p.mid, p.shadow]) expect(used.has(JSON.stringify(hexToRgb(h)))).toBe(true);
  });

  it("keeps triangle counts low-poly (each object under 2000)", () => {
    for (const id of Object.keys(OBJECT_SPECS) as Array<keyof typeof OBJECT_SPECS>) {
      expect(buildObject(id, { x: 0, y: 0, z: 1 }).length).toBeLessThan(2000);
    }
  });
});
