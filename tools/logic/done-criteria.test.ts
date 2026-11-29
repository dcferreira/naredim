// The brief's five done criteria (devpost/design-brief.md, "Done criteria"),
// played at the core level. LEAF scenarios will mirror these in the scene.

import { describe, expect, it } from "vitest";
import { CHIME_SECONDS } from "../../Assets/Scripts/core/commands";
import { HOME, TIMING } from "../../Assets/Scripts/core/layout";
import { CLIP_IDS, CLIP_TEXT, levelOrders } from "../../Assets/Scripts/core/orders";
import { TAKE_NEXT_AT } from "../../Assets/Scripts/core/session";
import { clipIds, harness, ofType, types } from "./harness";

describe("done criterion 1: hear an order, act, get the reward, the next order follows", () => {
  it("speaks order 1 in English, rewards the right drop and moves on", () => {
    const h = harness();
    h.input({ type: "start" });
    const intro = h.advance(1.7);
    expect(intro).toContainEqual({ type: "playClip", clip: { lang: "en", id: "o01" } });
    h.grab("apple"); // "Take the apple."
    expect(h.log).toContainEqual({ type: "playSfx", sfx: "chime" });
    expect(clipIds(h.log)).not.toContain("praise_1"); // #96: the praise waits for the chime
    h.release("apple", 0, 40); // let go at once: the next order waits for chime + praise slot
    const gap = TAKE_NEXT_AT; // after the grab: chime, then the praise slot (#105)
    expect(clipIds(h.advance(CHIME_SECONDS + 0.05))).toContain("praise_1");
    expect(clipIds(h.advance(gap - CHIME_SECONDS - 0.1))).not.toContain("o02");
    expect(clipIds(h.advance(0.2)).slice(-1)).toEqual(["o02"]);
  });
});

describe("done criterion 2: a wrong drop does nothing, the order stays active", () => {
  it("leaves the object where it was dropped and the order unchanged", () => {
    const h = harness();
    h.startAt(6); // "Put the apple on the plate."
    const ungrabbed = h.input({ type: "release", object: "apple", x: 0, d: 0 }); // never grabbed: ignored
    expect(ungrabbed).toEqual([]);
    h.grab("apple");
    const c = h.release("apple", 50, 70); // on the table, far from the plate
    expect(c).toEqual([{ type: "place", object: "apple", x: 50, d: 70 }]);
    expect(h.s.state().orderId).toBe("o06");
    expect(h.s.state().positions.apple).toEqual({ x: 50, d: 70 });
    expect(types(h.advance(1))).toEqual([]);
  });

  it("the wrong object on the right container is also nothing", () => {
    const h = harness();
    h.startAt(6);
    h.grab("spoon");
    expect(h.release("spoon", HOME.plate.x, HOME.plate.d)).toEqual([
      { type: "place", object: "spoon", x: HOME.plate.x, d: HOME.plate.d },
    ]);
    expect(h.s.state().orderId).toBe("o06");
    expect(h.s.state().wrongDrops).toBe(1);
  });
});

describe("done criterion 3: the hint ladder", () => {
  it("2 wrong drops replay slowly, 1 more shows the word, 1 more makes it glow", () => {
    const h = harness();
    h.startAt(8); // "Put the apple in the bowl."
    // Each wrong drop emits its own placement plus exactly one new rung, never an earlier or later one.
    expect(types(h.wrongDrop())).toEqual(["place"]);
    const second = h.wrongDrop();
    expect(types(second)).toEqual(["place", "playClip"]);
    expect(second).toContainEqual({ type: "playClip", clip: { lang: "en", id: "o08_slow" } });
    const third = h.wrongDrop();
    expect(types(third)).toEqual(["place", "showTags"]);
    expect(third).toContainEqual({ type: "showTags", objects: ["apple", "bowl"], lang: "en" });
    const fourth = h.wrongDrop();
    expect(types(fourth)).toEqual(["place", "glow"]);
    expect(fourth).toContainEqual({ type: "glow", object: "apple", ring: "bowl" });
    expect(h.s.state().hinted).toEqual(["o08"]);
  });
});

describe("done criterion 4: Repeat and Slower", () => {
  it("Repeat replays the order, Slower plays it slowly", () => {
    const h = harness();
    h.startAt(3);
    expect(h.input({ type: "pressRepeat" })).toEqual([
      { type: "playClip", clip: { lang: "en", id: "o03" } },
    ]);
    expect(h.input({ type: "pressSlower" })).toEqual([
      { type: "playClip", clip: { lang: "en", id: "o03_slow" } },
    ]);
  });
});

describe("done criterion 5: switch to Slovene, then 12 orders, the recap and the closing line", () => {
  it("plays a whole session end to end", () => {
    const h = harness();
    h.input({ type: "start" });
    h.advance(1.7);

    for (const o of levelOrders(1)) {
      if (o.id === "o04") {
        h.wrongDrop();
        h.wrongDrop(); // 2 wrong drops: hinted
      }
      if (o.id === "o06") {
        // gear -> panel -> Slovenščina: the current order replays in Slovene
        expect(h.input({ type: "openPanel" })).toEqual([{ type: "stopSpeech" }]);
        expect(h.input({ type: "setLanguage", lang: "sl" })).toEqual([
          { type: "closePanel" },
          { type: "playClip", clip: { lang: "sl", id: "o06" } },
        ]);
      }
      if (o.id === "o09") {
        h.wrongDrop();
        h.wrongDrop();
        const third = h.wrongDrop();
        expect(third).toContainEqual({ type: "showTags", objects: ["cup", "plate"], lang: "sl" });
        expect(h.wrongDrop()).toContainEqual({ type: "glow", object: "cup", ring: "plate" });
      }
      h.solve(o);
    }

    // After order 12 the recap intro starts (solve() advanced past the reward).
    expect(h.s.state().hinted).toEqual(["o04", "o09"]);
    expect(clipIds(h.log).slice(-1)).toEqual(["recap_intro"]);
    h.advance(3.1);
    expect(h.s.state().recap).toBe(true);
    expect(h.s.state().orderId).toBe("o04");
    expect(h.s.state().wrongDrops).toBe(0); // fresh ladder
    h.solve(levelOrders(1)[3]);
    expect(h.s.state().orderId).toBe("o09");
    h.solve(levelOrders(1)[8]);

    // The recap replays exactly the hinted orders, in Slovene, between its intro and the closing line.
    const spoken = ofType(h.log, "playClip")
      .map((c) => c.clip)
      .filter((c) => !c.id.startsWith("praise"));
    expect(spoken.slice(-4).map((c) => c.id)).toEqual(["recap_intro", "o04", "o09", "closing"]);
    expect(spoken.slice(-4).every((c) => c.lang === "sl")).toBe(true);

    // The closing line, the hops, the wordmark, the end.
    expect(clipIds(h.log).slice(-1)).toEqual(["closing"]);
    expect(types(h.log)).toEqual(expect.arrayContaining(["beanHop", "hopAll", "showWordmark", "end"]));
    expect(ofType(h.log, "end")).toHaveLength(1);
    expect(h.s.state().phase).toBe("ended");

    // 12 orders + 2 recapped orders, rewards and step chimes counted exactly.
    const sfx = ofType(h.log, "playSfx").map((c) => c.sfx);
    expect(sfx.filter((s) => s === "chime")).toHaveLength(14);
    expect(sfx.filter((s) => s === "step_chime")).toHaveLength(2);

    // The language was English until the switch, Slovene after; every clip exists with text.
    const clips = ofType(h.log, "playClip").map((c) => c.clip);
    for (const clip of clips) {
      expect(CLIP_IDS).toContain(clip.id);
      expect(CLIP_TEXT[clip.lang][clip.id].length).toBeGreaterThan(0);
    }
    const firstSl = clips.findIndex((c) => c.lang === "sl");
    expect(firstSl).toBeGreaterThan(0);
    expect(clips.slice(0, firstSl).every((c) => c.lang === "en")).toBe(true);
    expect(clips.slice(firstSl).every((c) => c.lang === "sl")).toBe(true);
    expect(clips[firstSl]).toEqual({ lang: "sl", id: "o06" });
  });
});
