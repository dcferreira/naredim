// What the core asks the adapter to do. Plain data, no Lens types.

import type { ClipId, Lang, ObjectId } from "./orders";

export type ClipRef = { lang: Lang; id: ClipId };
export type Sfx = "chime" | "step_chime" | "pop";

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
