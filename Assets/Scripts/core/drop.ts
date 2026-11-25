// Drop resolver: does a release finish the current step, and where does the object rest?
// Pure function of the step, the released object, the release point and the
// current object positions (design.md §4).

import { DROP_RULES, TABLE } from "./layout";
import type { ContainerId, Pos } from "./layout";
import type { ObjectId, Step } from "./orders";

export type Placement = { x: number; d: number; tiltDeg?: number };
export type DropResult =
  | { result: "right"; place: Placement }
  | { result: "wrong"; place: Placement }
  | { result: "offTable" };

export function isOnTable(x: number, d: number): boolean {
  return Math.abs(x) <= TABLE.width / 2 && d >= 0 && d <= TABLE.depth;
}

export function resolveDrop(
  step: Step,
  object: ObjectId,
  x: number,
  d: number,
  positions: Record<ObjectId, Pos>,
): DropResult {
  if (!isOnTable(x, d)) return { result: "offTable" };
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
