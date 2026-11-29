// The language panel's text-free faces and layout. Two groups: a row of four language buttons,
// each a flag on a cream plate; a thin cream divider; then a centred row of two level pills, each
// a "1 of 2 / 2 of 2" bar icon in cocoa on a cream plate. Engine-free, so node tests can check the
// sizes. All sizes in cm, in the button's own plane, centred on it.
import type { Lang, Level } from "./orders";

export const LANG_W = 8; // four in a row must fit the device view (see PANEL)
export const LANG_H = 6.5;
export const LEVEL_W = 7.5; // a pill, wider than tall: a different shape from the languages
export const LEVEL_H = 4.5;
export const RING_CM = 0.5; // the thinnest stroke that holds on a lit table

// The current language and level grow a tenth, besides their bean-orange ring.
export const ACTIVE_SCALE = 1.1;

// The panel's grid: four columns; rows are the languages, the divider's gap, the levels.
const GAP = 1.2;
const DIVIDER_ROW = 4;
export const PANEL = {
  columns: 4,
  gap: GAP,
  langRowW: 4 * LANG_W + 3 * GAP,
  rows: [LANG_H, DIVIDER_ROW, LEVEL_H],
  dividerRow: DIVIDER_ROW,
  dividerW: 4 * LANG_W + 3 * GAP - 2 * LANG_W, // shorter than the row, centred
  dividerCm: 0.25,
  levelColumns: [1, 2], // the middle two of four columns: the levels sit centred
  // The widest panel that stays inside the device view with margin, at its spot over the table
  // (measured with LayoutCheck: about 42 cm of view across at the panel).
  maxW: 38,
};

// Public-domain flags from Wikimedia Commons (LICENSES/flags-public-domain.md); svg is the file's
// name there and in Assets/Art/, file the texture made from it (Assets/Textures/, at most 256 px).
// English shows the US flag: the voice is American.
export const FLAGS: Record<Lang, { svg: string; file: string; aspect: number }> = {
  en: { svg: "Flag_of_the_United_States.svg", file: "Flag_of_the_United_States_256x135.png", aspect: 1.9 },
  sl: { svg: "Flag_of_Slovenia.svg", file: "Flag_of_Slovenia_256x128.png", aspect: 2 },
  pt: { svg: "Flag_of_Portugal.svg", file: "Flag_of_Portugal_256x171.png", aspect: 1.5 },
  de: { svg: "Flag_of_Germany.svg", file: "Flag_of_Germany_256x154.png", aspect: 5 / 3 },
};

// Every flag at one width, 60% of its button, at its own proportions.
const FLAG_W = 0.6 * LANG_W;
const PLATE_PAD = 0.25;

export function flagSize(lang: Lang): { w: number; h: number } {
  return { w: FLAG_W, h: FLAG_W / FLAGS[lang].aspect };
}

// One cream plate behind every flag, sized for the tallest (Portugal's 3:2).
const TALLEST_FLAG_H = FLAG_W / Math.min(...Object.values(FLAGS).map((f) => f.aspect));
export const FLAG_PLATE = { w: FLAG_W + 2 * PLATE_PAD, h: TALLEST_FLAG_H + 2 * PLATE_PAD, radius: 0.6 };

// The level icon's plate and its two ascending bars, the same at both levels: Level 1 fills the
// first and leaves the second as an outline (the empty slot reads as a scale), Level 2 fills both.
export const LEVEL_PLATE = { w: 3, h: 2.8, radius: 0.5 };
const BAR_W = 0.9;
const BAR_GAP = 0.5;
const BAR_H = [1.2, 2.2];

export function levelBars(level: Level): { x: number; y: number; w: number; h: number; filled: boolean }[] {
  const base = -BAR_H[1] / 2; // the shared baseline, so the pair is centred on the plate
  const pitch = BAR_W + BAR_GAP;
  return BAR_H.map((h, i) => ({
    x: (i - 0.5) * pitch,
    y: base + h / 2,
    w: BAR_W,
    h,
    filled: i < level,
  }));
}
