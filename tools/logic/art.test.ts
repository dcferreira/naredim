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
  PALETTES,
  PLATE_WELL,
  buildFeature,
  prism,
  REPEAT_ARC_END,
  tube,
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

  it("keeps triangle counts low-poly (each object under 4000)", () => {
    for (const id of Object.keys(OBJECT_SPECS) as Array<keyof typeof OBJECT_SPECS>) {
      expect(buildObject(id, { x: 0, y: 0, z: 1 }).length).toBeLessThan(4000);
    }
  });
});

describe("tube (puck icons)", () => {
  it("sweeps a circle along a path with normals pointing away from the path", () => {
    const path = [
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 4, y: 0, z: 1 },
    ];
    const tris = tube(path, 0.5, 8);
    expect(tris.length).toBe(2 * 8 * 2);
    for (const t of tris) expect(Math.hypot(t.n.x, t.n.y, t.n.z)).toBeCloseTo(1, 6);
    // every vertex sits on the tube's surface: 0.5 from the nearest point of the path
    const segDist = (v: { x: number; y: number; z: number }, a: typeof path[0], b: typeof path[0]) => {
      const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
      const t = Math.max(0, Math.min(1, ((v.x - a.x) * ab.x + (v.y - a.y) * ab.y + (v.z - a.z) * ab.z) / (ab.x ** 2 + ab.y ** 2 + ab.z ** 2)));
      return Math.hypot(v.x - (a.x + t * ab.x), v.y - (a.y + t * ab.y), v.z - (a.z + t * ab.z));
    };
    for (const t of tris)
      for (const v of t.p) expect(Math.min(segDist(v, path[0], path[1]), segDist(v, path[1], path[2]))).toBeCloseTo(0.5, 1);
  });
});

describe("pucks (design system: Repeat, Slower, gear; icons are holes)", () => {
  const cases: Array<["repeat" | "slower" | "gear" | "restart", number]> = [
    ["repeat", 8],
    ["restart", 8],
    ["slower", 8],
    ["gear", 5],
  ];
  for (const [id, w] of cases) {
    it(`${id} is ${w} cm across, 1.5 cm tall and centred, with a black icon on top`, () => {
      const tris = buildObject(id, { x: 0, y: 0.6, z: 0.8 });
      const body = bounds(tris.filter((t) => t.part !== "hole"));
      expect(body.max.x - body.min.x).toBeCloseTo(w, 0);
      expect(body.max.y - body.min.y).toBeCloseTo(1.5, 1);
      expect(body.max.y + body.min.y).toBeCloseTo(0, 1);
      const holes = tris.filter((t) => t.part === "hole");
      expect(holes.length).toBeGreaterThan(0);
      for (const t of holes) expect(t.color).toEqual({ r: 0, g: 0, b: 0 });
      // the icon is on (or just above) the top face, within the puck's footprint
      const hb = bounds(holes);
      expect(hb.min.y).toBeGreaterThan(0.5);
      expect(Math.max(-hb.min.x, hb.max.x, -hb.min.z, hb.max.z)).toBeLessThan(w / 2);
    });
  }
});

describe("the Restart puck (shown after the end, in place of Repeat and Slower)", () => {
  it("is gold (the bean's tokens), not Repeat's blue, and its icon is a play triangle pointing right", () => {
    const tris = buildObject("restart", { x: 0, y: 0.6, z: 0.8 });
    expect(OBJECT_SPECS.restart.palette).toBe(PALETTES.bean);
    const holes = tris.filter((t) => t.part === "hole");
    const hb = bounds(holes);
    expect(hb.max.x).toBeGreaterThan(1.5); // the tip, on the right
    expect(-hb.min.x).toBeLessThan(1.3); // the flat back, on the left
    expect(hb.max.z - hb.min.z).toBeGreaterThan(2.5); // tall enough to read at arm's length
    // a solid triangle, not Repeat's open arc: one closed prism (2 caps + 3 sides of 2)
    expect(holes.length).toBe(8);
  });
});

describe("bean face features", () => {
  it("are small black spheres (eyes, mouth) to be placed on the bean", () => {
    const f = buildFeature();
    const b = bounds(f);
    expect(b.max.x - b.min.x).toBeCloseTo(2, 1); // unit radius, scaled per feature in the scene
    for (const t of f) expect(t.color).toEqual({ r: 0, g: 0, b: 0 });
  });
});

describe("prism (the Repeat arrowhead)", () => {
  it("extrudes a flat triangle into a closed solid with outward faces", () => {
    const tris = prism([{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 0, z: 2 }], -0.1, 0.1);
    expect(tris.length).toBe(2 + 3 * 2);
    const c = { x: 2 / 3, y: 0, z: 2 / 3 };
    for (const t of tris) {
      const m = { x: (t.p[0].x + t.p[1].x + t.p[2].x) / 3 - c.x, y: (t.p[0].y + t.p[1].y + t.p[2].y) / 3 - c.y, z: (t.p[0].z + t.p[1].z + t.p[2].z) / 3 - c.z };
      expect(t.n.x * m.x + t.n.y * m.y + t.n.z * m.z).toBeGreaterThan(0);
      // and the vertices themselves wind counter-clockwise around that normal (front face outward)
      const e1 = { x: t.p[1].x - t.p[0].x, y: t.p[1].y - t.p[0].y, z: t.p[1].z - t.p[0].z };
      const e2 = { x: t.p[2].x - t.p[0].x, y: t.p[2].y - t.p[0].y, z: t.p[2].z - t.p[0].z };
      const cr = { x: e1.y * e2.z - e1.z * e2.y, y: e1.z * e2.x - e1.x * e2.z, z: e1.x * e2.y - e1.y * e2.x };
      expect(cr.x * t.n.x + cr.y * t.n.y + cr.z * t.n.z).toBeGreaterThan(0);
    }
  });

  it("gives the Repeat icon a pointed head: it reaches well past the arc's open end, along the arc", () => {
    const holes = buildObject("repeat", { x: 0, y: 0.6, z: 0.8 }).filter((t) => t.part === "hole");
    // The arc (radius 2) runs toward increasing angle and ends at this angle.
    const aEnd = REPEAT_ARC_END;
    const end = { x: 2 * Math.cos(aEnd), z: 2 * Math.sin(aEnd) };
    const along = { x: -Math.sin(aEnd), z: Math.cos(aEnd) }; // direction of travel at the end
    const nearEnd = holes.flatMap((t) => t.p).filter((v) => Math.hypot(v.x - end.x, v.z - end.z) < 1.4);
    const reach = Math.max(...nearEnd.map((v) => (v.x - end.x) * along.x + (v.z - end.z) * along.z));
    expect(reach).toBeGreaterThan(1.05); // a round dot (radius 0.75, just past the end) reaches about 0.95
    const far = Math.max(...holes.flatMap((t) => t.p.map((v) => Math.hypot(v.x, v.z))));
    expect(far).toBeLessThan(3.6); // still on the puck's flat top, inside its bevel
  });
});
