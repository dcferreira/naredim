// Engine-free geometry and cel colouring for the Naredim props (design system
// "Bean Buddies", design/naredim-ds). Plain TypeScript, no Lens API, so it is
// tested in tools/logic; lens/art/PropMeshes.ts turns the triangles into meshes.
//
// The cel look is baked: every face is flat (its own three vertices) and takes
// one colour from its object's palette by how much it faces a fixed light. The
// light and the eye are fixed in the table frame (the table is placed relative
// to the head at start and objects only slide), so baking is close to a shader.

export type V3 = { x: number; y: number; z: number };
export type RGB = { r: number; g: number; b: number };
export type Band = "light" | "mid" | "shadow" | "rim";
export type Part = "body" | "hole" | "accent";
export type Tri = { p: [V3, V3, V3]; n: V3; color: RGB; part: Part };
export type Palette = { light: string; mid: string; shadow: string; rim: string };

// ---- cel constants (design system "Toon ramp" recipe) -------------------------

// Light from the upper left and a little in front, in the table frame
// (x right, y up, z toward the eye).
export const LIGHT_DIR: V3 = normalize({ x: -0.55, y: 0.75, z: 0.37 });
// N·L at or above this is the light band; below BAND_SHADOW_BELOW is shadow.
export const BAND_LIGHT_AT = 0.55;
export const BAND_SHADOW_BELOW = 0.15;
// Rim: faces nearly edge-on to the eye (|N·E| under cos 70°) on the side away from the light.
export const RIM_MAX_FACING = Math.cos((70 * Math.PI) / 180);

const HOLE: RGB = { r: 0, g: 0, b: 0 }; // adds no light on the glasses: the room shows through

// ---- tokens (design/naredim-ds/project/tokens.json) --------------------------

export const PALETTES = {
  apple: { light: "#e8461a", mid: "#b8180e", shadow: "#8a0636", rim: "#ffa070" },
  leaf: { light: "#7ee650", mid: "#36b03a", shadow: "#1e7a3a", rim: "#c8ff9a" },
  cup: { light: "#2a86f2", mid: "#124ed0", shadow: "#2618a6", rim: "#7ec4ff" },
  spoon: { light: "#9e58f2", mid: "#7026ce", shadow: "#4c12ae", rim: "#d0a8ff" },
  plate: { light: "#eea412", mid: "#c87406", shadow: "#b03410", rim: "#ffd870" },
  bowl: { light: "#16be7c", mid: "#028e68", shadow: "#05688c", rim: "#7ef0bc" },
  bean: { light: "#ffbe3a", mid: "#ff8418", shadow: "#ee4a2c", rim: "#ffe6a0" },
  repeat: { light: "#3896f4", mid: "#1662d8", shadow: "#2424ae", rim: "#90d0ff" },
  slower: { light: "#48c43a", mid: "#18962e", shadow: "#086e70", rim: "#a6f090" },
  gear: { light: "#a46cf6", mid: "#7a3cdc", shadow: "#5220b8", rim: "#d6b8ff" },
} satisfies Record<string, Palette>;
export const PLATE_WELL = "#f6b820";

// ---- vector helpers ------------------------------------------------------------

export function normalize(v: V3): V3 {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}
const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const rotY = (v: V3, rad: number): V3 => ({
  x: v.x * Math.cos(rad) + v.z * Math.sin(rad),
  y: v.y,
  z: -v.x * Math.sin(rad) + v.z * Math.cos(rad),
});

export function hexToRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 };
}

// ---- cel band ------------------------------------------------------------------

// Which band a face with unit normal n takes, seen from direction toEye (unit,
// from the surface toward the eye), with light and eye in the same frame.
export function bandFor(n: V3, toEye: V3, light: V3 = LIGHT_DIR): Band {
  const nl = dot(n, light);
  const ne = dot(n, toEye);
  if (ne >= 0 && ne < RIM_MAX_FACING && nl < BAND_SHADOW_BELOW) return "rim";
  if (nl >= BAND_LIGHT_AT) return "light";
  if (nl >= BAND_SHADOW_BELOW) return "mid";
  return "shadow";
}

// ---- geometry ------------------------------------------------------------------

// cn: the normal the band is picked from (shared by the two triangles of a quad,
// so facets colour cleanly instead of in a zigzag).
type RawTri = { p: [V3, V3, V3]; n: V3; cn?: V3 };

// A triangle wound counter-clockwise seen from `outward` (Lens culls back faces),
// or null when degenerate.
function tri(a: V3, b: V3, c: V3, outward: V3): RawTri | null {
  let n = cross(sub(b, a), sub(c, a));
  const l = Math.hypot(n.x, n.y, n.z);
  if (l < 1e-9) return null;
  n = { x: n.x / l, y: n.y / l, z: n.z / l };
  if (dot(n, outward) < 0) return { p: [a, c, b], n: { x: -n.x, y: -n.y, z: -n.z } };
  return { p: [a, b, c], n };
}

// Revolve a profile of [radius, y] points (bottom to top) around +y. `inward`
// flips the faces to face the axis (inner walls). Each face's outward direction
// comes from the profile itself: walking the profile bottom to top around the
// outside, a segment (dr, dy) faces (dy, -dr) in the (radius, height) plane, which
// is right for walls, floors, tops and slopes alike (inward flips it).
export function lathe(profile: Array<[number, number]>, segments: number, inward = false): RawTri[] {
  const out: RawTri[] = [];
  const at = (r: number, y: number, k: number): V3 => {
    const a = (k / segments) * 2 * Math.PI;
    return { x: r * Math.cos(a), y, z: r * Math.sin(a) };
  };
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i];
    const [r1, y1] = profile[i + 1];
    for (let k = 0; k < segments; k++) {
      const a = at(r0, y0, k);
      const b = at(r0, y0, k + 1);
      const c = at(r1, y1, k + 1);
      const d = at(r1, y1, k);
      const centre = { x: (a.x + b.x + c.x + d.x) / 4, y: (a.y + b.y + c.y + d.y) / 4, z: (a.z + b.z + c.z + d.z) / 4 };
      const ang = ((k + 0.5) / segments) * 2 * Math.PI;
      const nr = y1 - y0; // radial part of the profile normal
      const ny = -(r1 - r0); // vertical part
      const sgn = inward ? -1 : 1;
      const ref = { x: sgn * nr * Math.cos(ang), y: sgn * ny, z: sgn * nr * Math.sin(ang) };
      const quad = [tri(a, b, c, ref), tri(a, c, d, ref)].filter((t): t is RawTri => t !== null);
      let qn = { x: 0, y: 0, z: 0 };
      for (const t of quad) qn = { x: qn.x + t.n.x, y: qn.y + t.n.y, z: qn.z + t.n.z };
      const cn = normalize(qn);
      for (const t of quad) out.push({ ...t, cn });
    }
  }
  return out;
}

function transform(tris: RawTri[], f: (v: V3) => V3, fn: (n: V3) => V3): RawTri[] {
  return tris.map((t) => ({
    p: [f(t.p[0]), f(t.p[1]), f(t.p[2])] as [V3, V3, V3],
    n: normalize(fn(t.n)),
    cn: t.cn ? normalize(fn(t.cn)) : undefined,
  }));
}

// Scale by s then translate by o (normals use the inverse-transpose of the scale).
function place(tris: RawTri[], s: V3, o: V3): RawTri[] {
  return transform(
    tris,
    (v) => ({ x: v.x * s.x + o.x, y: v.y * s.y + o.y, z: v.z * s.z + o.z }),
    (n) => ({ x: n.x / s.x, y: n.y / s.y, z: n.z / s.z }),
  );
}

function rotYTris(tris: RawTri[], rad: number): RawTri[] {
  return transform(tris, (v) => rotY(v, rad), (n) => rotY(n, rad));
}

// Sweep a circle of `radius` along a path (no end caps): icons, handles.
export function tube(path: V3[], radius: number, sides: number): RawTri[] {
  const rings: V3[][] = [];
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(path.length - 1, i + 1)];
    const t = normalize(sub(b, a));
    const ref = Math.abs(t.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    const u = normalize(cross(t, ref));
    const v = cross(t, u);
    const ring: V3[] = [];
    for (let k = 0; k < sides; k++) {
      const ang = (k / sides) * 2 * Math.PI;
      ring.push({
        x: path[i].x + radius * (Math.cos(ang) * u.x + Math.sin(ang) * v.x),
        y: path[i].y + radius * (Math.cos(ang) * u.y + Math.sin(ang) * v.y),
        z: path[i].z + radius * (Math.cos(ang) * u.z + Math.sin(ang) * v.z),
      });
    }
    rings.push(ring);
  }
  const out: RawTri[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const mid = { x: (path[i].x + path[i + 1].x) / 2, y: (path[i].y + path[i + 1].y) / 2, z: (path[i].z + path[i + 1].z) / 2 };
    for (let k = 0; k < sides; k++) {
      const p00 = rings[i][k];
      const p01 = rings[i][(k + 1) % sides];
      const p10 = rings[i + 1][k];
      const p11 = rings[i + 1][(k + 1) % sides];
      const c = { x: (p00.x + p11.x) / 2, y: (p00.y + p11.y) / 2, z: (p00.z + p11.z) / 2 };
      const ref = sub(c, mid);
      const quad = [tri(p00, p01, p11, ref), tri(p00, p11, p10, ref)].filter((q): q is RawTri => q !== null);
      const cn = normalize(ref);
      for (const q of quad) out.push({ ...q, cn });
    }
  }
  return out;
}

// A path around a circle of radius r in the xz plane, from angle a0 to a1 (radians).
function arc(r: number, a0: number, a1: number, steps: number, rOut = r): V3[] {
  const pts: V3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = a0 + (a1 - a0) * t;
    const rr = r + (rOut - r) * t;
    pts.push({ x: rr * Math.cos(a), y: 0, z: rr * Math.sin(a) });
  }
  return pts;
}

// An icon stroke lying on a puck's top face: a round tube flattened to a thin raised line.
function iconStroke(path: V3[], width: number, top: number): RawTri[] {
  return place(tube(path, width / 2, 10), { x: 1, y: 0.25, z: 1 }, { x: 0, y: top + 0.03, z: 0 });
}

function rotZ(tris: RawTri[], rad: number): RawTri[] {
  const r = (v: V3): V3 => ({ x: v.x * Math.cos(rad) - v.y * Math.sin(rad), y: v.x * Math.sin(rad) + v.y * Math.cos(rad), z: v.z });
  return transform(tris, r, r);
}

// A unit sphere as a lathe (radius 1), `rings` latitude steps.
function sphere(rings: number, segments: number): RawTri[] {
  const prof: Array<[number, number]> = [];
  for (let i = 0; i <= rings; i++) {
    const phi = -Math.PI / 2 + (i / rings) * Math.PI;
    prof.push([Math.cos(phi), Math.sin(phi)]);
  }
  prof[0][0] = 0;
  prof[rings][0] = 0;
  return lathe(prof, segments);
}

// An axis-aligned box centred at o with half sizes h, per-face flat.
function box(h: V3, o: V3): RawTri[] {
  const out: RawTri[] = [];
  const faces: Array<[V3, V3, V3]> = [
    [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }],
    [{ x: -1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }],
    [{ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }],
    [{ x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }],
    [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    [{ x: 0, y: 0, z: -1 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
  ];
  for (const [n, u, v] of faces) {
    const c = { x: o.x + n.x * h.x, y: o.y + n.y * h.y, z: o.z + n.z * h.z };
    const hu = { x: u.x * h.x, y: u.y * h.y, z: u.z * h.z };
    const hv = { x: v.x * h.x, y: v.y * h.y, z: v.z * h.z };
    const p = (su: number, sv: number): V3 => ({ x: c.x + su * hu.x + sv * hv.x, y: c.y + su * hu.y + sv * hv.y, z: c.z + su * hu.z + sv * hv.z });
    for (const t of [tri(p(-1, -1), p(1, -1), p(1, 1), n), tri(p(-1, -1), p(1, 1), p(-1, 1), n)]) if (t) out.push(t);
  }
  return out;
}

export function bounds(tris: Array<{ p: [V3, V3, V3] }>): { min: V3; max: V3 } {
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const t of tris)
    for (const v of t.p) {
      min.x = Math.min(min.x, v.x);
      min.y = Math.min(min.y, v.y);
      min.z = Math.min(min.z, v.z);
      max.x = Math.max(max.x, v.x);
      max.y = Math.max(max.y, v.y);
      max.z = Math.max(max.z, v.z);
    }
  return { min, max };
}

// ---- the props -----------------------------------------------------------------
// Every prop is centred on its own origin (y from -h/2 to +h/2): the scene keeps
// each object's rest height, which was set for centred proxies.

// flatWhere: faces of this piece painted one flat colour (`flat`) instead of banded.
type Piece = { tris: RawTri[]; part: Part; palette?: Palette; flat?: string; flatWhere?: (t: RawTri) => boolean };

const SEG = 64; // fine enough that band edges on round props read as curves, not stairs

function applePieces(): Piece[] {
  const prof: Array<[number, number]> = [];
  const rings = 26;
  for (let i = 0; i <= rings; i++) {
    const phi = -Math.PI / 2 + (i / rings) * Math.PI;
    let r = 4 * Math.cos(phi) * (1 - 0.06 * Math.sin(phi)); // a touch wider above the middle
    let y = 3.8 * Math.sin(phi);
    // Dimples at the top and bottom.
    if (i === rings) y -= 0.7;
    if (i === rings - 1) y -= 0.25;
    if (i === 0) y += 0.35;
    if (i === 0 || i === rings) r = 0;
    prof.push([r, y]);
  }
  const body = lathe(prof, SEG);
  // Re-centre to the design's 8 cm height (the dimples shortened it).
  const b = bounds(body);
  const scaleY = 8 / (b.max.y - b.min.y);
  const shift = -(b.max.y + b.min.y) / 2;
  const bodyC = place(body, { x: 1, y: scaleY, z: 1 }, { x: 0, y: shift * scaleY, z: 0 });
  const top = bounds(bodyC).max.y;
  const stem = place(lathe([[0, 0], [0.28, 0], [0.22, 1.4], [0, 1.4]], 8), { x: 1, y: 1, z: 1 }, { x: 0, y: top - 0.9, z: 0 });
  const leaf = rotZ(place(sphere(4, 8), { x: 1.6, y: 0.25, z: 0.8 }, { x: 0, y: 0, z: 0 }), -0.5);
  return [
    { tris: bodyC, part: "body", palette: PALETTES.apple },
    { tris: stem, part: "accent", palette: PALETTES.leaf },
    { tris: place(leaf, { x: 1, y: 1, z: 1 }, { x: 1.4, y: top - 0.1, z: 0 }), part: "accent", palette: PALETTES.leaf },
  ];
}

function cupPieces(): Piece[] {
  const outer = lathe(
    [
      [0, -4.5],
      [3.1, -4.5],
      [3.5, -4.0],
      [3.5, 4.1],
      [3.25, 4.5],
      [2.85, 4.5], // the lip, facing up
    ],
    SEG,
  );
  const inner = lathe(
    [
      [0, -3.6],
      [2.85, -3.6],
      [2.85, 4.5],
    ],
    SEG,
    true,
  );
  // Handle: a half torus on -x, as a ring of short cylinders.
  const handle: RawTri[] = [];
  const R = 2.0;
  const steps = 8;
  for (let i = 0; i < steps; i++) {
    const a0 = -Math.PI / 2 + (i / steps) * Math.PI;
    const a1 = -Math.PI / 2 + ((i + 1) / steps) * Math.PI;
    // On -x: toward the table's centre line, as the cup stands near the right edge of the view.
    const c0 = { x: -(3.3 + R * Math.cos(a0)), y: 0.4 + R * Math.sin(a0), z: 0 };
    const c1 = { x: -(3.3 + R * Math.cos(a1)), y: 0.4 + R * Math.sin(a1), z: 0 };
    const ring = (c: V3, a: number, k: number): V3 => {
      const t = (k / 8) * 2 * Math.PI;
      const rr = 0.55;
      // circle in the plane spanned by the torus radial direction and z
      return { x: c.x - rr * Math.cos(t) * Math.cos(a), y: c.y + rr * Math.cos(t) * Math.sin(a), z: rr * Math.sin(t) };
    };
    for (let k = 0; k < 8; k++) {
      const p00 = ring(c0, a0, k);
      const p01 = ring(c0, a0, k + 1);
      const p10 = ring(c1, a1, k);
      const p11 = ring(c1, a1, k + 1);
      const mid = { x: (c0.x + c1.x) / 2, y: (c0.y + c1.y) / 2, z: 0 };
      const centre = { x: (p00.x + p11.x) / 2, y: (p00.y + p11.y) / 2, z: (p00.z + p11.z) / 2 };
      const ref = sub(centre, mid);
      for (const t of [tri(p00, p01, p11, ref), tri(p00, p11, p10, ref)]) if (t) handle.push(t);
    }
  }
  return [
    { tris: outer, part: "body", palette: PALETTES.cup },
    { tris: inner, part: "hole" },
    { tris: handle, part: "accent", palette: PALETTES.cup },
  ];
}

function platePieces(): Piece[] {
  const rim = lathe(
    [
      [0, -0.75],
      [12.0, -0.75],
      [13.0, -0.2],
      [13.0, 0.35],
      [12.4, 0.75],
      [11.3, 0.55],
      [10.6, 0.3],
      [0, 0.3], // the well
    ],
    36,
  );
  const inWell = (t: RawTri) => t.n.y > 0.99 && t.p.every((v) => v.y > 0.29 && v.y < 0.31);
  return [{ tris: rim, part: "body", palette: PALETTES.plate, flat: PLATE_WELL, flatWhere: inWell }];
}

function bowlPieces(): Piece[] {
  const outer = lathe(
    [
      [0, -3],
      [4.6, -3],
      [6.6, -2.0],
      [7.4, -0.2],
      [7.5, 2.6],
      [7.2, 3],
      [6.6, 3], // the lip, facing up
    ],
    32,
  );
  const inner = lathe(
    [
      [0, -2.1],
      [5.2, -1.6],
      [6.5, 0.6],
      [6.6, 3],
    ],
    32,
    true,
  );
  return [
    { tris: outer, part: "body", palette: PALETTES.bowl },
    { tris: inner, part: "hole" },
  ];
}

function spoonPieces(): Piece[] {
  // Long axis on local x, like the old 18 x 1 x 3.5 proxy. Handle then bowl.
  const handle = box({ x: 5.6, y: 0.3, z: 0.7 }, { x: -3.4, y: -0.2, z: 0 });
  const neck = box({ x: 0.9, y: 0.25, z: 0.45 }, { x: 2.9, y: -0.2, z: 0 });
  // 1 cm thick overall, centred: the scene rests the spoon at 0.5 cm.
  const bowl = place(sphere(6, 16), { x: 3.1, y: 0.5, z: 2.2 }, { x: 5.9, y: 0, z: 0 });
  return [
    { tris: handle, part: "body", palette: PALETTES.spoon },
    { tris: neck, part: "body", palette: PALETTES.spoon },
    { tris: bowl, part: "body", palette: PALETTES.spoon },
  ];
}

function beanPieces(): Piece[] {
  // A pebble 5 wide, 4 tall, 4 deep, a little fuller at the bottom.
  const prof: Array<[number, number]> = [];
  const rings = 24;
  for (let i = 0; i <= rings; i++) {
    const phi = -Math.PI / 2 + (i / rings) * Math.PI;
    const r = i === 0 || i === rings ? 0 : Math.cos(phi) * (1 + 0.08 * -Math.sin(phi));
    prof.push([r, Math.sin(phi)]);
  }
  const unit = lathe(prof, 56);
  const b = bounds(unit);
  const body = place(unit, { x: 5 / (b.max.x - b.min.x), y: 4 / (b.max.y - b.min.y), z: 4 / (b.max.z - b.min.z) }, { x: 0, y: 0, z: 0 });
  return [{ tris: body, part: "body", palette: PALETTES.bean }];
}

// ---- the pucks (Repeat, Slower, gear, Restart): icons are raised black strokes on top ----

const PUCK_TOP = 0.75;

function puckDisc(radius: number): RawTri[] {
  return lathe(
    [
      [0, -0.75],
      [radius - 0.4, -0.75],
      [radius, -0.35],
      [radius, 0.35],
      [radius - 0.4, 0.75],
      [0, 0.75],
    ],
    SEG,
  );
}

// The Repeat arc: about 274 degrees, leaving room for the arrowhead in the gap.
export const REPEAT_ARC_START = Math.PI / 2 + 0.75;
export const REPEAT_ARC_END = Math.PI / 2 + 2 * Math.PI - 0.75;

// A flat convex polygon (counter-clockwise seen from above, in x/z) extruded from y0 to y1.
export function prism(poly: Array<{ x: number; z: number }>, y0: number, y1: number): RawTri[] {
  const out: RawTri[] = [];
  const cx = poly.reduce((a, p) => a + p.x, 0) / poly.length;
  const cz = poly.reduce((a, p) => a + p.z, 0) / poly.length;
  const at = (p: { x: number; z: number }, y: number): V3 => ({ x: p.x, y, z: p.z });
  for (let i = 1; i < poly.length - 1; i++) {
    for (const t of [
      tri(at(poly[0], y1), at(poly[i], y1), at(poly[i + 1], y1), { x: 0, y: 1, z: 0 }),
      tri(at(poly[0], y0), at(poly[i], y0), at(poly[i + 1], y0), { x: 0, y: -1, z: 0 }),
    ])
      if (t) out.push(t);
  }
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ref = { x: (a.x + b.x) / 2 - cx, y: 0, z: (a.z + b.z) / 2 - cz };
    for (const t of [tri(at(a, y0), at(b, y0), at(b, y1), ref), tri(at(a, y0), at(b, y1), at(a, y1), ref)]) if (t) out.push(t);
  }
  return out;
}

function repeatPieces(): Piece[] {
  // A circular arrow: an open arc and an arrowhead at its end, pointing on along the arc.
  const r = 2;
  const stroke = iconStroke(arc(r, REPEAT_ARC_START, REPEAT_ARC_END, 30), 0.8, PUCK_TOP);
  const a = REPEAT_ARC_END;
  const end = { x: r * Math.cos(a), z: r * Math.sin(a) };
  const out = { x: Math.cos(a), z: Math.sin(a) }; // radial
  const on = { x: -Math.sin(a), z: Math.cos(a) }; // direction of travel
  const head = prism(
    [
      { x: end.x + out.x * 0.8, z: end.z + out.z * 0.8 },
      { x: end.x + on.x * 1.3, z: end.z + on.z * 1.3 },
      { x: end.x - out.x * 0.8, z: end.z - out.z * 0.8 },
    ],
    PUCK_TOP - 0.02,
    PUCK_TOP + 0.13, // as high as the flattened strokes
  );
  return [
    { tris: puckDisc(4), part: "body", palette: PALETTES.repeat },
    { tris: [...stroke, ...head], part: "hole" },
  ];
}

function slowerPieces(): Piece[] {
  // A snail: a shell spiral and a short foot line under it.
  const shell = iconStroke(arc(0.35, 0, Math.PI * 3.2, 48, 1.9), 0.55, PUCK_TOP);
  const foot = iconStroke(
    [
      { x: -2.6, y: 0, z: 1.9 },
      { x: 2.8, y: 0, z: 1.9 },
    ],
    0.55,
    PUCK_TOP,
  );
  return [
    { tris: puckDisc(4), part: "body", palette: PALETTES.slower },
    { tris: [...place(shell, { x: 1, y: 1, z: 1 }, { x: 0, y: 0, z: -0.3 }), ...foot], part: "hole" },
  ];
}

function gearPieces(): Piece[] {
  // A toothed disc 5 cm across with a round hole in the middle.
  const teeth: RawTri[] = [];
  for (let i = 0; i < 8; i++) teeth.push(...rotYTris(box({ x: 0.3, y: 0.55, z: 0.4 }, { x: 2.2, y: 0, z: 0 }), (i / 8) * 2 * Math.PI));
  const hole = lathe(
    [
      [0.95, PUCK_TOP + 0.06], // high enough above the top face not to z-fight at arm's length
      [0, PUCK_TOP + 0.06],
    ],
    SEG,
  );
  return [
    { tris: [...puckDisc(2.1), ...teeth], part: "body", palette: PALETTES.gear },
    { tris: hole, part: "hole" },
  ];
}

function restartPieces(): Piece[] {
  // Play again: a solid triangle pointing right, on a gold puck (the bean's tokens), so it
  // never reads as Repeat's blue circular arrow.
  const play = prism(
    [
      { x: -1.05, z: -1.6 },
      { x: 2.05, z: 0 },
      { x: -1.05, z: 1.6 },
    ],
    PUCK_TOP - 0.02,
    PUCK_TOP + 0.13,
  );
  return [
    { tris: puckDisc(4), part: "body", palette: PALETTES.bean },
    { tris: play, part: "hole" },
  ];
}

// A unit black sphere: the bean's dot eyes and mouth, scaled and placed in the scene.
export function buildFeature(): Tri[] {
  return sphere(8, 16).map((t) => ({ p: t.p, n: t.n, color: HOLE, part: "hole" as Part }));
}

export const OBJECT_SPECS = {
  apple: { pieces: applePieces, palette: PALETTES.apple },
  cup: { pieces: cupPieces, palette: PALETTES.cup },
  plate: { pieces: platePieces, palette: PALETTES.plate },
  bowl: { pieces: bowlPieces, palette: PALETTES.bowl },
  spoon: { pieces: spoonPieces, palette: PALETTES.spoon },
  bean: { pieces: beanPieces, palette: PALETTES.bean },
  repeat: { pieces: repeatPieces, palette: PALETTES.repeat },
  slower: { pieces: slowerPieces, palette: PALETTES.slower },
  gear: { pieces: gearPieces, palette: PALETTES.gear },
  restart: { pieces: restartPieces, palette: PALETTES.bean },
};
export type PropId = keyof typeof OBJECT_SPECS;

// Build a prop's coloured triangles. toEye: unit direction from the prop toward
// the eye, in the table frame. yawDeg: the prop's home yaw (light and eye are
// turned into its own frame so the bands stay right after it is rotated).
export function buildObject(id: PropId, toEye: V3, yawDeg = 0): Tri[] {
  const yaw = (yawDeg * Math.PI) / 180;
  const light = normalize(rotY(LIGHT_DIR, -yaw));
  const eye = normalize(rotY(toEye, -yaw));
  const out: Tri[] = [];
  for (const piece of OBJECT_SPECS[id].pieces()) {
    for (const t of piece.tris) {
      let color: RGB;
      if (piece.part === "hole") color = HOLE;
      else if (piece.flat && (!piece.flatWhere || piece.flatWhere(t))) color = hexToRgb(piece.flat);
      else color = hexToRgb((piece.palette as Palette)[bandFor(t.cn ?? t.n, eye, light)]);
      out.push({ p: t.p, n: t.n, color, part: piece.part });
    }
  }
  return out;
}

// One frame of a fade from `alpha` toward `target` (0 or 1): up at 1/fadeIn per second, down
// at 1/fadeOut per second, and still once it gets there.
export function fadeStep(alpha: number, target: number, dt: number, fadeIn: number, fadeOut: number): number {
  if (target > alpha) return Math.min(target, alpha + dt / fadeIn);
  if (target < alpha) return Math.max(target, alpha - dt / fadeOut);
  return alpha;
}
