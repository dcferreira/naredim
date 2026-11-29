import { describe, expect, it } from "vitest";
import { CHIME_SECONDS } from "../../Assets/Scripts/core/commands";
import { HOME, PUT_NEXT_AFTER, TIMING } from "../../Assets/Scripts/core/layout";
import { ORDERS, levelOrders } from "../../Assets/Scripts/core/orders";
import { PUT_WAIT, TAKE_WAIT, clipIds, harness, ofType, types } from "./harness";

describe("intro", () => {
  it("pops in and shows the wordmark at t=0, speaks order 1 at t=1.6 s, hides the wordmark at 2.5 s", () => {
    const h = harness();
    const first = h.input({ type: "start" });
    expect(types(first)).toEqual(expect.arrayContaining(["popIn", "showWordmark"]));
    expect(first).toContainEqual({ type: "playSfx", sfx: "pop" });
    expect(ofType(first, "playSfx")).toHaveLength(1);
    expect(clipIds(h.advance(1.5))).toEqual([]);
    expect(h.advance(0.2)).toContainEqual({ type: "playClip", clip: { lang: "en", id: "o01" } });
    expect(ofType(h.advance(0.7), "hideWordmark")).toHaveLength(0); // t = 2.4
    expect(ofType(h.advance(0.2), "hideWordmark")).toHaveLength(1); // t = 2.6
  });

  it("releases before the first order starts are never wrong drops", () => {
    const h = harness();
    h.input({ type: "start" });
    h.wrongDrop();
    h.wrongDrop();
    h.wrongDrop();
    h.advance(1.7);
    expect(h.s.state().wrongDrops).toBe(0);
    expect(h.log.some((c) => c.type === "showTags")).toBe(false);
  });
});

describe("take orders", () => {
  it("are done the moment the right object is grabbed; the praise follows the chime; the next order starts 1 s after the release", () => {
    const h = harness();
    h.startAt(1);
    const reward = h.grab("apple");
    expect(types(reward)).toEqual(expect.arrayContaining(["playSfx", "sparkle", "beanHop"]));
    expect(reward).toContainEqual({ type: "playSfx", sfx: "chime" });
    expect(reward).toContainEqual({ type: "sparkle", object: "apple" });
    expect(clipIds(reward)).toEqual([]); // #96: the praise waits for the chime
    // The praise follows the chime and nothing else moves while the apple is still held.
    expect(clipIds(h.advance(CHIME_SECONDS - 0.1))).toEqual([]);
    expect(h.advance(0.2)).toContainEqual({ type: "playClip", clip: { lang: "en", id: "praise_1" } });
    expect(types(h.advance(5))).not.toContain("playClip");
    const rel = h.release("apple", 5, 5);
    expect(ofType(rel, "glideHome")[0].objects.slice().sort()).toEqual(["apple", "bowl", "cup", "plate", "spoon"]);
    const gap = TIMING.takeNextAfterRelease;
    expect(clipIds(h.advance(gap - 0.1))).toEqual([]);
    expect(clipIds(h.advance(0.2))).toEqual(["o02"]);
    expect(h.s.state().positions.apple).toEqual(HOME.apple);
  });

  it("a release of the wrong object is a wrong drop", () => {
    const h = harness();
    h.startAt(1);
    h.grab("cup");
    const c = h.release("cup", 10, 10);
    expect(c).toContainEqual({ type: "place", object: "cup", x: 10, d: 10 });
    expect(h.s.state().wrongDrops).toBe(1);
    expect(h.s.state().orderId).toBe("o01");
  });
});

describe("put orders", () => {
  it("rewards a right drop: chime, praise, sparkle, hop; glide home after 0.5 s; next order at 2.6 s", () => {
    const h = harness();
    h.startAt(6); // "Put the apple on the plate."
    h.grab("apple");
    const p = HOME.plate;
    const c = h.release("apple", p.x + 3, p.d);
    expect(c).toContainEqual({ type: "place", object: "apple", x: p.x + 3, d: p.d });
    expect(c).toContainEqual({ type: "playSfx", sfx: "chime" });
    expect(c).toContainEqual({ type: "sparkle", object: "apple" });
    expect(types(c)).toContain("beanHop");
    expect(clipIds(c)).toEqual([]); // #96: the praise waits for the chime
    const before = h.advance(TIMING.rewardGlideAfter - 0.1); // t = 0.4
    expect(ofType(before, "glideHome")).toHaveLength(0);
    expect(clipIds(before)).toEqual([]);
    const after = h.advance(0.2); // t = 0.6: glide at 0.5 s, praise at CHIME_SECONDS
    expect(ofType(after, "glideHome")).toHaveLength(1);
    expect(clipIds(after)).toEqual([expect.stringMatching(/^praise_[123]$/)]); // rotation depends on earlier orders
    const nextAt = PUT_NEXT_AFTER + CHIME_SECONDS; // 2.6 s
    expect(clipIds(h.advance(nextAt - 0.6 - 0.1))).toEqual([]); // t = 2.5
    expect(clipIds(h.advance(0.2))).toEqual(["o07"]); // t = 2.7
  });

  it("rotates the praise clips 1, 2, 3, 1", () => {
    const h = harness();
    h.startAt(5); // o01..o04 solved
    h.solve(ORDERS[4]);
    h.solve(ORDERS[5]);
    h.solve(ORDERS[6]);
    const praise = ofType(h.log, "playClip")
      .map((c) => c.clip.id)
      .filter((id) => id.startsWith("praise"));
    expect(praise.slice(0, 4)).toEqual(["praise_1", "praise_2", "praise_3", "praise_1"]);
  });

  it("a wrong drop leaves the object where it was dropped and places it there", () => {
    const h = harness();
    h.startAt(6);
    const c = h.wrongDrop("apple");
    expect(c).toEqual([{ type: "place", object: "apple", x: -50, d: 70 }]);
    expect(h.s.state().positions.apple).toEqual({ x: -50, d: 70 });
    expect(h.s.state().wrongDrops).toBe(1);
  });

  it("a drop off the table glides the object home and counts as a wrong drop", () => {
    const h = harness();
    h.startAt(6);
    h.grab("apple");
    const c = h.release("apple", 70, 40);
    expect(c).toEqual([{ type: "glideHome", objects: ["apple"] }]);
    expect(h.s.state().positions.apple).toEqual(HOME.apple);
    expect(h.s.state().wrongDrops).toBe(1);
  });

  it("releases during the reward timeline are never wrong drops", () => {
    const h = harness();
    h.startAt(6);
    h.solve({ ...ORDERS[5] }); // reward + PUT_WAIT -> o07 playing
    expect(h.s.state().orderId).toBe("o07");
    // now do a right drop for o07 and wrong-drop during its reward timeline
    h.grab("spoon");
    const cup = h.s.state().positions.cup;
    h.release("spoon", cup.x, cup.d);
    h.wrongDrop("apple");
    h.wrongDrop("apple");
    h.advance(PUT_WAIT);
    expect(h.s.state().orderId).toBe("o08");
    expect(h.s.state().wrongDrops).toBe(0);
  });
});

describe("hint ladder", () => {
  it("2 wrong drops replay slowly, 3 show tags, 4 glow the object and ring the container, a right drop clears", () => {
    const h = harness();
    h.startAt(6);
    expect(types(h.wrongDrop())).not.toContain("playClip");
    const second = h.wrongDrop();
    expect(second).toContainEqual({ type: "playClip", clip: { lang: "en", id: "o06_slow" } });
    const third = h.wrongDrop();
    expect(third).toContainEqual({ type: "showTags", objects: ["apple", "plate"], lang: "en" });
    const fourth = h.wrongDrop();
    expect(fourth).toContainEqual({ type: "glow", object: "apple", ring: "plate" });
    expect(h.s.state().hinted).toEqual(["o06"]);
    h.grab("apple");
    const c = h.release("apple", HOME.plate.x, HOME.plate.d);
    expect(types(c)).toEqual(expect.arrayContaining(["hideTags", "clearHints"]));
  });

  it("Repeat and Slower never count toward the ladder", () => {
    const h = harness();
    h.startAt(6);
    for (let i = 0; i < 5; i++) {
      h.input({ type: "pressRepeat" });
      h.input({ type: "pressSlower" });
    }
    expect(h.s.state().wrongDrops).toBe(0);
    expect(h.s.state().hinted).toEqual([]);
    expect(ofType(h.log, "showTags")).toHaveLength(0);
    expect(h.input({ type: "pressRepeat" })).toEqual([
      { type: "playClip", clip: { lang: "en", id: "o06" } },
    ]);
    expect(h.input({ type: "pressSlower" })).toEqual([
      { type: "playClip", clip: { lang: "en", id: "o06_slow" } },
    ]);
  });
});

describe("two-step orders", () => {
  it("step 1 plays the step chime without praise and leaves objects in place; step 2 gets the full reward", () => {
    const h = harness();
    h.startAt(11); // apple in the bowl, then spoon in the cup
    h.grab("apple");
    const b = HOME.bowl;
    const c1 = h.release("apple", b.x, b.d);
    expect(c1).toContainEqual({ type: "playSfx", sfx: "step_chime" });
    expect(types(c1)).not.toContain("beanHop");
    expect(clipIds(c1)).toEqual([]);
    expect(types(h.advance(4))).not.toContain("glideHome");
    expect(h.s.state().stepIndex).toBe(1);
    h.grab("spoon");
    const cup = HOME.cup;
    const c2 = h.release("spoon", cup.x, cup.d);
    expect(c2).toContainEqual({ type: "playSfx", sfx: "chime" });
    expect(c2).toContainEqual({ type: "place", object: "spoon", x: cup.x, d: cup.d, tiltDeg: 20 });
    expect(clipIds(c2)).toEqual([]); // #96: the praise waits for the chime
    expect(clipIds(h.advance(CHIME_SECONDS - 0.1))).toEqual([]);
    expect(clipIds(h.advance(0.2))).toEqual([expect.stringMatching(/^praise_[123]$/)]);
  });

  it("hints work per step: step 1's count resets and its tags clear when the step completes", () => {
    const h = harness();
    h.startAt(11);
    h.wrongDrop("cup");
    h.wrongDrop("cup");
    const third = h.wrongDrop("cup");
    expect(third).toContainEqual({ type: "showTags", objects: ["apple", "bowl"], lang: "en" });
    h.grab("apple");
    const done = h.release("apple", HOME.bowl.x, HOME.bowl.d);
    expect(types(done)).toContain("hideTags");
    expect(h.s.state().wrongDrops).toBe(0);
    expect(h.s.state().hinted).toEqual(["o11"]);
    const wrong = h.wrongDrop("cup");
    expect(types(wrong)).not.toContain("playClip"); // step 2 has its own count: 1 wrong drop
  });
});

describe("idle auto-repeat", () => {
  it("repeats the order once after 15 s of quiet from the end of the clip, and only once", () => {
    const h = harness();
    h.startAt(1);
    h.finished("o01");
    expect(clipIds(h.advance(14.9))).toEqual([]);
    expect(clipIds(h.advance(0.3))).toEqual(["o01"]);
    h.finished("o01");
    expect(clipIds(h.advance(60))).toEqual([]);
    expect(h.s.state().hinted).toEqual([]);
  });

  it("does not start counting before the clip has finished", () => {
    const h = harness();
    h.startAt(1);
    expect(clipIds(h.advance(60))).toEqual([]);
  });

  it("restarts on any grab or release", () => {
    const h = harness();
    h.startAt(1);
    h.finished("o01");
    h.advance(10);
    h.wrongDrop("cup");
    expect(clipIds(h.advance(14.8))).toEqual([]);
    expect(clipIds(h.advance(0.4))).toEqual(["o01"]);
  });

  it("does not fire while an object is held", () => {
    const h = harness();
    h.startAt(6);
    h.finished("o06");
    h.grab("apple");
    expect(clipIds(h.advance(40))).toEqual([]);
  });
});

describe("language and panel", () => {
  it("opening the panel silences the bean, freezes timers and ignores grabs and releases", () => {
    const h = harness();
    h.startAt(1);
    h.finished("o01");
    expect(h.input({ type: "openPanel" })).toEqual([{ type: "stopSpeech" }]);
    expect(h.advance(40)).toEqual([]);
    expect(h.grab("apple")).toEqual([]);
    expect(h.release("cup", 10, 10)).toEqual([]);
    expect(h.s.state().wrongDrops).toBe(0);
    expect(h.s.state().panelOpen).toBe(true);
  });

  it("picking a language closes the panel and replays the current order in it; later orders follow", () => {
    const h = harness();
    h.startAt(1);
    h.input({ type: "openPanel" });
    const c = h.input({ type: "setLanguage", lang: "sl" });
    expect(c).toEqual([
      { type: "closePanel" },
      { type: "playClip", clip: { lang: "sl", id: "o01" } },
    ]);
    h.solve(ORDERS[0]);
    expect(h.log.filter((x) => x.type === "playClip").pop()).toEqual({
      type: "playClip",
      clip: { lang: "sl", id: "o02" },
    });
  });

  it("closing the panel without a pick resumes with no replay", () => {
    const h = harness();
    h.startAt(1);
    h.input({ type: "openPanel" });
    expect(h.input({ type: "closePanel" })).toEqual([]);
    expect(h.s.state().panelOpen).toBe(false);
    expect(h.grab("apple").length).toBeGreaterThan(0);
  });

  it("keeps hint state across a switch and re-emits the word tags in the new language", () => {
    const h = harness();
    h.startAt(6);
    h.wrongDrop();
    h.wrongDrop();
    h.wrongDrop();
    h.input({ type: "openPanel" });
    const c = h.input({ type: "setLanguage", lang: "de" });
    expect(c).toContainEqual({ type: "showTags", objects: ["apple", "plate"], lang: "de" });
    expect(c).toContainEqual({ type: "playClip", clip: { lang: "de", id: "o06" } });
    expect(h.s.state().wrongDrops).toBe(3);
  });

  it("a switch during the reward timeline does not replay; the next order plays in the new language", () => {
    const h = harness();
    h.startAt(1);
    h.grab("apple");
    h.release("apple", 0, 0);
    h.input({ type: "openPanel" });
    const c = h.input({ type: "setLanguage", lang: "pt" });
    expect(c).toEqual([{ type: "closePanel" }]);
    const nextAt = CHIME_SECONDS + TIMING.takeNextAfterRelease; // let go at once: 1.5 s
    expect(clipIds(h.advance(nextAt - 0.1))).toEqual(["praise_1"]); // praise once, in the new language
    expect(clipIds(h.advance(0.2))).toEqual(["o02"]);
    expect(ofType(h.log, "playClip").slice(-2).map((c) => c.clip.lang)).toEqual(["pt", "pt"]);
  });

  it("ignores the panel before the first order starts", () => {
    const h = harness();
    h.input({ type: "start" });
    expect(h.input({ type: "openPanel" })).toEqual([]);
    expect(h.s.state().panelOpen).toBe(false);
  });
});

describe("recap and ending", () => {
  it("replays only the hinted orders after order 12, then the closing line", () => {
    const h = harness();
    h.input({ type: "start" });
    h.advance(1.7);
    for (const o of levelOrders(1)) {
      if (o.id === "o03" || o.id === "o09") {
        h.wrongDrop(o.id === "o03" ? "apple" : "apple");
        h.wrongDrop("apple");
      }
      h.solve(o);
    }
    expect(h.s.state().hinted).toEqual(["o03", "o09"]);
    const afterIntro = clipIds(h.log).slice(-1)[0];
    expect(afterIntro).toBe("recap_intro");
    h.advance(3.1);
    expect(h.s.state().orderId).toBe("o03");
    expect(h.s.state().wrongDrops).toBe(0); // fresh ladder
    h.solve(ORDERS[2]);
    expect(h.s.state().orderId).toBe("o09");
    h.solve(ORDERS[8]);
    const ids = clipIds(h.log);
    expect(ids.slice(-1)[0]).toBe("closing");
    expect(types(h.log)).toEqual(expect.arrayContaining(["hopAll", "showWordmark", "end"]));
    expect(h.s.state().phase).toBe("ended");
    expect(ids.filter((i) => i === "recap_intro")).toHaveLength(1);
  });

  it("goes straight to the closing line when nothing was hinted", () => {
    const h = harness();
    h.startAt(13);
    const ids = clipIds(h.log);
    expect(ids).not.toContain("recap_intro");
    expect(ids.slice(-1)[0]).toBe("closing");
    expect(h.log.filter((c) => c.type === "end")).toHaveLength(1);
    expect(h.s.state().phase).toBe("ended");
  });
});

describe("held objects across panel and order boundaries", () => {
  it("a take object let go while the panel is open is applied when the panel closes (no stall)", () => {
    const h = harness();
    h.startAt(1);
    h.grab("apple"); // take order done, waiting for the release
    h.input({ type: "openPanel" });
    expect(h.release("apple", 5, 5)).toEqual([]); // ignored while the panel is open
    const closed = h.input({ type: "closePanel" });
    expect(ofType(closed, "glideHome")).toHaveLength(1);
    // Ticks were paused: the praise and the next order are still owed their full gaps.
    expect(clipIds(h.advance(CHIME_SECONDS + TIMING.takeNextAfterRelease - 0.1))).toEqual(["praise_1"]);
    expect(clipIds(h.advance(0.2))).toEqual(["o02"]);
  });

  it("a put drop made while the panel is open is judged when the panel closes", () => {
    const h = harness();
    h.startAt(6);
    h.grab("apple");
    h.input({ type: "openPanel" });
    expect(h.release("apple", HOME.plate.x, HOME.plate.d)).toEqual([]);
    expect(h.s.state().wrongDrops).toBe(0);
    const closed = h.input({ type: "closePanel" });
    expect(closed).toContainEqual({ type: "playSfx", sfx: "chime" });
  });

  it("an object still in hand at an order boundary keeps the idle timer frozen and is not sent home", () => {
    const h = harness();
    h.startAt(6);
    h.grab("spoon"); // held while the apple is put on the plate
    h.grab("apple");
    h.release("apple", HOME.plate.x, HOME.plate.d);
    const glide = ofType(h.advance(0.6), "glideHome");
    expect(glide).toHaveLength(1);
    expect(glide[0].objects).not.toContain("spoon");
    h.advance(PUT_WAIT - 0.6); // o07 now playing
    h.finished("o07");
    expect(clipIds(h.advance(40))).toEqual([]);
    expect(h.s.state().positions.spoon).toEqual(HOME.spoon);
  });

  it("an object grabbed during the reward timeline is tracked as held", () => {
    const h = harness();
    h.startAt(1);
    h.grab("apple");
    h.grab("cup"); // second object, during takeHeld
    h.release("apple", 0, 0);
    h.advance(TAKE_WAIT); // o02 "Take the cup" starts while the cup is in hand
    h.finished("o02");
    expect(clipIds(h.advance(40))).toEqual([]);
  });

  it("a release with no matching grab is ignored", () => {
    const h = harness();
    h.startAt(1);
    expect(h.release("cup", 10, 10)).toEqual([]);
    expect(h.release("cup", 10, 10)).toEqual([]);
    expect(h.s.state().wrongDrops).toBe(0);
    expect(h.s.state().hinted).toEqual([]);
  });
});

describe("determinism", () => {
  it("the same input script gives the same commands and state", () => {
    const run = () => {
      const h = harness();
      h.startAt(6);
      h.wrongDrop();
      h.wrongDrop();
      h.input({ type: "openPanel" });
      h.input({ type: "setLanguage", lang: "sl" });
      h.advance(20);
      return { log: h.log, state: h.s.state() };
    };
    expect(run()).toEqual(run());
  });
});

describe("forced releases (the panel closed over a held object)", () => {
  const forcedRelease = (h: ReturnType<typeof harness>, object: "apple" | "cup", x: number, d: number) =>
    h.input({ type: "release", object, x, d, forced: true });

  it("a forced release applied at panel close is never a wrong drop and never advances the ladder", () => {
    const h = harness();
    h.startAt(6);
    h.grab("cup");
    h.input({ type: "openPanel" });
    expect(forcedRelease(h, "cup", -50, 70)).toEqual([]); // queued behind the panel
    const closed = h.input({ type: "closePanel" });
    expect(closed).toEqual([{ type: "place", object: "cup", x: -50, d: 70 }]);
    expect(h.s.state().wrongDrops).toBe(0);
    expect(h.s.state().hinted).toEqual([]);
    // one further wrong drop is only the first: no slow replay yet
    expect(types(h.wrongDrop())).not.toContain("playClip");
    expect(h.s.state().wrongDrops).toBe(1);
    expect(h.s.state().hinted).toEqual([]);
  });

  it("a forced release that lands off the table glides home, still not a wrong drop", () => {
    const h = harness();
    h.startAt(6);
    h.grab("cup");
    h.input({ type: "openPanel" });
    forcedRelease(h, "cup", 500, 500);
    expect(h.input({ type: "closePanel" })).toEqual([{ type: "glideHome", objects: ["cup"] }]);
    expect(h.s.state().wrongDrops).toBe(0);
  });

  it("a forced release is also applied, uncounted, when a language pick closes the panel", () => {
    const h = harness();
    h.startAt(6);
    h.grab("cup");
    h.input({ type: "openPanel" });
    forcedRelease(h, "cup", -50, 70);
    const c = h.input({ type: "setLanguage", lang: "de" });
    expect(c).toContainEqual({ type: "place", object: "cup", x: -50, d: 70 });
    expect(h.s.state().wrongDrops).toBe(0);
    expect(h.s.state().positions.cup).toEqual({ x: -50, d: 70 });
  });

  it("a forced release on the correct spot settles but neither completes the step nor counts as wrong", () => {
    const h = harness();
    h.startAt(6);
    const step = ORDERS[5].steps[0];
    if (!step.container) throw new Error("order 6 step 1 must be a placement");
    const c = h.s.state().positions[step.container];
    h.grab(step.object);
    h.input({ type: "openPanel" });
    forcedRelease(h, step.object as "apple" | "cup", c.x, c.d);
    h.input({ type: "closePanel" });
    expect(h.s.state().wrongDrops).toBe(0);
    expect(h.s.state().stepIndex).toBe(0);
    expect(h.s.state().phase).toBe("order");
    expect(clipIds(h.advance(5))).not.toContain("o07");
  });

  it("a forced release off the table resets the object to its home position", () => {
    const h = harness();
    h.startAt(6);
    h.grab("cup");
    h.input({ type: "openPanel" });
    forcedRelease(h, "cup", 500, 500);
    h.input({ type: "closePanel" });
    expect(h.s.state().positions.cup).toEqual({ x: HOME.cup.x, d: HOME.cup.d });
  });

  it("an unforced release queued behind the panel still counts as a wrong drop", () => {
    const h = harness();
    h.startAt(6);
    h.grab("cup");
    h.input({ type: "openPanel" });
    h.release("cup", -50, 70);
    h.input({ type: "closePanel" });
    expect(h.s.state().wrongDrops).toBe(1);
  });
});
