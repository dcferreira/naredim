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
