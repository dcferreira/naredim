// Drop resolver: does a release finish the current step, and where does the object rest?
// Pure function of the step, the released object, the release point and the
// current object positions (design.md §4).

import {
  DROP_RULES,
  FIXTURES,
  FIXTURE_R,
  FOOTPRINT_R,
  GIVE_RADIUS,
  RELATION_ZONE,
  RING_MARGIN,
  TABLE,
  visibleHalfWidth,
} from "./layout";
import type { ContainerId, Pos } from "./layout";
import type { ObjectId, Rel, Step } from "./orders";

export type Placement = { x: number; d: number; tiltDeg?: number };
export type DropResult =
  | { result: "right"; place: Placement }
  | { result: "wrong"; place: Placement }
  | { result: "offTable" };

export function isOnTable(x: number, d: number): boolean {
  return Math.abs(x) <= TABLE.width / 2 && d >= 0 && d <= TABLE.depth;
}

export type Zone = { x: number; d: number; r: number };

const CONTAINERS = Object.keys(DROP_RULES) as ContainerId[];
const EPS = 1e-9;

// Is (x, d) in the relation zone of a reference at `ref` with footprint radius R?
// Front is toward the learner (smaller d), behind is away (larger d).
export function inRelationZone(rel: Rel, ref: Pos, R: number, x: number, d: number): boolean {
  const { lateral, gapMin, gapMax } = RELATION_ZONE;
  const dx = x - ref.x;
  const dd = d - ref.d;
  const near = R + gapMin - EPS;
  const far = R + gapMax + EPS;
  if (rel === "nextTo") return Math.abs(dd) <= lateral + EPS && Math.abs(dx) >= near && Math.abs(dx) <= far;
  if (Math.abs(dx) > lateral + EPS) return false;
  if (rel === "behind") return dd >= near && dd <= far;
  if (rel === "inFrontOf") return -dd >= near && -dd <= far;
  return false;
}

function inAnyContainerRadius(x: number, d: number, positions: Record<ObjectId, Pos>, except: ObjectId): boolean {
  for (const c of CONTAINERS) {
    if (c === except) continue;
    const p = positions[c];
    if (Math.hypot(x - p.x, d - p.d) <= DROP_RULES[c].radius) return true;
  }
  return false;
}

function relationRight(step: Step, object: ObjectId, x: number, d: number, positions: Record<ObjectId, Pos>): boolean {
  if (step.rel === "give") {
    const bean = FIXTURES.bean;
    return Math.hypot(x - bean.x, d - bean.d) <= GIVE_RADIUS + EPS;
  }
  const reference = step.container as ObjectId;
  if (!inRelationZone(step.rel as Rel, positions[reference], FOOTPRINT_R[reference], x, d)) return false;
  // Ruling 3: not inside another container's on/in radius, nor within reach of the bean.
  if (inAnyContainerRadius(x, d, positions, object)) return false;
  const bean = FIXTURES.bean;
  return Math.hypot(x - bean.x, d - bean.d) > GIVE_RADIUS;
}

// Does an object of `object`'s size, centred at (x, d), sit clear of everything
// else on the table and wholly in the visible tabletop? (Used to place hint rings.)
function clearAt(object: ObjectId, reference: ObjectId, x: number, d: number, positions: Record<ObjectId, Pos>): boolean {
  const reach = FOOTPRINT_R[object] + RING_MARGIN;
  if (d - reach < 0 || d + reach > TABLE.depth) return false;
  if (Math.abs(x) + reach > visibleHalfWidth(d)) return false;
  for (const other of Object.keys(positions) as ObjectId[]) {
    if (other === object || other === reference) continue; // the reference counts through the ring distance
    const p = positions[other];
    if (Math.hypot(x - p.x, d - p.d) < reach + FOOTPRINT_R[other] + RING_MARGIN) return false;
  }
  if (inAnyContainerRadius(x, d, positions, object)) return false;
  for (const f of Object.values(FIXTURES))
    if (Math.hypot(x - f.x, d - f.d) < reach + FIXTURE_R + RING_MARGIN) return false;
  return Math.hypot(x - FIXTURES.bean.x, d - FIXTURES.bean.d) > GIVE_RADIUS;
}

// Where the glow ring of a relation step sits, or null for steps without a zone
// (or when every candidate would fall off the table).
// One ring at the zone's middle. For "next to" the side whose ring is clear and
// visible; if both are, the side nearer x = 0.
export function hintZone(step: Step, positions: Record<ObjectId, Pos>): Zone | null {
  if (step.rel === undefined || step.rel === "give" || step.container === undefined) return null;
  const ref = positions[step.container];
  const R = FOOTPRINT_R[step.container];
  // The two ground rings just touch: the meshes are 3 cm apart (ruling 14.1).
  const out = R + FOOTPRINT_R[step.object] + 2 * RING_MARGIN;
  const r = RELATION_ZONE.hintR;
  const candidates: Pos[] =
    step.rel === "nextTo"
      ? [
          { x: ref.x - out, d: ref.d },
          { x: ref.x + out, d: ref.d },
        ]
      : [{ x: ref.x, d: ref.d + (step.rel === "behind" ? out : -out) }];
  const clear = candidates.filter((c) => clearAt(step.object, step.container as ObjectId, c.x, c.d, positions));
  // Nothing clear: still never point off the table (no zone, the glow just marks the object).
  const pool = clear.length > 0 ? clear : candidates.filter((c) => isOnTable(c.x, c.d));
  if (pool.length === 0) return null;
  pool.sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
  return { x: pool[0].x, d: pool[0].d, r };
}

export function resolveDrop(
  step: Step,
  object: ObjectId,
  x: number,
  d: number,
  positions: Record<ObjectId, Pos>,
): DropResult {
  // The give disc around the bean reaches past the near edge: a release there is a give
  // (resting on the edge), so it is tested before the table check.
  if (step.rel === "give" && object === step.object && x >= -TABLE.width / 2 && x <= TABLE.width / 2 && d < 0) {
    if (relationRight(step, object, x, d, positions)) return { result: "right", place: { x, d: 0 } };
  }
  if (!isOnTable(x, d)) return { result: "offTable" };
  if (step.rel !== undefined) {
    if (object !== step.object || !relationRight(step, object, x, d, positions)) return { result: "wrong", place: { x, d } };
    return { result: "right", place: { x, d } };
  }
  const container = step.container as ContainerId | undefined;
  if (container === undefined || object !== step.object) return { result: "wrong", place: { x, d } };
  const rule = DROP_RULES[container];
  const c = positions[container];
  const dist = Math.hypot(x - c.x, d - c.d);
  if (dist > rule.radius) return { result: "wrong", place: { x, d } };
  if (!rule.snap) return { result: "right", place: { x, d } };
  const place: Placement = { x: c.x, d: c.d };
  if (rule.tiltDeg !== undefined) place.tiltDeg = rule.tiltDeg;
  return { result: "right", place };
}
