// The preview backdrop: a kitchen room of flat photo cards around the table, shown in the
// Lens Studio preview only (on Spectacles the real room is the backdrop). Engine-free, so
// node tests can check the geometry.
//
// Frame: the Naredim root's local frame (core/tableFrame.ts): origin at the centre of the
// table's near edge at tabletop height, +x right, y up, and the table spans z 0..-80.
// Sizes and poses are in cm. Each card is a unit quad facing +z, scaled to w x h, turned by
// yaw (about +y) and then pitch (about +x), and moved to its centre.

export type V3 = { x: number; y: number; z: number };

export type BackdropPlane = {
  name: string;
  file: string; // image under Assets/Backdrop/, replaced in place when the real one arrives
  size: { w: number; h: number };
  center: V3;
  yawDeg: number;
  pitchDeg: number;
  // Multiplies the photo (unlit, so this is the whole light match): 1 = as photographed.
  tint: [number, number, number];
};

// A room 400 wide, 220 deep (z +100..-120) and 270 high, its floor 75 cm below the tabletop. The
// back wall stands 40 cm behind the table's far edge (z -80), like a table set against a kitchen
// counter, so the start view shows its counter, cabinets and window above the far edge.
// The back photo is a touch warmer and darker, so its own walls meet the plain side cards at
// the corners without a step in tone. The table is stained walnut, well below the light floor,
// so it reads as a piece of furniture rather than more floor.
export const BACKDROP_PLANES: BackdropPlane[] = [
  { name: "back_wall", file: "back_wall.jpg", size: { w: 400, h: 270 }, center: { x: 0, y: 60, z: -120 }, yawDeg: 0, pitchDeg: 0, tint: [0.94, 0.9, 0.86] },
  { name: "side_wall_left", file: "side_wall_left.jpg", size: { w: 220, h: 270 }, center: { x: -200, y: 60, z: -10 }, yawDeg: 90, pitchDeg: 0, tint: [1, 1, 1] },
  { name: "side_wall_right", file: "side_wall_right.jpg", size: { w: 220, h: 270 }, center: { x: 200, y: 60, z: -10 }, yawDeg: -90, pitchDeg: 0, tint: [1, 1, 1] },
  { name: "floor", file: "floor.jpg", size: { w: 400, h: 220 }, center: { x: 0, y: -75, z: -10 }, yawDeg: 0, pitchDeg: -90, tint: [0.88, 0.85, 0.82] },
];

// The table itself gets a wood image in the preview: its material is swapped at run time,
// so the authored table (and the table on Spectacles) stays as it is.
export const TABLETOP = { object: "Table", file: "tabletop.jpg", tint: [0.62, 0.44, 0.3] as [number, number, number] };

// Under the 3 cm slab, also preview only: a 4 cm lip in the top's wood (so the top reads 7 cm
// thick), a recessed apron and four legs down to the floor, in a darker stain of the same wood,
// so the table stands as a piece of furniture apart from the floor. Boxes, no colliders.
export type TablePiece = { name: string; size: { w: number; h: number; d: number }; center: V3; tint: [number, number, number] };
const DARK: [number, number, number] = [0.42, 0.3, 0.22];
const LEG = { w: 6, h: 68, d: 6 };
export const TABLE_PIECES: TablePiece[] = [
  { name: "table_lip", size: { w: 120, h: 4, d: 80 }, center: { x: 0, y: -5, z: -40 }, tint: TABLETOP.tint },
  { name: "table_apron", size: { w: 108, h: 9, d: 68 }, center: { x: 0, y: -11.5, z: -40 }, tint: DARK },
  ...[[-54, -6], [54, -6], [-54, -74], [54, -74]].map(([x, z], i) => ({
    name: `table_leg_${i + 1}`, size: LEG, center: { x, y: -7 - LEG.h / 2, z }, tint: DARK,
  })),
];

// The authored slab's thickness, and the size the wood image spans: the whole tabletop.
export const TABLE_SLAB_CM = 3;
export const TABLE_WOOD_SCALE = { w: 120, d: 80 };

// A box (a unit cube scaled to w x h x d cm) with the wood image laid on every face at one
// scale: the image spans `wood` cm (by default the box's own top). For the table that is the
// tabletop, so the top shows the whole image and the 3 cm edges show a thin strip of it; the
// lip, apron and legs pass the tabletop's size too, so a 6 cm leg shows a 6 cm strip of grain
// instead of the image shrunk or tiled. Interleaved position, normal, uv per corner.
export function tableBoxMesh(
  size: { w: number; h: number; d: number },
  wood: { w: number; d: number } = size,
): { vertices: number[]; indices: number[] } {
  const cm = (a: V3) => Math.abs(a.x) * size.w + Math.abs(a.y) * size.h + Math.abs(a.z) * size.d;
  // Each face: its normal, then the box axes the image's u and v run along (u x v = normal).
  const faces: [V3, V3, V3][] = [
    [{ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }],
    [{ x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }],
    [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    [{ x: 0, y: 0, z: -1 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 1, z: 0 }],
    [{ x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }],
  ];
  const vertices: number[] = [];
  const indices: number[] = [];
  faces.forEach(([n, u, v], f) => {
    const du = cm(u) / wood.w;
    const dv = cm(v) / wood.d;
    for (const [s, t] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      vertices.push(
        n.x / 2 + u.x * s + v.x * t, n.y / 2 + u.y * s + v.y * t, n.z / 2 + u.z * s + v.z * t,
        n.x, n.y, n.z,
        (s + 0.5) * du, (t + 0.5) * dv,
      );
    }
    indices.push(f * 4, f * 4 + 1, f * 4 + 2, f * 4, f * 4 + 2, f * 4 + 3);
  });
  return { vertices, indices };
}

// Drawn before everything else: the wordmark and the rings do not write depth, so a card
// drawn after them would paint over them.
export const BACKDROP_RENDER_ORDER = -100;

// The card's rotation applied to a vector: yaw about +y after pitch about +x.
function rotate(p: BackdropPlane, v: V3): V3 {
  const a = (p.pitchDeg * Math.PI) / 180;
  const b = (p.yawDeg * Math.PI) / 180;
  const x1 = v.x;
  const y1 = v.y * Math.cos(a) - v.z * Math.sin(a);
  const z1 = v.y * Math.sin(a) + v.z * Math.cos(a);
  return { x: x1 * Math.cos(b) + z1 * Math.sin(b), y: y1, z: -x1 * Math.sin(b) + z1 * Math.cos(b) };
}

/** The way the card's picture faces. */
export function planeNormal(p: BackdropPlane): V3 {
  return rotate(p, { x: 0, y: 0, z: 1 });
}

/** The card's four corners: bottom-left, bottom-right, top-right, top-left of its picture. */
export function planeCorners(p: BackdropPlane): V3[] {
  const u = rotate(p, { x: p.size.w / 2, y: 0, z: 0 });
  const v = rotate(p, { x: 0, y: p.size.h / 2, z: 0 });
  const c = p.center;
  return [
    { x: c.x - u.x - v.x, y: c.y - u.y - v.y, z: c.z - u.z - v.z },
    { x: c.x + u.x - v.x, y: c.y + u.y - v.y, z: c.z + u.z - v.z },
    { x: c.x + u.x + v.x, y: c.y + u.y + v.y, z: c.z + u.z + v.z },
    { x: c.x - u.x + v.x, y: c.y - u.y + v.y, z: c.z - u.z + v.z },
  ];
}
