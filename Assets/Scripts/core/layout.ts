// Table-frame layout, drop rules and timings (devpost/design.md §2, §3, §4).
//
// Table frame: x in cm, +right (0 = table centre); d in cm from the near edge,
// +away. The adapter converts to and from world space.

import type { Level, ObjectId } from "./orders";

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

// Level 2 has its own home layout: the level-1 layout packs the table edge to
// edge, and relations need free lanes. Positions only: the spoon keeps its
// HOME_ROTATION_DEG yaw in every level. Numbers tuned by the sanity test in
// tools/logic/level2.test.ts (ruling 6, 10-13 of the tech lead).
export const HOME_L2: Record<ObjectId, Pos> = {
  plate: { x: 14.8, d: 46 },
  bowl: { x: -15.6, d: 35.6 },
  cup: { x: -3.1, d: 17.3 },
  apple: { x: -0.2, d: 29.1 },
  spoon: { x: 13.2, d: 21.9 },
};

export function homeFor(level: Level): Record<ObjectId, Pos> {
  return level === 2 ? HOME_L2 : HOME;
}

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

// The Restart puck, shown only after the end, in place of Repeat and Slower (hidden then):
// centred between their spots. Not a fixture: it is never on the table during play, so it
// does not keep hint rings away.
export const RESTART_PUCK: Pos = { x: 0.25, d: 6 };

// Mesh footprint radius per object (half the larger horizontal extent, measured
// in the scene, 25 Nov). The spoon is the conservative 9 (30 degree yaw).
export const FOOTPRINT_R: Record<ObjectId, number> = { apple: 4, spoon: 9, cup: 5.85, bowl: 7.5, plate: 13 };
// The ground ring drawn around an object is this much wider than its footprint.
export const RING_MARGIN = 1.5;
// A fixture (bean, buttons) is a disc of radius 2.5 plus the ring margin.
export const FIXTURE_R = 2.5;

// Relation zones, measured from the reference object's current position
// (table frame, +d = away from the learner). R is FOOTPRINT_R of the reference.
export const RELATION_ZONE = {
  lateral: 8, // in front of / behind: |dx| <= lateral; next to: |dd| <= lateral
  gapMin: 2, // the zone starts R + gapMin from the reference...
  gapMax: 14, // ...and ends R + gapMax from it
  hintR: 6, // radius of the hint ring
};
export const GIVE_RADIUS = 9; // cm from FIXTURES.bean

// The part of the tabletop the camera sees at the start view (Preview 1, 25 Nov):
// half-width in cm at depth d, with a 2 cm margin. The whole depth fits vertically.
export function visibleHalfWidth(d: number): number {
  return 20.49 + 0.2392 * d - 2;
}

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
