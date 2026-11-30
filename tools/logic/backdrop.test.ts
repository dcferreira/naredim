// The preview backdrop: a room of flat photo cards around the table, for the Lens Studio
// preview only. These check the geometry: sizes, which way each card faces, and that no
// card comes near the table or the play space above it.
import { describe, expect, it } from "vitest";
import {
  BACKDROP_PLANES,
  BACKDROP_RENDER_ORDER,
  TABLE_PIECES,
  TABLE_SLAB_CM,
  TABLE_WOOD_SCALE,
  TABLETOP,
  type TablePiece,
  planeCorners,
  planeNormal,
  tableBoxMesh,
} from "../../Assets/Scripts/core/backdrop";
import { OBJECT_IDS } from "../../Assets/Scripts/core/orders";
import { FIXTURE_R, FIXTURES, FOOTPRINT_R, HOME, HOME_L2, RING_MARGIN, TABLE, visibleHalfWidth } from "../../Assets/Scripts/core/layout";
import { NEAR_EDGE_AHEAD_CM, TABLETOP_BELOW_EYE_CM } from "../../Assets/Scripts/core/tableFrame";

const byName = (n: string) => {
  const p = BACKDROP_PLANES.find((q) => q.name === n);
  if (!p) throw new Error(`no plane ${n}`);
  return p;
};
const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-6;
// The eye at the start view, in the root's frame.
const EYE = { x: 0, y: TABLETOP_BELOW_EYE_CM, z: NEAR_EDGE_AHEAD_CM };

describe("the preview backdrop", () => {
  it("is a back wall, two side walls and a floor, within the draw-call budget", () => {
    expect(BACKDROP_PLANES.map((p) => p.name)).toEqual(["back_wall", "side_wall_left", "side_wall_right", "floor"]);
    expect(BACKDROP_PLANES.length).toBeLessThanOrEqual(6);
  });

  it("uses one image per card, by a fixed name, so real images replace the placeholders in place", () => {
    for (const p of BACKDROP_PLANES) expect(p.file).toBe(`${p.name}.jpg`);
  });

  it("matches the room: 400 wide, 220 deep, 270 high, floor 75 cm below the tabletop", () => {
    expect(byName("back_wall")).toMatchObject({ size: { w: 400, h: 270 }, center: { x: 0, y: 60, z: -120 } });
    expect(byName("side_wall_left")).toMatchObject({ size: { w: 220, h: 270 }, center: { x: -200, y: 60, z: -10 } });
    expect(byName("side_wall_right")).toMatchObject({ size: { w: 220, h: 270 }, center: { x: 200, y: 60, z: -10 } });
    expect(byName("floor")).toMatchObject({ size: { w: 400, h: 220 }, center: { x: 0, y: -75, z: -10 } });
  });

  it("stands the back wall 40 cm behind the table's far edge, like a table set against a counter", () => {
    expect(byName("back_wall").center.z).toBe(-TABLE.depth - 40);
  });

  it("turns every card to face into the room", () => {
    expect(near(planeNormal(byName("back_wall")), { x: 0, y: 0, z: 1 })).toBe(true);
    expect(near(planeNormal(byName("side_wall_left")), { x: 1, y: 0, z: 0 })).toBe(true);
    expect(near(planeNormal(byName("side_wall_right")), { x: -1, y: 0, z: 0 })).toBe(true);
    expect(near(planeNormal(byName("floor")), { x: 0, y: 1, z: 0 })).toBe(true);
    for (const p of BACKDROP_PLANES) {
      const n = planeNormal(p);
      const toEye = (EYE.x - p.center.x) * n.x + (EYE.y - p.center.y) * n.y + (EYE.z - p.center.z) * n.z;
      expect(toEye, p.name).toBeGreaterThan(0);
    }
  });

  it("keeps the walls joined at the corners: the walls meet the floor and each other", () => {
    const ys = (n: string) => planeCorners(byName(n)).map((c) => c.y);
    for (const n of ["back_wall", "side_wall_left", "side_wall_right"]) expect(Math.min(...ys(n))).toBeCloseTo(-75);
    const zs = planeCorners(byName("side_wall_left")).map((c) => c.z);
    expect(Math.min(...zs)).toBeCloseTo(byName("back_wall").center.z);
    const fz = planeCorners(byName("floor")).map((c) => c.z);
    expect(Math.min(...fz)).toBeCloseTo(byName("back_wall").center.z);
    expect(Math.max(...fz)).toBeCloseTo(Math.max(...zs)); // the floor and the side walls end together in front
  });

  it("stays clear of the table and the play space above it", () => {
    // The tabletop, from 3 cm below it (the slab) to 60 cm above it (a lifted object), plus 20 cm.
    const box = { x0: -TABLE.width / 2 - 20, x1: TABLE.width / 2 + 20, y0: -23, y1: 60, z0: -TABLE.depth - 20, z1: 20 };
    for (const p of BACKDROP_PLANES) {
      const cs = planeCorners(p);
      const lo = (k: "x" | "y" | "z") => Math.min(...cs.map((c) => c[k]));
      const hi = (k: "x" | "y" | "z") => Math.max(...cs.map((c) => c[k]));
      const apart = hi("x") < box.x0 || lo("x") > box.x1 || hi("y") < box.y0 || lo("y") > box.y1 || hi("z") < box.z0 || lo("z") > box.z1;
      expect(apart, p.name).toBe(true);
    }
  });

  it("has no names that clash with the objects or the fixtures", () => {
    const taken = new Set<string>([...OBJECT_IDS, ...Object.keys(FIXTURES)].map((s) => s.toLowerCase()));
    for (const p of BACKDROP_PLANES) expect(taken.has(p.name.toLowerCase()), p.name).toBe(false);
  });

  it("dresses the table itself in wood (no extra card in the table's footprint)", () => {
    expect(TABLETOP).toMatchObject({ object: "Table", file: "tabletop.jpg" });
    expect(BACKDROP_PLANES.some((p) => p.file === TABLETOP.file)).toBe(false);
  });

  it("tints each card gently, to match the scene's light, never past white", () => {
    for (const t of BACKDROP_PLANES.map((p) => p.tint)) {
      expect(t).toHaveLength(3);
      for (const c of t) {
        expect(c).toBeGreaterThanOrEqual(0.5);
        expect(c).toBeLessThanOrEqual(1);
      }
    }
  });

  it("stains the table's wood darker and warmer, never past white or to black", () => {
    for (const t of [TABLETOP.tint, ...TABLE_PIECES.map((p) => p.tint)]) {
      expect(t).toHaveLength(3);
      for (const c of t) {
        expect(c).toBeGreaterThanOrEqual(0.2);
        expect(c).toBeLessThanOrEqual(1);
      }
      expect(t[0]).toBeGreaterThan(t[1]); // warm: more red than green,
      expect(t[1]).toBeGreaterThan(t[2]); // more green than blue
    }
  });

  it("wraps the wood round the table's box at one scale, so the thin edges show grain, not a smear", () => {
    const size = { w: TABLE.width, h: 3, d: TABLE.depth };
    const { vertices, indices } = tableBoxMesh(size);
    expect(vertices.length).toBe(24 * 8); // 6 faces x 4 corners, position + normal + uv
    expect(indices.length).toBe(36);
    const v = (i: number) => vertices.slice(i * 8, i * 8 + 8);
    for (let f = 0; f < 6; f++) {
      const [a, b, c] = [indices[f * 6], indices[f * 6 + 1], indices[f * 6 + 2]].map(v);
      const n = a.slice(3, 6);
      // Corners on the unit box, the normal pointing out, the triangle wound to face it.
      for (const k of [0, 1, 2]) expect(Math.abs(a[k] * n[k] + a[(k + 1) % 3] * n[(k + 1) % 3] + a[(k + 2) % 3] * n[(k + 2) % 3])).toBeCloseTo(0.5);
      const e1 = [0, 1, 2].map((k) => b[k] - a[k]);
      const e2 = [0, 1, 2].map((k) => c[k] - a[k]);
      const cross = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      expect(cross[0] * n[0] + cross[1] * n[1] + cross[2] * n[2]).toBeGreaterThan(0);
      // The image's scale on this face, in uv per cm, along the face's two edges (a->b is u, b->c is v).
      const cm = (p: number[], q: number[]) => Math.hypot((q[0] - p[0]) * size.w, (q[1] - p[1]) * size.h, (q[2] - p[2]) * size.d);
      expect(Math.abs(b[6] - a[6]) / cm(a, b)).toBeCloseTo(1 / size.w, 9);
      expect(Math.abs(c[7] - b[7]) / cm(b, c)).toBeCloseTo(1 / size.d, 9);
    }
  });

  it("keeps the table clearly darker than the floor, so it stands apart from it as furniture", () => {
    const floor = byName("floor").tint;
    for (let i = 0; i < 3; i++) expect(TABLETOP.tint[i]).toBeLessThan(floor[i] - 0.2);
  });
});

describe("the preview table's frame", () => {
  const piece = (n: string) => {
    const p = TABLE_PIECES.find((q) => q.name === n);
    if (!p) throw new Error(`no piece ${n}`);
    return p;
  };
  const bottom = (p: TablePiece) => p.center.y - p.size.h / 2;
  const top = (p: TablePiece) => p.center.y + p.size.h / 2;
  const legs = () => TABLE_PIECES.filter((p) => p.name.startsWith("table_leg_"));
  const FLOOR_Y = byName("floor").center.y;
  const SLAB_UNDER = -TABLE_SLAB_CM; // the authored slab spans y 0..-3

  it("lays the wood on every piece at the tabletop's scale, so a thin leg shows a strip of grain, not the photo tiled", () => {
    for (const p of TABLE_PIECES) {
      const { vertices, indices } = tableBoxMesh(p.size, TABLE_WOOD_SCALE);
      const v = (i: number) => vertices.slice(i * 8, i * 8 + 8);
      for (let f = 0; f < 6; f++) {
        const [a, b, c] = [indices[f * 6], indices[f * 6 + 1], indices[f * 6 + 2]].map(v);
        const cm = (s: number[], q: number[]) => Math.hypot((q[0] - s[0]) * p.size.w, (q[1] - s[1]) * p.size.h, (q[2] - s[2]) * p.size.d);
        expect(Math.abs(b[6] - a[6]) / cm(a, b), `${p.name} face ${f} u`).toBeCloseTo(1 / TABLE.width, 9);
        expect(Math.abs(c[7] - b[7]) / cm(b, c), `${p.name} face ${f} v`).toBeCloseTo(1 / TABLE.depth, 9);
      }
    }
    expect(TABLE_WOOD_SCALE).toEqual({ w: TABLE.width, d: TABLE.depth });
  });

  it("is a lip, an apron and four legs", () => {
    expect(TABLE_PIECES.map((p) => p.name)).toEqual(["table_lip", "table_apron", "table_leg_1", "table_leg_2", "table_leg_3", "table_leg_4"]);
  });

  it("thickens the top with a lip of the top's own wood, the slab's full size, right under it", () => {
    const lip = piece("table_lip");
    expect(lip.tint).toEqual(TABLETOP.tint);
    expect([lip.size.w, lip.size.d]).toEqual([TABLE.width, TABLE.depth]);
    expect(lip.center.x).toBe(0);
    expect(lip.center.z).toBe(-TABLE.depth / 2);
    expect(top(lip)).toBeCloseTo(SLAB_UNDER);
    expect(SLAB_UNDER - bottom(lip)).toBeGreaterThanOrEqual(3); // the top reads at least 6 cm thick
  });

  it("sets the apron and the legs in a darker stain than the top", () => {
    for (const p of [piece("table_apron"), ...legs()]) {
      for (let i = 0; i < 3; i++) expect(p.tint[i], p.name).toBeLessThan(TABLETOP.tint[i]);
    }
  });

  it("recesses the apron inside the top and hangs it right under the lip", () => {
    const apron = piece("table_apron");
    const lip = piece("table_lip");
    expect(apron.size.w).toBeLessThan(TABLE.width);
    expect(apron.size.d).toBeLessThan(TABLE.depth);
    expect(apron.center.z).toBe(-TABLE.depth / 2);
    expect(top(apron)).toBeCloseTo(bottom(lip));
  });

  it("stands four legs from under the lip to the floor, one in each corner, inside the top", () => {
    const lip = piece("table_lip");
    const ls = legs();
    expect(ls).toHaveLength(4);
    const corners = new Set<string>();
    for (const l of ls) {
      expect(top(l), l.name).toBeCloseTo(bottom(lip));
      expect(bottom(l), l.name).toBeCloseTo(FLOOR_Y);
      expect(Math.abs(l.center.x) + l.size.w / 2, l.name).toBeLessThanOrEqual(TABLE.width / 2);
      expect(l.center.z + l.size.d / 2, l.name).toBeLessThanOrEqual(0);
      expect(l.center.z - l.size.d / 2, l.name).toBeGreaterThanOrEqual(-TABLE.depth);
      corners.add(`${Math.sign(l.center.x)},${l.center.z < -TABLE.depth / 2 ? "back" : "front"}`);
    }
    expect(corners.size).toBe(4);
  });

  it("keeps the legs out of the visible wedge and clear of every home and fixture footprint", () => {
    const homes = [...Object.entries(HOME), ...Object.entries(HOME_L2)].map(([id, p]) => ({ ...p, r: FOOTPRINT_R[id as keyof typeof FOOTPRINT_R] + RING_MARGIN }));
    const fixtures = Object.values(FIXTURES).map((p) => ({ ...p, r: FIXTURE_R + RING_MARGIN }));
    for (const l of legs()) {
      const inner = Math.abs(l.center.x) - l.size.w / 2; // the leg's edge nearest the middle
      for (const d of [-l.center.z - l.size.d / 2, -l.center.z + l.size.d / 2]) {
        expect(inner, `${l.name} at d ${d}`).toBeGreaterThan(visibleHalfWidth(d));
      }
      const half = Math.hypot(l.size.w, l.size.d) / 2;
      for (const p of [...homes, ...fixtures]) {
        expect(Math.hypot(l.center.x - p.x, -l.center.z - p.d), l.name).toBeGreaterThan(half + p.r);
      }
    }
  });

  it("stays under the slab, so nothing reaches into the play space above the table", () => {
    for (const p of TABLE_PIECES) expect(top(p), p.name).toBeLessThanOrEqual(SLAB_UNDER + 1e-9);
  });

  it("has no names that clash with the objects, the fixtures or the cards", () => {
    const taken = new Set<string>([...OBJECT_IDS, ...Object.keys(FIXTURES), ...BACKDROP_PLANES.map((p) => p.name)].map((s) => s.toLowerCase()));
    for (const p of TABLE_PIECES) expect(taken.has(p.name.toLowerCase()), p.name).toBe(false);
  });

  it("draws before everything else, so see-through things on the table stay on top", () => {
    expect(BACKDROP_RENDER_ORDER).toBeLessThan(0);
  });
});
