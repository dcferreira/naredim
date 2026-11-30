// What the core asks the adapter to do. Plain data, no Lens types.

import type { ClipId, Lang, ObjectId } from "./orders";

export type ClipRef = { lang: Lang; id: ClipId };
export type Sfx = "chime" | "step_chime" | "pop";

// The longest each sfx may sound, in seconds. tools/audio/check_clips.py asserts every
// Assets/Audio/sfx file is no longer than its entry (and no longer than 0.5 s), so these
// stay true of the shipped audio. Core never starts a spoken clip while an sfx sounds.
export const SFX_SECONDS: Record<Sfx, number> = { chime: 0.5, step_chime: 0.15, pop: 0.15 };
// The praise starts this long after the reward chime (tech lead #96: sequence, don't duck).
export const CHIME_SECONDS = SFX_SECONDS.chime;
// The longest praise clip shipped in any language, rounded up to 0.1 s (tech lead #105).
// tools/audio/check_clips.py reads this and fails any praise_* file that is longer, so the
// next order, which waits PRAISE_SECONDS + PRAISE_GAP after the praise, never cuts it off.
export const PRAISE_SECONDS = 1.5;
export const PRAISE_GAP = 0.3;

export type Command =
  | { type: "popIn" }
  | { type: "showWordmark" }
  | { type: "hideWordmark" }
  | { type: "playClip"; clip: ClipRef }
  | { type: "playSfx"; sfx: Sfx }
  | { type: "stopSpeech" }
  | { type: "sparkle"; object: ObjectId }
  | { type: "beanHop" }
  | { type: "hopAll" }
  | { type: "glideHome"; objects: ObjectId[] }
  | { type: "place"; object: ObjectId; x: number; d: number; tiltDeg?: number }
  | { type: "showTags"; objects: ObjectId[]; lang: Lang }
  | { type: "hideTags" }
  | { type: "glow"; object: ObjectId; ring?: ObjectId | "bean"; zone?: { x: number; d: number; r: number } }
  | { type: "clearHints" }
  | { type: "closePanel" }
  | { type: "end" };
