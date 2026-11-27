// Starting over after the end: the `restart` input (the Restart puck) and a language pick
// made after the end. Both start the current level again, from its first order.
import { describe, expect, it } from "vitest";
import { HOME } from "../../Assets/Scripts/core/layout";
import { levelOrders } from "../../Assets/Scripts/core/orders";
import { createSession } from "../../Assets/Scripts/core/session";
import { clipIds, harness, ofType, types } from "./harness";

function ended() {
  const h = harness();
  h.startAt(13); // all 12 orders solved, nothing hinted: straight to the closing line
  expect(h.s.state().phase).toBe("ended");
  return h;
}

describe("restart", () => {
  it("after the end starts the level again: wordmark away, first order spoken, no panel involved", () => {
    const h = ended();
    const out = h.input({ type: "restart" });
    expect(out).toContainEqual({ type: "hideWordmark" });
    expect(types(out)).not.toContain("closePanel");
    expect(clipIds(out)).toEqual(["o01"]);
    expect(h.s.state()).toMatchObject({ phase: "order", orderId: "o01", level: 1, lang: "en", recap: false, hinted: [] });
    expect(h.s.state().positions).toEqual(HOME);
  });

  it("sends home every object that is not at home", () => {
    const h = ended();
    h.grab("apple");
    h.release("apple", 30, 30); // played with after the end
    const out = h.input({ type: "restart" });
    expect(ofType(out, "glideHome")[0].objects).toContain("apple");
    expect(h.s.state().positions.apple).toEqual(HOME.apple);
  });

  it("keeps the level and the language", () => {
    const h = harness();
    h.input({ type: "start" });
    h.advance(1.7);
    h.input({ type: "openPanel" });
    h.input({ type: "setLanguage", lang: "de" });
    for (const o of levelOrders(1)) h.solve(o);
    expect(h.s.state().phase).toBe("ended");
    const out = h.input({ type: "restart" });
    expect(ofType(out, "playClip").map((c) => c.clip)).toEqual([{ lang: "de", id: "o01" }]);
  });

  it("then plays the whole level through to the end again", () => {
    const h = ended();
    h.input({ type: "restart" });
    for (const o of levelOrders(1)) h.solve(o);
    expect(h.s.state().phase).toBe("ended");
    expect(h.log.filter((c) => c.type === "end")).toHaveLength(2);
  });

  it("is ignored before the end", () => {
    const fresh = harness();
    expect(fresh.input({ type: "restart" })).toEqual([]);
    expect(fresh.s.state().phase).toBe("idle");
    const intro = harness();
    intro.input({ type: "start" });
    expect(intro.input({ type: "restart" })).toEqual([]);
    expect(intro.s.state().phase).toBe("intro");
    const playing = harness();
    playing.startAt(4);
    const before = playing.s.state();
    expect(playing.input({ type: "restart" })).toEqual([]);
    expect(playing.s.state()).toEqual(before);
  });

  it("waits while an object is in the hand (its release would be lost)", () => {
    const h = ended();
    h.grab("apple");
    const before = h.s.state();
    expect(h.input({ type: "restart" })).toEqual([]);
    expect(h.s.state()).toEqual(before);
    h.release("apple", 30, 30);
    expect(clipIds(h.input({ type: "restart" }))).toEqual(["o01"]);
    expect(h.s.state().positions.apple).toEqual(HOME.apple);
  });

  it("a second press right after is ignored", () => {
    const h = ended();
    h.input({ type: "restart" });
    const before = h.s.state();
    expect(h.input({ type: "restart" })).toEqual([]);
    expect(h.s.state()).toEqual(before);
  });

  it("closes the gear panel if it is open", () => {
    const h = ended();
    h.input({ type: "openPanel" });
    const out = h.input({ type: "restart" });
    expect(types(out)).toContain("closePanel");
    expect(h.s.state()).toMatchObject({ phase: "order", panelOpen: false });
  });

  it("draws a fresh shuffle", () => {
    let drawn = 0;
    const s = createSession({ random: () => (drawn++, 0.37) });
    s.input({ type: "start" });
    s.tick(2);
    for (let guard = 0; guard < 100 && s.state().phase !== "ended"; guard++) {
      const id = s.state().orderId;
      const o = levelOrders(1).find((x) => x.id === id);
      if (!o || s.state().phase !== "order") {
        s.tick(1);
        continue;
      }
      for (const step of o.steps) {
        s.input({ type: "grab", object: step.object });
        const p = step.container ? s.state().positions[step.container] : { x: 0, d: 0 };
        s.input({ type: "release", object: step.object, x: p.x, d: p.d });
      }
      s.tick(5);
    }
    expect(s.state().phase).toBe("ended");
    const before = drawn;
    s.input({ type: "restart" });
    expect(drawn).toBeGreaterThan(before);
  });
});

describe("a language pick after the end", () => {
  it("starts the level again in the new language", () => {
    const h = ended();
    h.input({ type: "openPanel" });
    const out = h.input({ type: "setLanguage", lang: "sl" });
    expect(types(out)).toEqual(expect.arrayContaining(["closePanel", "hideWordmark"]));
    expect(ofType(out, "playClip").map((c) => c.clip)).toEqual([{ lang: "sl", id: "o01" }]);
    expect(h.s.state()).toMatchObject({ phase: "order", orderId: "o01", lang: "sl", panelOpen: false });
  });

  it("before the end still only replays the current order (unchanged)", () => {
    const h = harness();
    h.startAt(3);
    h.input({ type: "openPanel" });
    const out = h.input({ type: "setLanguage", lang: "pt" });
    expect(ofType(out, "playClip").map((c) => c.clip)).toEqual([{ lang: "pt", id: "o03" }]);
    expect(types(out)).not.toContain("hideWordmark");
  });
});
