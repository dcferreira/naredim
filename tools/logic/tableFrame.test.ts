import { describe, expect, it } from "vitest";
import {
  NEAR_EDGE_AHEAD_CM,
  TABLETOP_BELOW_EYE_CM,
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
