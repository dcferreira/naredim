// Table placement and the table frame (devpost/design.md §2).
//
// Engine-free: plain numbers, no Lens globals, so node tests can cover it.
// The scene's "Naredim" root is placed once at lens start with rootPose();
// its LOCAL frame is the design's table frame:
//   origin = centre of the table's near edge, at tabletop height
//   +x = right, y = up, and d (distance from the near edge, away from you) = -z.

export type V3 = { x: number; y: number; z: number };

export const NEAR_EDGE_AHEAD_CM = 50;
export const TABLETOP_BELOW_EYE_CM = 45;

// Root pose from the head (camera) position and its look direction.
// Only the yaw of the look direction counts: the table is level, whatever
// the head's pitch or roll. yawRad is a rotation about +Y that turns local -Z
// into the flattened look direction.
export function rootPose(cam: V3, look: V3): { position: V3; yawRad: number } {
  let fx = look.x;
  let fz = look.z;
  const len = Math.hypot(fx, fz);
  if (len < 1e-6) {
    // looking straight up or down: no usable yaw, use the world default
    fx = 0;
    fz = -1;
  } else {
    fx /= len;
    fz /= len;
  }
  return {
    position: {
      x: cam.x + fx * NEAR_EDGE_AHEAD_CM,
      y: cam.y - TABLETOP_BELOW_EYE_CM,
      z: cam.z + fz * NEAR_EDGE_AHEAD_CM,
    },
    yawRad: Math.atan2(-fx, -fz),
  };
}

// Table frame (x, d) at height y above the tabletop → root-local position.
export function tableToLocal(x: number, d: number, y: number): V3 {
  return { x, y, z: -d };
}

// Root-local position → table frame (height dropped).
export function localToTable(p: V3): { x: number; d: number } {
  return { x: p.x, d: p.z === 0 ? 0 : -p.z };
}

const FAR = 1e4; // cm: "as far as the heading goes", before the clip

// Where a held object rides (design.md §4): the eye ray through its manipulated
// position p meets the plane at `height` above the tabletop. All in root-local
// coordinates. A ray that never meets the plane in front of the eye (level, upward,
// or pointing back) goes as far as its heading allows. Seen from above, that point
// is kept on the table along the heading from the eye: past an edge it stops where
// the heading leaves the table; a heading that never crosses the table stops on the
// near edge, where it crosses that edge's line (or straight in front of the eye).
export function aimOnTable(eye: V3, p: V3, height: number, table: { width: number; depth: number }): V3 {
  const dx = p.x - eye.x;
  const dy = p.y - eye.y;
  const dz = p.z - eye.z;
  let x: number;
  let z: number;
  const t = dy < -1e-9 ? (height - eye.y) / dy : -1;
  if (t > 0) {
    x = eye.x + dx * t;
    z = eye.z + dz * t;
  } else {
    const len = Math.hypot(dx, dz);
    x = len < 1e-9 ? eye.x : eye.x + (dx / len) * FAR;
    z = len < 1e-9 ? -table.depth : eye.z + (dz / len) * FAR;
  }
  const half = table.width / 2;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  // Clip the segment eye -> (x, z) to the table rectangle (Liang-Barsky) and keep its far end.
  const ux = x - eye.x;
  const uz = z - eye.z;
  let s0 = 0;
  let s1 = 1;
  let inside = true;
  for (const [pp, qq] of [
    [-ux, eye.x + half],
    [ux, half - eye.x],
    [-uz, eye.z + table.depth],
    [uz, -eye.z],
  ]) {
    if (Math.abs(pp) < 1e-12) {
      if (qq < 0) inside = false;
    } else if (pp < 0) {
      s0 = Math.max(s0, qq / pp);
    } else {
      s1 = Math.min(s1, qq / pp);
    }
  }
  if (inside && s0 <= s1) {
    x = eye.x + ux * s1;
    z = eye.z + uz * s1;
  } else if (uz < -1e-9 && eye.z > 0) {
    // misses the table: where the heading crosses the near edge's line, on the table
    const k = -eye.z / uz;
    x = clamp(eye.x + ux * k, -half, half);
    z = 0;
  } else {
    x = clamp(eye.x, -half, half);
    z = 0;
  }
  return { x: clamp(x, -half, half), y: height, z: clamp(z, -table.depth, 0) };
}
