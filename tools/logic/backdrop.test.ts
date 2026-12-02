// The preview backdrop: a room of flat photo cards around the table, for the Lens Studio
// preview only. These check the geometry: sizes, which way each card faces, and that no
// card comes near the table or the play space above it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BACKDROP_PLANES,
  BACKDROP_RENDER_ORDER,
  ROOM_FRONT_Z,
  SHADOW_RENDER_ORDER,
  TABLE_PIECES,
  TABLE_SHADOWS,
  TABLE_SLAB_CM,
  TABLE_WOOD_SCALE,
  TABLETOP,
  type TablePiece,
  cardMesh,
  planeCorners,
  planeExtent,
  planeNormal,
  shadowFalloff,
  shadowPixels,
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

// Stepping back from the start view to see the whole table: the floor and the side walls run
// on toward the viewer, carrying their own image on, mirrored, so no void shows and no new image.
describe("the room past the start view", () => {
  const EXTENDED = ["side_wall_left", "side_wall_right", "floor"];
  const zs = (cs: { z: number }[]) => cs.map((c) => c.z);

  it("runs the floor and both side walls on to the room's front, well behind a viewer who steps back 1 m", () => {
    expect(ROOM_FRONT_Z).toBeGreaterThanOrEqual(EYE.z + 100 + 100);
    for (const n of EXTENDED) {
      expect(Math.max(...zs(planeExtent(byName(n)))), n).toBeCloseTo(ROOM_FRONT_Z);
      expect(Math.min(...zs(planeExtent(byName(n)))), n).toBeCloseTo(Math.min(...zs(planeCorners(byName(n)))));
    }
    // The back wall stays as it is.
    expect(planeExtent(byName("back_wall"))).toEqual(planeCorners(byName("back_wall")));
  });

  it("builds each mesh to run toward the viewer: placed as the card is, it spans exactly its extent", () => {
    for (const p of BACKDROP_PLANES) {
      // The card's transform, from its corners: local x spans bottom-left to bottom-right,
      // local y bottom-left to top-left, each over the unit quad.
      const [c0, c1, , c3] = planeCorners(p);
      const place = (x: number, y: number) => ({
        x: p.center.x + x * (c1.x - c0.x) + y * (c3.x - c0.x),
        y: p.center.y + x * (c1.y - c0.y) + y * (c3.y - c0.y),
        z: p.center.z + x * (c1.z - c0.z) + y * (c3.z - c0.z),
      });
      const { vertices } = cardMesh(p);
      const pts = [];
      for (let i = 0; i < vertices.length; i += 8) pts.push(place(vertices[i], vertices[i + 1]));
      const ext = planeExtent(p);
      for (const k of ["x", "y", "z"] as const) {
        expect(Math.min(...pts.map((q) => q[k])), `${p.name} ${k}`).toBeCloseTo(Math.min(...ext.map((q) => q[k])));
        expect(Math.max(...pts.map((q) => q[k])), `${p.name} ${k}`).toBeCloseTo(Math.max(...ext.map((q) => q[k])));
      }
      if (p.extendToZ !== undefined) expect(Math.max(...pts.map((q) => q.z)), p.name).toBeCloseTo(ROOM_FRONT_Z);
    }
  });

  // The mesh is in the card's unit space (scaled to w x h at run time): position, normal, uv.
  const quads = (p: (typeof BACKDROP_PLANES)[number]) => {
    const { vertices, indices } = cardMesh(p);
    const v = (i: number) => vertices.slice(i * 8, i * 8 + 8);
    return { count: vertices.length / 8 / 4, v, indices };
  };

  it("draws an unextended card as the plain unit quad", () => {
    const { count, v, indices } = quads(byName("back_wall"));
    expect(count).toBe(1);
    expect([0, 1, 2, 3].map((i) => v(i).slice(0, 2).concat(v(i).slice(6)))).toEqual([
      [-0.5, -0.5, 0, 0],
      [0.5, -0.5, 1, 0],
      [0.5, 0.5, 1, 1],
      [-0.5, 0.5, 0, 1],
    ]);
    expect(indices).toEqual([0, 1, 2, 0, 2, 3]);
  });

  it("adds one quad past the front edge, mirroring the image there: the same picture on both sides of the seam, no tiling", () => {
    for (const n of EXTENDED) {
      const p = byName(n);
      const { count, v, indices } = quads(p);
      expect(count, n).toBe(2);
      expect(indices.length).toBe(12);
      // The first quad is the card as before.
      expect([0, 1, 2, 3].map((i) => v(i).slice(6))).toEqual([[0, 0], [1, 0], [1, 1], [0, 1]]);
      // Every vertex of the extension sits on the card's plane (local z 0), facing +z.
      for (let i = 4; i < 8; i++) expect(v(i).slice(2, 6)).toEqual([0, 0, 0, 1]);
      // Uv is a mirror of position about the seam: a point d past the edge shows the image d before it.
      const uvAt = (x: number, y: number) => [x + 0.5, y + 0.5];
      const edge = (i: number) => Math.abs(v(i)[0]) <= 0.5 + 1e-9 && Math.abs(v(i)[1]) <= 0.5 + 1e-9;
      let seam = 0;
      for (let i = 4; i < 8; i++) {
        const [x, y, , , , , u, w] = v(i);
        for (const t of [u, w]) {
          expect(t, n).toBeGreaterThanOrEqual(-1e-9);
          expect(t, n).toBeLessThanOrEqual(1 + 1e-9);
        }
        if (edge(i)) {
          seam++;
          expect([u, w], n).toEqual(uvAt(x, y).map((k) => expect.closeTo(k, 9)));
        } else {
          const mx = Math.abs(x) > 0.5 ? Math.sign(x) - x : x; // mirrored back across the edge
          const my = Math.abs(y) > 0.5 ? Math.sign(y) - y : y;
          expect([u, w], n).toEqual(uvAt(mx, my).map((k) => expect.closeTo(k, 9)));
        }
      }
      expect(seam, n).toBe(2);
      // Wound to face +z like the card: the first triangle's normal points out of the picture.
      const [a, b, c] = indices.slice(6, 9).map(v);
      expect((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), n).toBeGreaterThan(0);
    }
  });
});

// A contact shadow under the table, in the preview only: soft dark see-through cards on the
// floor, one under the whole table and a darker one under each leg.
describe("the table's contact shadow", () => {
  const FLOOR_Y = byName("floor").center.y;
  const legs = TABLE_PIECES.filter((p) => p.name.startsWith("table_leg_"));
  const blob = (n: string) => {
    const s = TABLE_SHADOWS.find((q) => q.name === n);
    if (!s) throw new Error(`no shadow ${n}`);
    return s;
  };

  it("is one blob under the table and one under each leg", () => {
    expect(TABLE_SHADOWS.map((s) => s.name)).toEqual(["table_shadow", ...legs.map((l) => `${l.name}_shadow`)]);
  });

  it("lies on the floor, just above it so it never fights it", () => {
    for (const s of TABLE_SHADOWS) {
      expect(s.center.y, s.name).toBeGreaterThan(FLOOR_Y);
      expect(s.center.y, s.name).toBeLessThanOrEqual(FLOOR_Y + 0.5);
    }
  });

  it("spreads the table's blob under its whole footprint, a little past it", () => {
    const t = blob("table_shadow");
    expect(t.center.x).toBe(0);
    expect(t.center.z).toBe(-TABLE.depth / 2);
    expect(t.size.w).toBeGreaterThan(TABLE.width);
    expect(t.size.d).toBeGreaterThan(TABLE.depth);
    expect(t.size.w).toBeLessThanOrEqual(TABLE.width * 1.5);
    expect(t.size.d).toBeLessThanOrEqual(TABLE.depth * 1.5);
  });

  it("puts a small blob right under each leg, wider than the leg", () => {
    for (const l of legs) {
      const s = blob(`${l.name}_shadow`);
      expect([s.center.x, s.center.z]).toEqual([l.center.x, l.center.z]);
      expect(s.size.w).toBeGreaterThan(l.size.w);
      expect(s.size.d).toBeGreaterThan(l.size.d);
      expect(s.size.w).toBeLessThanOrEqual(l.size.w * 4);
    }
  });

  it("stays within the floor", () => {
    const fc = planeCorners(byName("floor"));
    const [x0, x1] = [Math.min(...fc.map((c) => c.x)), Math.max(...fc.map((c) => c.x))];
    const [z0, z1] = [Math.min(...fc.map((c) => c.z)), Math.max(...fc.map((c) => c.z))];
    for (const s of TABLE_SHADOWS) {
      expect(s.center.x - s.size.w / 2, s.name).toBeGreaterThanOrEqual(x0);
      expect(s.center.x + s.size.w / 2, s.name).toBeLessThanOrEqual(x1);
      expect(s.center.z - s.size.d / 2, s.name).toBeGreaterThanOrEqual(z0);
      expect(s.center.z + s.size.d / 2, s.name).toBeLessThanOrEqual(z1);
    }
  });

  it("is see-through, with the legs' blobs darker than the table's", () => {
    for (const s of TABLE_SHADOWS) {
      expect(s.alpha, s.name).toBeGreaterThan(0);
      expect(s.alpha, s.name).toBeLessThanOrEqual(0.6);
    }
    for (const l of legs) expect(blob(`${l.name}_shadow`).alpha).toBeGreaterThan(blob("table_shadow").alpha);
  });

  it("fades from full at the middle to nothing at the edge, smoothly", () => {
    expect(shadowFalloff(0)).toBe(1);
    expect(shadowFalloff(1)).toBe(0);
    expect(shadowFalloff(1.5)).toBe(0);
    let prev = 1;
    for (let r = 0.05; r <= 1; r += 0.05) {
      const f = shadowFalloff(r);
      expect(f).toBeLessThanOrEqual(prev);
      prev = f;
    }
  });

  it("is a black image whose alpha is the fade: opaque in the middle, clear at the corners", () => {
    const n = 32;
    const px = shadowPixels(n);
    expect(px.length).toBe(n * n * 4);
    for (let i = 0; i < n * n; i++) expect([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]).toEqual([0, 0, 0]);
    const a = (x: number, y: number) => px[(y * n + x) * 4 + 3];
    expect(a(0, 0)).toBe(0);
    expect(a(n - 1, n - 1)).toBe(0);
    expect(a(n / 2, n / 2)).toBeGreaterThan(240);
    expect(a(n / 2, 0)).toBeLessThan(a(n / 2, n / 4));
  });

  it("draws after the floor and before everything on the table", () => {
    expect(SHADOW_RENDER_ORDER).toBeGreaterThan(BACKDROP_RENDER_ORDER);
    expect(SHADOW_RENDER_ORDER).toBeLessThan(0);
  });

  it("has no names that clash with the objects, the fixtures, the cards or the table's pieces", () => {
    const taken = new Set<string>(
      [...OBJECT_IDS, ...Object.keys(FIXTURES), ...BACKDROP_PLANES.map((p) => p.name), ...TABLE_PIECES.map((p) => p.name)].map((s) => s.toLowerCase()),
    );
    for (const s of TABLE_SHADOWS) expect(taken.has(s.name.toLowerCase()), s.name).toBe(false);
  });
});

// The images at real size, by the numbers measured on the shipped images (the manifest's
// scale blocks; design/backdrop/build.sh makes them). The back wall is a view of a whole
// room: shown flat 40 cm behind the table at the wrong zoom, its counter came out a third of
// a real one, so the full-size table looked wrong in the room.
describe("the backdrop images, at real size", () => {
  type Scale = Record<string, number | number[] | string>;
  type Img = { name: string; size_cm: { w: number; h: number }; px: [number, number]; scale?: Scale; source: { derivation: string } };
  const manifest = JSON.parse(readFileSync(join(__dirname, "..", "..", "design", "backdrop", "manifest.json"), "utf8")) as { images: Img[] };
  const img = (n: string) => {
    const i = manifest.images.find((q) => q.name === n);
    if (!i?.scale) throw new Error(`no scale for ${n}`);
    return i as Img & { scale: Scale };
  };
  const FLOOR_Y = byName("floor").center.y;

  it("matches the manifest's card sizes", () => {
    for (const p of BACKDROP_PLANES) {
      const i = manifest.images.find((q) => q.name === p.name);
      expect(i?.size_cm, p.name).toEqual(p.size);
    }
  });

  it("stands the back wall's counter on the floor at a real counter's height", () => {
    const bw = img("back_wall");
    const plane = byName("back_wall");
    const bottom = plane.center.y - plane.size.h / 2;
    expect(bottom).toBe(FLOOR_Y); // the card's bottom row is the floor
    const cmAbove = (row: number) => ((bw.px[1] - row) * plane.size.h) / bw.px[1];
    const top = cmAbove((bw.scale.counter_top_px as number[])[1]);
    const feet = cmAbove((bw.scale.counter_feet_px as number[])[1]);
    // The manifest's numbers are what the pixels say.
    expect(top).toBeCloseTo(bw.scale.counter_top_cm_above_floor as number, 0);
    expect(feet).toBeCloseTo(bw.scale.counter_feet_cm_above_floor as number, 0);
    expect(top).toBeGreaterThanOrEqual(85);
    expect(top).toBeLessThanOrEqual(95);
    expect(Math.abs(feet)).toBeLessThanOrEqual(5);
  });

  it("was built with the flags the manifest records, so the measured numbers belong to the shipped image", () => {
    const build = readFileSync(join(__dirname, "..", "..", "design", "backdrop", "build.sh"), "utf8").replace(/\\\n\s*/g, " ");
    const flags = (line: string, names: string[]) => names.map((n) => (line.match(new RegExp(`${n} (\\S+)`)) ?? [])[1]);
    const bwLine = build.split("\n").find((l) => l.includes("raw/back_wall.jpg")) ?? "";
    const floorLine = build.split("\n").find((l) => l.includes("raw/floor.jpg")) ?? "";
    const RP = ["--yaw", "--zoom", "--dist-cm", "--eye-cm"];
    expect(flags(bwLine, RP)).toEqual(flags(img("back_wall").source.derivation, RP));
    expect(flags(bwLine, ["--zoom"])[0]).not.toBeUndefined();
    expect(flags(floorLine, ["--tex-cm", "--card"])).toEqual(flags(img("floor").source.derivation, ["--tex-cm", "--card"]));
  });

  it("lays the floor's planks at a real laminate's width", () => {
    const fl = img("floor");
    const w = ((fl.scale.plank_width_px as number) * fl.size_cm.w) / fl.px[0];
    expect(w).toBeCloseTo(fl.scale.plank_width_cm as number, 1);
    expect(w).toBeGreaterThanOrEqual(19);
    expect(w).toBeLessThanOrEqual(21);
  });
});
