// The preview backdrop: a kitchen room of flat photo cards around the table, shown in the
// Lens Studio preview only (on Spectacles the real room is the backdrop). Engine-free, so
// node tests can check the geometry.
//
// Frame: the Naredim root's local frame (core/tableFrame.ts): origin at the centre of the
// table's near edge at tabletop height, +x right, y up, and the table spans z 0..-80.
// Sizes and poses are in cm. Each card is a unit quad facing +z (plus, for a card that runs on
// past its front edge, a second quad: cardMesh), scaled to w x h, pitched (about +x), then
// turned by yaw (about +y), and moved to its centre.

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
  // When set, the card runs on past its front edge to this z, its image mirrored there.
  extendToZ?: number;
};

// The room's front: the floor and the side walls run on past the start view to here, so a
// viewer who steps back (or up) to see the whole table sees floor and walls, not the void. Past
// each card's own front edge its image carries on mirrored: no new image and no seam.
export const ROOM_FRONT_Z = 300;

// A room 400 wide, 220 deep (z +100..-120, the floor and side walls running on to ROOM_FRONT_Z)
// and 270 high, its floor 75 cm below the tabletop. The
// back wall stands 40 cm behind the table's far edge (z -80), like a table set against a kitchen
// counter. Its photo is at real size near the middle (a counter about 85-90 cm tall standing on the
// floor; its wall runs a little aslant, so it reads a bit taller to the left: design/backdrop/
// manifest.json), so the start view shows the cabinet fronts above the far edge, and a step back
// shows the room.
// The back photo is a touch warmer and darker, so its own walls meet the plain side cards at
// the corners without a step in tone. The table is stained walnut, well below the light floor,
// so it reads as a piece of furniture rather than more floor.
export const BACKDROP_PLANES: BackdropPlane[] = [
  { name: "back_wall", file: "back_wall.jpg", size: { w: 400, h: 270 }, center: { x: 0, y: 60, z: -120 }, yawDeg: 0, pitchDeg: 0, tint: [0.94, 0.9, 0.86] },
  { name: "side_wall_left", file: "side_wall_left.jpg", size: { w: 220, h: 270 }, center: { x: -200, y: 60, z: -10 }, yawDeg: 90, pitchDeg: 0, tint: [1, 1, 1], extendToZ: ROOM_FRONT_Z },
  { name: "side_wall_right", file: "side_wall_right.jpg", size: { w: 220, h: 270 }, center: { x: 200, y: 60, z: -10 }, yawDeg: -90, pitchDeg: 0, tint: [1, 1, 1], extendToZ: ROOM_FRONT_Z },
  { name: "floor", file: "floor.jpg", size: { w: 400, h: 220 }, center: { x: 0, y: -75, z: -10 }, yawDeg: 0, pitchDeg: -90, tint: [0.88, 0.85, 0.82], extendToZ: ROOM_FRONT_Z },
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

// A contact shadow under the table, preview only: soft black see-through cards lying just
// above the floor, one under the whole table and a darker one under each leg. Drawn after the
// floor and before anything on the table. No shadows under the objects: their rings already
// sit them on the table, and on Spectacles nothing here exists.
export type ShadowCard = { name: string; size: { w: number; d: number }; center: V3; alpha: number };
const SHADOW_Y = -75 + 0.2;
export const TABLE_SHADOWS: ShadowCard[] = [
  { name: "table_shadow", size: { w: 150, d: 110 }, center: { x: 0, y: SHADOW_Y, z: -40 }, alpha: 0.35 },
  ...TABLE_PIECES.filter((p) => p.name.startsWith("table_leg_")).map((l) => ({
    name: `${l.name}_shadow`, size: { w: 18, d: 18 }, center: { x: l.center.x, y: SHADOW_Y + 0.1, z: l.center.z }, alpha: 0.5,
  })),
];
export const SHADOW_RENDER_ORDER = BACKDROP_RENDER_ORDER + 1;

/** The shadow's strength at r (0 at its middle, 1 at its edge): 1 there, easing out to 0. */
export function shadowFalloff(r: number): number {
  if (r >= 1) return 0;
  const k = 1 - r * r;
  return k * k;
}

/** An n x n RGBA image for the shadow cards: black, its alpha the falloff from the middle. */
export function shadowPixels(n: number): Uint8Array {
  const px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const r = Math.hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5) * 2;
      px[(y * n + x) * 4 + 3] = Math.round(255 * shadowFalloff(r));
    }
  }
  return px;
}

// The local axis (x or y of the unit quad) that runs toward +z, with its sign, for a card that
// extends; and how far past its edge it runs, in the card's own units.
function extension(p: BackdropPlane): { axis: 0 | 1; sign: number; length: number } | null {
  if (p.extendToZ === undefined) return null;
  for (const axis of [0, 1] as const) {
    const dir = rotate(p, axis === 0 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 });
    if (Math.abs(Math.abs(dir.z) - 1) > 1e-9) continue;
    const size = axis === 0 ? p.size.w : p.size.h;
    const front = p.center.z + size / 2;
    return { axis, sign: Math.sign(dir.z), length: (p.extendToZ - front) / size };
  }
  return null;
}

/**
 * The card's mesh in its unit space (scaled to w x h at run time): the unit quad, and for a card
 * that extends a second quad past its front edge whose uv mirrors the image back across that
 * edge. Interleaved position, normal, uv per corner.
 */
export function cardMesh(p: BackdropPlane): { vertices: number[]; indices: number[] } {
  const vertices: number[] = [];
  const indices: number[] = [];
  const quad = (corners: [number, number, number, number][]) => {
    const base = vertices.length / 8;
    for (const [x, y, u, v] of corners) vertices.push(x, y, 0, 0, 0, 1, u, v);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  quad([[-0.5, -0.5, 0, 0], [0.5, -0.5, 1, 0], [0.5, 0.5, 1, 1], [-0.5, 0.5, 0, 1]]);
  const e = extension(p);
  if (e) {
    // Along the extending axis: from the edge (s/2) out to s/2 + s*length; uv mirrors back.
    const edge = e.sign / 2;
    const out = edge + e.sign * e.length;
    const uvOut = edge + 0.5 - e.sign * e.length;
    // [along, across, uvAlong, uvAcross] in quad order, then mapped onto x/y.
    const pts: [number, number, number, number][] = [
      [edge, -0.5, edge + 0.5, 0],
      [out, -0.5, uvOut, 0],
      [out, 0.5, uvOut, 1],
      [edge, 0.5, edge + 0.5, 1],
    ];
    let corners = pts.map(([a, c, ua, uc]) => (e.axis === 0 ? [a, c, ua, uc] : [c, a, uc, ua]) as [number, number, number, number]);
    // Keep the winding facing +z: going along +x then +y is counter-clockwise.
    const [p0, p1, p2] = corners;
    if ((p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0]) < 0) corners = [corners[0], corners[3], corners[2], corners[1]];
    quad(corners);
  }
  return { vertices, indices };
}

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

/** The card's corners with its extension, if any: bottom-left, bottom-right, top-right, top-left. */
export function planeExtent(p: BackdropPlane): V3[] {
  const e = extension(p);
  if (!e) return planeCorners(p);
  const lo = [-0.5, -0.5];
  const hi = [0.5, 0.5];
  if (e.sign > 0) hi[e.axis] += e.length;
  else lo[e.axis] -= e.length;
  const at = (x: number, y: number): V3 => {
    const q = rotate(p, { x: x * p.size.w, y: y * p.size.h, z: 0 });
    return { x: p.center.x + q.x, y: p.center.y + q.y, z: p.center.z + q.z };
  };
  return [at(lo[0], lo[1]), at(hi[0], lo[1]), at(hi[0], hi[1]), at(lo[0], hi[1])];
}
