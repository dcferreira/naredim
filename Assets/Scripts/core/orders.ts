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
export type Level1OrderId =
  | "o01" | "o02" | "o03" | "o04" | "o05" | "o06"
  | "o07" | "o08" | "o09" | "o10" | "o11" | "o12";
export type Level2OrderId = "o13" | "o14" | "o15" | "o16" | "o17" | "o18" | "o19" | "o20";
export type OrderId = Level1OrderId | Level2OrderId;
export type Level = 1 | 2;
export type PraiseId = "praise_1" | "praise_2" | "praise_3";
export type ClipId = OrderId | `${OrderId}_slow` | PraiseId | "recap_intro" | "closing";
export type OrderKind = "take" | "put" | "two";

// A relation a level-2 step asks for. "give" targets the bean (no container).
export type Rel = "nextTo" | "inFrontOf" | "behind" | "give";

// A step with neither container nor rel is a "take" step (done when the object is grabbed).
// A step with a container and no rel is done when the object is released on/in it.
// A step with a rel is done when the object is released in the relation zone of
// its container (the reference object), or, for "give", within reach of the bean.
export type Step = { object: ObjectId; container?: ObjectId; rel?: Rel };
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
  // Level 2 (relations and "give me"). The references are the ones with free
  // lanes at HOME_L2; the sanity test in tools/logic/level2.test.ts is the arbiter.
  { id: "o13", kind: "put", steps: [{ object: "apple", container: "cup", rel: "nextTo" }] },
  { id: "o14", kind: "put", steps: [{ object: "cup", container: "bowl", rel: "inFrontOf" }] },
  { id: "o15", kind: "put", steps: [{ object: "cup", container: "bowl", rel: "behind" }] },
  { id: "o16", kind: "put", steps: [{ object: "apple", rel: "give" }] },
  { id: "o17", kind: "put", steps: [{ object: "spoon", container: "bowl", rel: "behind" }] },
  { id: "o18", kind: "put", steps: [{ object: "apple", container: "bowl", rel: "inFrontOf" }] },
  {
    id: "o19",
    kind: "two",
    steps: [
      { object: "apple", container: "bowl", rel: "behind" },
      { object: "cup", rel: "give" },
    ],
  },
  {
    id: "o20",
    kind: "two",
    steps: [
      { object: "apple", container: "plate", rel: "nextTo" },
      { object: "spoon", rel: "give" },
    ],
  },
];

// Level 1 is o01-o12, level 2 is o13-o20. The session plays one level at a time.
export const LEVELS: Record<Level, OrderId[]> = {
  1: ["o01", "o02", "o03", "o04", "o05", "o06", "o07", "o08", "o09", "o10", "o11", "o12"],
  2: ["o13", "o14", "o15", "o16", "o17", "o18", "o19", "o20"],
};

export function levelOrders(level: Level): Order[] {
  const ids = LEVELS[level];
  return ORDERS.filter((o) => ids.includes(o.id));
}

// The level's orders in a random order within each difficulty tier. A tier is the order
// kind (take, then put, then two-step), so the lesson still climbs in that order. Each tier
// is shuffled on its own (Fisher-Yates). `random` returns [0, 1); a value of exactly 1 is
// clamped so it cannot index past the end. ORDERS and LEVELS are never touched.
export function shuffledLevelOrders(level: Level, random: () => number): Order[] {
  const out: Order[] = [];
  for (const kind of ["take", "put", "two"] as const) {
    const tier = levelOrders(level).filter((o) => o.kind === kind);
    for (let i = tier.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(random() * (i + 1)));
      [tier[i], tier[j]] = [tier[j], tier[i]];
    }
    out.push(...tier);
  }
  return out;
}

// Dictionary form, used for the word tags (design.md §5).
export const NOUNS: Record<Lang, Record<ObjectId, string>> = {
  en: { apple: "apple", cup: "cup", spoon: "spoon", plate: "plate", bowl: "bowl" },
  sl: { apple: "jabolko", cup: "skodelica", spoon: "žlica", plate: "krožnik", bowl: "skleda" },
  pt: { apple: "maçã", cup: "chávena", spoon: "colher", plate: "prato", bowl: "taça" },
  de: { apple: "Apfel", cup: "Tasse", spoon: "Löffel", plate: "Teller", bowl: "Schüssel" },
};

const LEVEL1_TEXT: Record<Lang, Record<Level1OrderId, string>> = {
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

// ============================================================================
// LEVEL 2 — NEEDS NATIVE-SPEAKER CHECK (Daniel)
//   All level-2 order lines (en, sl, pt, de) live in this one block.
//   de: accusative for movement (neben den Teller, vor die Schüssel).
//   pt: European Portuguese, informal "tu" (Dá-me a maçã).
//   sl: informal; za/pred take the accusative for movement, poleg the genitive.
// ============================================================================
const LEVEL2_TEXT: Record<Lang, Record<Level2OrderId, string>> = {
  en: {
    o13: "Put the apple next to the cup.",
    o14: "Put the cup in front of the bowl.",
    o15: "Put the cup behind the bowl.",
    o16: "Give me the apple.",
    o17: "Put the spoon behind the bowl.",
    o18: "Put the apple in front of the bowl.",
    o19: "Put the apple behind the bowl, then give me the cup.",
    o20: "Put the apple next to the plate, then give me the spoon.",
  },
  sl: {
    o13: "Daj jabolko poleg skodelice.",
    o14: "Daj skodelico pred skledo.",
    o15: "Daj skodelico za skledo.",
    o16: "Daj mi jabolko.",
    o17: "Daj žlico za skledo.",
    o18: "Daj jabolko pred skledo.",
    o19: "Daj jabolko za skledo, potem mi daj skodelico.",
    o20: "Daj jabolko poleg krožnika, potem mi daj žlico.",
  },
  pt: {
    o13: "Põe a maçã ao lado da chávena.",
    o14: "Põe a chávena à frente da taça.",
    o15: "Põe a chávena atrás da taça.",
    o16: "Dá-me a maçã.",
    o17: "Põe a colher atrás da taça.",
    o18: "Põe a maçã à frente da taça.",
    o19: "Põe a maçã atrás da taça, depois dá-me a chávena.",
    o20: "Põe a maçã ao lado do prato, depois dá-me a colher.",
  },
  de: {
    o13: "Leg den Apfel neben die Tasse.",
    o14: "Stell die Tasse vor die Schüssel.",
    o15: "Stell die Tasse hinter die Schüssel.",
    o16: "Gib mir den Apfel.",
    o17: "Leg den Löffel hinter die Schüssel.",
    o18: "Leg den Apfel vor die Schüssel.",
    o19: "Leg den Apfel hinter die Schüssel, dann gib mir die Tasse.",
    o20: "Leg den Apfel neben den Teller, dann gib mir den Löffel.",
  },
};

export const ORDER_TEXT: Record<Lang, Record<OrderId, string>> = {
  en: { ...LEVEL1_TEXT.en, ...LEVEL2_TEXT.en },
  sl: { ...LEVEL1_TEXT.sl, ...LEVEL2_TEXT.sl },
  pt: { ...LEVEL1_TEXT.pt, ...LEVEL2_TEXT.pt },
  de: { ...LEVEL1_TEXT.de, ...LEVEL2_TEXT.de },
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

// All 45 clip ids per language, in a stable order.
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
