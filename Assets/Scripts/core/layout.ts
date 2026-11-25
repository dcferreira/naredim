// Table-frame layout, drop rules and timings (devpost/design.md §2, §3, §4).
//
// Table frame: x in cm, +right (0 = table centre); d in cm from the near edge,
// +away. The adapter converts to and from world space.

import type { ObjectId } from "./orders";

export type Pos = { x: number; d: number };

export const TABLE = { width: 120, depth: 80 };

// Home positions. One block: scene measurements edit these numbers only.
// Re-fitted to the device's 36.6 degree view (preview aspect 0.8755); the first
// layout in design.md §2 assumed a 63.5 degree view and did not fit.
// The near-edge distance (50 cm) lives in core/tableFrame.ts, not here.
export const HOME: Record<ObjectId, Pos> = {
  plate: { x: -9, d: 41 },
  bowl: { x: 14.5, d: 39 },
  apple: { x: -16, d: 21 },
  cup: { x: 15.5, d: 21 },
  spoon: { x: 0, d: 19 },
};

// Home rotation about the vertical axis, degrees (objects not listed: 0).
// A yaw about the table's up axis, same convention as Lens Studio's rotation y.
export const HOME_ROTATION_DEG: Partial<Record<ObjectId, number>> = { spoon: 30 };

// Fixed things on the table that are not grabbable objects.
export const FIXTURES = {
  bean: { x: -14.75, d: 5 },
  repeat: { x: -5.25, d: 6 },
  slower: { x: 5.75, d: 6 },
  gear: { x: 15.25, d: 6 },
} satisfies Record<string, Pos>;

export type ContainerId = "plate" | "bowl" | "cup";
export type DropRule = {
  relation: "on" | "in";
  radius: number; // cm; a drop counts when the distance is <= radius
  snap: boolean; // "in" drops snap to the container's centre; "on" drops rest where released
  tiltDeg?: number;
};

// Keyed by container, design.md §4.
export const DROP_RULES: Record<ContainerId, DropRule> = {
  plate: { relation: "on", radius: 11, snap: false },
  bowl: { relation: "in", radius: 6.5, snap: true },
  cup: { relation: "in", radius: 6, snap: true, tiltDeg: 20 },
};

// Timings in seconds, design.md §3.
export const TIMING = {
  popIn: 0.6,
  wordmarkUntil: 2.5,
  firstOrderAt: 1.6, // pop-in + 1 s of idle
  rewardGlideAfter: 0.5,
  glide: 0.8,
  quietAfterGlide: 0.8,
  takeNextAfterRelease: 1.0,
  idleRepeatAfter: 15,
  recapIntro: 3.0, // fixed gap from the START of the recap intro clip (no clipFinished wait)
};

// Next order after a put reward: glide start + glide + quiet.
export const PUT_NEXT_AFTER = TIMING.rewardGlideAfter + TIMING.glide + TIMING.quietAfterGlide;
