// Naredim order data: the single source of every spoken line.
//
// Engine-free and import-free on purpose: plain node 24 can import this file
// directly (type stripping), so the audio generator reads CLIP_TEXT from here.
// Erasable TypeScript only: no enums, namespaces or parameter properties.
//
// ============================================================================
// NEEDS NATIVE-SPEAKER CHECK (Daniel)
//   sl (Slovene), pt (European Portuguese) and de (German) are drafts written
//   by Claude, in the informal imperative. Daniel checks them; after a fix
//   here, the audio generator re-runs and the clips are regenerated.
//   en is the reference text.
// ============================================================================
//
// Contract: devpost/design.md §3 (orders) and §5 (clips, nouns).

export type Lang = "en" | "sl" | "pt" | "de";
export type ObjectId = "apple" | "cup" | "spoon" | "plate" | "bowl";
export type OrderId =
  | "o01" | "o02" | "o03" | "o04" | "o05" | "o06"
  | "o07" | "o08" | "o09" | "o10" | "o11" | "o12";
export type PraiseId = "praise_1" | "praise_2" | "praise_3";
export type ClipId = OrderId | `${OrderId}_slow` | PraiseId | "recap_intro" | "closing";
export type OrderKind = "take" | "put" | "two";

// A step with no container is a "take" step (done when the object is grabbed).
// A step with a container is done when the object is released on/in it.
export type Step = { object: ObjectId; container?: ObjectId };
export type Order = { id: OrderId; kind: OrderKind; steps: Step[] };

export const LANGS: Lang[] = ["en", "sl", "pt", "de"];
export const OBJECT_IDS: ObjectId[] = ["apple", "cup", "spoon", "plate", "bowl"];
export const PRAISE_COUNT = 3;

export const ORDERS: Order[] = [
  { id: "o01", kind: "take", steps: [{ object: "apple" }] },
  { id: "o02", kind: "take", steps: [{ object: "cup" }] },
  { id: "o03", kind: "take", steps: [{ object: "spoon" }] },
  { id: "o04", kind: "take", steps: [{ object: "plate" }] },
  { id: "o05", kind: "take", steps: [{ object: "bowl" }] },
  { id: "o06", kind: "put", steps: [{ object: "apple", container: "plate" }] },
  { id: "o07", kind: "put", steps: [{ object: "spoon", container: "cup" }] },
  { id: "o08", kind: "put", steps: [{ object: "apple", container: "bowl" }] },
  { id: "o09", kind: "put", steps: [{ object: "cup", container: "plate" }] },
  { id: "o10", kind: "put", steps: [{ object: "spoon", container: "bowl" }] },
  {
    id: "o11",
    kind: "two",
    steps: [
      { object: "apple", container: "bowl" },
      { object: "spoon", container: "cup" },
    ],
  },
  {
    id: "o12",
    kind: "two",
    steps: [
      { object: "cup", container: "plate" },
      { object: "apple", container: "bowl" },
    ],
  },
];

// Dictionary form, used for the word tags (design.md §5).
export const NOUNS: Record<Lang, Record<ObjectId, string>> = {
  en: { apple: "apple", cup: "cup", spoon: "spoon", plate: "plate", bowl: "bowl" },
  sl: { apple: "jabolko", cup: "skodelica", spoon: "žlica", plate: "krožnik", bowl: "skleda" },
  pt: { apple: "maçã", cup: "chávena", spoon: "colher", plate: "prato", bowl: "taça" },
  de: { apple: "Apfel", cup: "Tasse", spoon: "Löffel", plate: "Teller", bowl: "Schüssel" },
};

export const ORDER_TEXT: Record<Lang, Record<OrderId, string>> = {
  en: {
    o01: "Take the apple.",
    o02: "Take the cup.",
    o03: "Take the spoon.",
    o04: "Take the plate.",
    o05: "Take the bowl.",
    o06: "Put the apple on the plate.",
    o07: "Put the spoon in the cup.",
    o08: "Put the apple in the bowl.",
    o09: "Put the cup on the plate.",
    o10: "Put the spoon in the bowl.",
    o11: "Take the apple and put it in the bowl, then put the spoon in the cup.",
    o12: "First put the cup on the plate, then put the apple in the bowl.",
  },
  // NEEDS NATIVE-SPEAKER CHECK (Daniel)
  sl: {
    o01: "Vzemi jabolko.",
    o02: "Vzemi skodelico.",
    o03: "Vzemi žlico.",
    o04: "Vzemi krožnik.",
    o05: "Vzemi skledo.",
    o06: "Daj jabolko na krožnik.",
    o07: "Daj žlico v skodelico.",
    o08: "Daj jabolko v skledo.",
    o09: "Daj skodelico na krožnik.",
    o10: "Daj žlico v skledo.",
    o11: "Vzemi jabolko in ga daj v skledo, potem daj žlico v skodelico.",
    o12: "Najprej daj skodelico na krožnik, potem daj jabolko v skledo.",
  },
  // NEEDS NATIVE-SPEAKER CHECK (Daniel): European Portuguese
  pt: {
    o01: "Pega na maçã.",
    o02: "Pega na chávena.",
    o03: "Pega na colher.",
    o04: "Pega no prato.",
    o05: "Pega na taça.",
    o06: "Põe a maçã no prato.",
    o07: "Põe a colher na chávena.",
    o08: "Põe a maçã na taça.",
    o09: "Põe a chávena no prato.",
    o10: "Põe a colher na taça.",
    o11: "Pega na maçã e põe-na na taça, depois põe a colher na chávena.",
    o12: "Primeiro põe a chávena no prato, depois põe a maçã na taça.",
  },
  // NEEDS NATIVE-SPEAKER CHECK (Daniel)
  de: {
    o01: "Nimm den Apfel.",
    o02: "Nimm die Tasse.",
    o03: "Nimm den Löffel.",
    o04: "Nimm den Teller.",
    o05: "Nimm die Schüssel.",
    o06: "Leg den Apfel auf den Teller.",
    o07: "Leg den Löffel in die Tasse.",
    o08: "Leg den Apfel in die Schüssel.",
    o09: "Stell die Tasse auf den Teller.",
    o10: "Leg den Löffel in die Schüssel.",
    o11: "Nimm den Apfel und leg ihn in die Schüssel, dann leg den Löffel in die Tasse.",
    o12: "Stell zuerst die Tasse auf den Teller, dann leg den Apfel in die Schüssel.",
  },
};

// Praise clips rotate 1, 2, 3. Each must stay under 1.8 s when spoken.
export const PRAISE: Record<Lang, [string, string, string]> = {
  en: ["Well done!", "Great!", "That's right!"],
  sl: ["Odlično!", "Bravo!", "Tako je!"], // NEEDS NATIVE-SPEAKER CHECK (Daniel)
  pt: ["Muito bem!", "Ótimo!", "É isso mesmo!"], // NEEDS NATIVE-SPEAKER CHECK (Daniel)
  de: ["Gut gemacht!", "Prima!", "Genau richtig!"], // NEEDS NATIVE-SPEAKER CHECK (Daniel)
};

export const RECAP_INTRO: Record<Lang, string> = {
  en: "Let's do the tricky ones again.",
  sl: "Ponovimo še tiste težje.", // NEEDS NATIVE-SPEAKER CHECK (Daniel)
  pt: "Vamos repetir as mais difíceis.", // NEEDS NATIVE-SPEAKER CHECK (Daniel)
  de: "Wiederholen wir die schwierigen.", // NEEDS NATIVE-SPEAKER CHECK (Daniel)
};

export const CLOSING: Record<Lang, string> = {
  en: "Great, we're done.",
  sl: "Odlično, končali smo.", // NEEDS NATIVE-SPEAKER CHECK (Daniel)
  pt: "Ótimo, terminámos.", // NEEDS NATIVE-SPEAKER CHECK (Daniel)
  de: "Super, wir sind fertig.", // NEEDS NATIVE-SPEAKER CHECK (Daniel)
};

// All 29 clip ids per language, in a stable order.
export const CLIP_IDS: ClipId[] = [
  ...ORDERS.map((o) => o.id),
  ...ORDERS.map((o): ClipId => `${o.id}_slow`),
  "praise_1",
  "praise_2",
  "praise_3",
  "recap_intro",
  "closing",
];

function buildClipText(lang: Lang): Record<ClipId, string> {
  const t = {} as Record<ClipId, string>;
  for (const o of ORDERS) {
    t[o.id] = ORDER_TEXT[lang][o.id];
    // Slow clips are a separate TTS take at ~0.75x rate, same words.
    t[`${o.id}_slow`] = ORDER_TEXT[lang][o.id];
  }
  t.praise_1 = PRAISE[lang][0];
  t.praise_2 = PRAISE[lang][1];
  t.praise_3 = PRAISE[lang][2];
  t.recap_intro = RECAP_INTRO[lang];
  t.closing = CLOSING[lang];
  return t;
}

// The one text source: the audio generator reads every spoken line from here.
export const CLIP_TEXT: Record<Lang, Record<ClipId, string>> = {
  en: buildClipText("en"),
  sl: buildClipText("sl"),
  pt: buildClipText("pt"),
  de: buildClipText("de"),
};
