import { describe, expect, it } from "vitest";
import {
  NEAR_EDGE_AHEAD_CM,
  TABLETOP_BELOW_EYE_CM,
  aimOnTable,
  localToTable,
  rootPose,
  tableToLocal,
} from "../../Assets/Scripts/core/tableFrame";

const close = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => {
  expect(a.x).toBeCloseTo(b.x, 6);
  expect(a.y).toBeCloseTo(b.y, 6);
  expect(a.z).toBeCloseTo(b.z, 6);
};

describe("table frame (design.md §2 placement)", () => {
  it("uses the design's distances: near edge 50 cm ahead (fits the device view), top 45 cm below the eye", () => {
    expect(NEAR_EDGE_AHEAD_CM).toBe(50);
    expect(TABLETOP_BELOW_EYE_CM).toBe(45);
  });

  it("camera at the origin looking down -Z puts the root at (0, -45, -50), yaw 0", () => {
    const p = rootPose({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 });
    close(p.position, { x: 0, y: -45, z: -50 });
    expect(p.yawRad).toBeCloseTo(0, 6);
  });

  it("ignores head pitch: looking down at the table gives the same pose", () => {
    const s = Math.sin((30 * Math.PI) / 180);
    const c = Math.cos((30 * Math.PI) / 180);
    const p = rootPose({ x: 0, y: 0, z: 0 }, { x: 0, y: -s, z: -c });
    close(p.position, { x: 0, y: -45, z: -50 });
    expect(p.yawRad).toBeCloseTo(0, 6);
  });

  it("follows head yaw and position: facing -X from (10, 5, 3)", () => {
    const p = rootPose({ x: 10, y: 5, z: 3 }, { x: -1, y: 0, z: 0 });
    close(p.position, { x: -40, y: -40, z: 3 });
    // rotating local -Z by +90 deg about +Y gives world -X
    expect(p.yawRad).toBeCloseTo(Math.PI / 2, 6);
  });

  it("falls back to -Z when the look direction is straight down", () => {
    const p = rootPose({ x: 1, y: 2, z: 3 }, { x: 0, y: -1, z: 0 });
    close(p.position, { x: 1, y: -43, z: -47 });
    expect(p.yawRad).toBeCloseTo(0, 6);
  });

  it("table (x, d) maps to root-local (x, y, -d) and back", () => {
    close(tableToLocal(-21, 27, 4), { x: -21, y: 4, z: -27 });
    expect(localToTable({ x: 24.5, y: 3, z: -29 })).toEqual({ x: 24.5, d: 29 });
    const back = localToTable(tableToLocal(7.25, 13.5, 0));
    expect(back.x).toBeCloseTo(7.25, 9);
    expect(back.d).toBeCloseTo(13.5, 9);
  });
});

describe("aimOnTable: a held object rides the tabletop under the eye ray", () => {
  const eye = { x: 0, y: 45, z: 50 }; // the camera in the table frame (root-local)
  const T = { width: 120, depth: 80 };

  it("puts the object where the eye ray through it meets the lift plane", () => {
    // a point floating above the table, 70% of the way along the eye ray to (10, 3, -40)
    const target = { x: 10, y: 3, z: -40 };
    const f = 0.7;
    const p = { x: eye.x + (target.x - eye.x) * f, y: eye.y + (target.y - eye.y) * f, z: eye.z + (target.z - eye.z) * f };
    close(aimOnTable(eye, p, 3, T), target);
  });

  it("lifts a point aimed below the tabletop back onto it, along the same ray", () => {
    const p = { x: 0, y: -11, z: -20 };
    const a = aimOnTable(eye, p, 2.5, T);
    expect(a.y).toBeCloseTo(2.5, 6);
    // still on the line eye→p
    const t = (2.5 - eye.y) / (p.y - eye.y);
    close(a, { x: eye.x + (p.x - eye.x) * t, y: 2.5, z: eye.z + (p.z - eye.z) * t });
  });

  it("reaches the far side: a point whose ray hits past d 52 lands there", () => {
    const p = { x: -15, y: 20, z: -20 }; // ray dips gently: meets the plane at d 69
    const a = aimOnTable(eye, p, 2.5, T);
    expect(-a.z).toBeGreaterThan(52);
  });

  it("clamps to the table rectangle", () => {
    const a = aimOnTable(eye, { x: 400, y: -100, z: -60 }, 2.5, T);
    expect(a.x).toBeCloseTo(60, 6);
    const b = aimOnTable(eye, { x: 0, y: -5, z: 49 }, 2.5, T); // hits in front of the near edge
    expect(b.z).toBeCloseTo(0, 6);
    const c = aimOnTable(eye, { x: 0, y: 2.6, z: -3000 }, 2.5, T); // hits past the far edge
    expect(c.z).toBeCloseTo(-80, 6);
  });

  it("a ray at or above the horizon goes to the far edge along its heading", () => {
    const a = aimOnTable(eye, { x: 0, y: 60, z: -10 }, 2.5, T);
    expect(a.z).toBeCloseTo(-80, 6);
    expect(a.y).toBeCloseTo(2.5, 6);
    // level, heading 5 : 1000 to the right: where that heading leaves the table, x 5 * 130 / 1000
    const b = aimOnTable(eye, { x: 5, y: 45, z: 50 - 1000 }, 2.5, T);
    expect(b.z).toBeCloseTo(-80, 6);
    expect(b.x).toBeCloseTo(0.65, 6);
  });

  it("a hint of sideways heading past the far edge stays near the middle, not a far corner", () => {
    // just above level, 0.3° either side of straight ahead: both land near x 0 on the far edge
    const yaw = (0.3 * Math.PI) / 180;
    for (const s of [1, -1]) {
      const a = aimOnTable(eye, { x: s * Math.sin(yaw), y: 45.01, z: 50 - Math.cos(yaw) }, 2.5, T);
      expect(a.z).toBeCloseTo(-80, 6);
      expect(Math.abs(a.x)).toBeLessThan(1);
    }
  });

  it("a ray meeting the plane past the far edge lands where its heading crosses the far edge", () => {
    // meets the plane at (42.5, -800): the heading crosses d 80 at x 42.5 * 130 / 850 = 6.5
    const a = aimOnTable(eye, { x: 5, y: 40, z: -50 }, 2.5, T);
    expect(a.z).toBeCloseTo(-80, 6);
    expect(a.x).toBeCloseTo(6.5, 6);
  });

  it("a heading that misses the table goes to the nearest point of the near edge it passes", () => {
    // mostly right and slightly away: crosses the near edge's line at x 150, outside the table
    const c = aimOnTable(eye, { x: 30, y: 46, z: 40 }, 2.5, T);
    expect(c.x).toBeCloseTo(60, 6);
    expect(c.z).toBeCloseTo(0, 6);
  });

  it("a ray meeting the plane in front of the near edge lands on the near edge along its heading", () => {
    // meets the plane at (40, 15): the heading (40, -35) crosses the near edge at x 40 * 50 / 35
    const a = aimOnTable(eye, { x: 20, y: 23.75, z: 32.5 }, 2.5, T);
    expect(a.z).toBeCloseTo(0, 6);
    expect(a.x).toBeCloseTo((40 * 50) / 35, 6);
  });

  it("a ray whose plane hit is behind the eye (pointing back and up) goes along its heading, clamped", () => {
    // heading back towards the learner, upwards: the plane is only met behind the ray origin
    const a = aimOnTable(eye, { x: 10, y: 50, z: 60 }, 2.5, T);
    expect(a.y).toBeCloseTo(2.5, 6);
    expect(a.z).toBeCloseTo(0, 6); // heading is +z (towards the learner): the near edge
    expect(Math.abs(a.x)).toBeLessThanOrEqual(60);
  });
});
