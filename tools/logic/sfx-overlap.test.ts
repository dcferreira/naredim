// Tech lead #96: no spoken clip ever starts while an sfx is sounding (the chime drowned the
// praise). A timed driver runs whole scripted sessions in both levels and records the wall
// time of every command; each sfx sounds for SFX_SECONDS[sfx] from its start.

import { describe, expect, it } from "vitest";
import { CHIME_SECONDS, PRAISE_GAP, PRAISE_SECONDS, SFX_SECONDS } from "../../Assets/Scripts/core/commands";
import type { Command } from "../../Assets/Scripts/core/commands";
import { hintZone } from "../../Assets/Scripts/core/drop";
import { FIXTURES } from "../../Assets/Scripts/core/layout";
import type { Pos } from "../../Assets/Scripts/core/layout";
import { levelOrders } from "../../Assets/Scripts/core/orders";
import type { Lang, ObjectId, Order, Step } from "../../Assets/Scripts/core/orders";
import { createSession } from "../../Assets/Scripts/core/session";
import type { Input } from "../../Assets/Scripts/core/session";

// Commands from a tick are stamped at the tick's end. Inputs only happen on this 10 ms grid and
// every sfx length and core delay is a multiple of it, so a timer fires exactly on a tick end
// and its stamp is exact; a clip fired early inside an sfx would be stamped inside it.
const DT = 0.01;

type Stamped = { t: number; c: Command };

function timed() {
  const s = createSession();
  let now = 0;
  const log: Stamped[] = [];
  const d = {
    s,
    log,
    input(e: Input) {
      const out = s.input(e);
      for (const c of out) log.push({ t: now, c });
      return out;
    },
    advance(seconds: number) {
      let t = 0;
      while (t < seconds - 1e-9) {
        const step = Math.min(DT, seconds - t);
        const out = s.tick(step);
        now += step;
        t += step;
        for (const c of out) log.push({ t: now, c });
      }
    },
    /** Every spoken clip that starts inside a sounding sfx. */
    overlaps(): string[] {
      const bad: string[] = [];
      const sfx = log.filter((e) => e.c.type === "playSfx");
      for (const e of log) {
        if (e.c.type !== "playClip") continue;
        for (const f of sfx) {
          if (f.c.type !== "playSfx") continue;
          const end = f.t + SFX_SECONDS[f.c.sfx];
          if (e.t >= f.t - 1e-9 && e.t < end - 1e-9)
            bad.push(`${e.c.clip.lang}/${e.c.clip.id} at ${e.t.toFixed(2)} s inside ${f.c.sfx} [${f.t.toFixed(2)}, ${end.toFixed(2)})`);
        }
      }
      return bad;
    },
    clips(): Stamped[] {
      return log.filter((e) => e.c.type === "playClip");
    },
    /** Each order clip that starts before the praise ahead of it has ended (+ the gap). */
    praiseCutoffs(): string[] {
      const bad: string[] = [];
      let praiseAt: number | null = null;
      for (const e of log) {
        if (e.c.type !== "playClip") continue;
        if (e.c.clip.id.startsWith("praise_")) praiseAt = e.t;
        else if (praiseAt !== null && /^o\d/.test(e.c.clip.id)) {
          if (e.t - praiseAt < PRAISE_SECONDS + PRAISE_GAP - 1e-9)
            bad.push(`${e.c.clip.id} at ${e.t.toFixed(2)} s, ${(e.t - praiseAt).toFixed(2)} s after the praise`);
          praiseAt = null;
        }
      }
      return bad;
    },
  };
  return d;
}

type Driver = ReturnType<typeof timed>;

function rightPoint(d: Driver, step: Step): Pos {
  const positions = d.s.state().positions;
  if (step.rel === "give") return { x: FIXTURES.bean.x + 3, d: FIXTURES.bean.d + 3 };
  if (step.rel) {
    const z = hintZone(step, positions) as NonNullable<ReturnType<typeof hintZone>>;
    return { x: z.x, d: z.d };
  }
  if (step.container) return positions[step.container];
  return { x: 0, d: 0 };
}

type Style = { wrongFirst?: boolean; repeatAfterSfx?: boolean; holdTake?: number; stepGap?: number };

/** Solve one order, with optional noise: a wrong drop first (and Repeat/Slower pressed right
 *  after it), Repeat/Slower pressed in the same instant as a step chime, a pause of `stepGap` s
 *  between steps, a take held for `holdTake` s (0 = let go in the same frame). Then wait for
 *  the next order (or the end), so every order is solved here, with its noise. */
function solve(d: Driver, o: Order, style: Style = {}) {
  if (style.wrongFirst && o.kind !== "take") {
    d.input({ type: "grab", object: "spoon" as ObjectId });
    d.input({ type: "release", object: "spoon" as ObjectId, x: 55, d: 75 });
    if (style.repeatAfterSfx) d.input({ type: "pressRepeat" });
    d.advance(0.3);
  }
  o.steps.forEach((step, i) => {
    const p = rightPoint(d, step);
    d.input({ type: "grab", object: step.object });
    if (o.kind === "take") d.advance(style.holdTake ?? 0.4);
    d.input({ type: "release", object: step.object, x: p.x, d: p.d });
    if (i < o.steps.length - 1) {
      if (style.repeatAfterSfx) {
        d.input({ type: "pressRepeat" });
        d.input({ type: "pressSlower" });
      }
      d.advance(style.stepGap ?? 0);
    }
  });
  const id = o.id;
  for (let t = 0; t < 6 && d.s.state().orderId === id && d.s.state().phase !== "ended"; t += 0.1) d.advance(0.1);
  d.advance(0.3);
}

function finish(d: Driver) {
  // Recap orders and the closing line: solve whatever is active until the session ends.
  for (let i = 0; i < 20 && d.s.state().phase !== "ended"; i++) {
    const id = d.s.state().orderId;
    const o = [...levelOrders(1), ...levelOrders(2)].find((x) => x.id === id);
    if (o) solve(d, o);
    else d.advance(4);
  }
}

function startL1(): Driver {
  const d = timed();
  d.input({ type: "start" });
  d.advance(1.7);
  return d;
}

function startL2(): Driver {
  const d = startL1();
  d.input({ type: "openPanel" });
  d.input({ type: "setLevel", level: 2 });
  d.advance(0.5);
  return d;
}

describe("#96 no spoken clip starts while an sfx sounds", () => {
  it("level 1, a whole session: plain solves, wrong drops, instant and held takes, Repeat in the gap", () => {
    const d = startL1();
    levelOrders(1).forEach((o, i) =>
      solve(d, o, { wrongFirst: i % 3 === 1, repeatAfterSfx: i % 2 === 1, holdTake: i % 2 === 0 ? 0 : 0.7 }),
    );
    expect(d.s.state().recap || d.s.state().phase === "ended").toBe(true);
    finish(d);
    expect(d.s.state().phase).toBe("ended");
    expect(d.overlaps()).toEqual([]);
  });

  it("level 2, a whole session, including the two-step orders", () => {
    const d = startL2();
    levelOrders(2).forEach((o, i) =>
      solve(d, o, { wrongFirst: i % 2 === 0, repeatAfterSfx: true, stepGap: i % 2 ? 0.05 : 0.3 }),
    );
    finish(d);
    expect(d.s.state().phase).toBe("ended");
    expect(d.overlaps()).toEqual([]);
  });

  it("the praise follows the chime by CHIME_SECONDS", () => {
    const d = startL1();
    solve(d, levelOrders(1)[0], { holdTake: 0 });
    const chime = d.log.find((e) => e.c.type === "playSfx" && e.c.sfx === "chime") as Stamped;
    const praise = d.clips().find((e) => e.c.type === "playClip" && e.c.clip.id.startsWith("praise_")) as Stamped;
    expect(praise.t - chime.t).toBeGreaterThanOrEqual(CHIME_SECONDS - 1e-9);
    expect(praise.t - chime.t).toBeLessThan(CHIME_SECONDS + DT + 1e-9);
  });

  it("a take let go in the same frame: the next order still waits for the praise slot", () => {
    const d = startL1();
    solve(d, levelOrders(1)[0], { holdTake: 0 });
    const clips = d.clips().map((e) => ({ t: e.t, id: e.c.type === "playClip" ? e.c.clip.id : "" }));
    const praise = clips.find((c) => c.id.startsWith("praise_")) as { t: number };
    const next = clips.find((c) => c.id === "o02") as { t: number };
    expect(next.t - praise.t).toBeGreaterThanOrEqual(PRAISE_SECONDS + PRAISE_GAP - 1e-9);
  });

  // #105: praise clips may be longer than 1 s; the next order must never cut one off.
  it("no next order starts before the praise has ended, on the take path", () => {
    const d = startL1();
    for (const o of levelOrders(1).slice(0, 5)) solve(d, o, { holdTake: 0 });
    expect(d.praiseCutoffs()).toEqual([]);
  });

  it("no next order starts before the praise has ended, on the put path", () => {
    const d = startL2();
    levelOrders(2).forEach((o, i) => solve(d, o, { stepGap: i % 2 ? 0.05 : 0.3 }));
    expect(d.praiseCutoffs()).toEqual([]);
  });

  it("the gear panel opened in the gap: the praise fires once, after the panel closes", () => {
    const d = startL1();
    const o = levelOrders(1)[0];
    d.input({ type: "grab", object: o.steps[0].object });
    d.input({ type: "release", object: o.steps[0].object, x: 0, d: 0 });
    d.advance(0.2);
    d.input({ type: "openPanel" });
    d.advance(2);
    const praiseCount = () => d.clips().filter((e) => e.c.type === "playClip" && e.c.clip.id.startsWith("praise_")).length;
    expect(praiseCount()).toBe(0);
    d.input({ type: "closePanel" });
    d.advance(3);
    expect(praiseCount()).toBe(1);
    expect(d.overlaps()).toEqual([]);
  });

  it("a right step-1 release behind the panel, then a language pick: the replay waits for the step chime", () => {
    const d = startL2();
    for (const o of levelOrders(2).slice(0, 6)) solve(d, o);
    const two = levelOrders(2)[6];
    expect(d.s.state().orderId).toBe(two.id);
    expect(two.steps.length).toBe(2);
    const p = rightPoint(d, two.steps[0]);
    d.input({ type: "grab", object: two.steps[0].object });
    d.input({ type: "openPanel" });
    d.input({ type: "release", object: two.steps[0].object, x: p.x, d: p.d });
    const before = d.log.length;
    d.input({ type: "setLanguage", lang: "de" as Lang });
    d.advance(1);
    const fresh = d.log.slice(before);
    expect(fresh.some((e) => e.c.type === "playSfx" && e.c.sfx === "step_chime")).toBe(true);
    expect(fresh.filter((e) => e.c.type === "playClip").map((e) => (e.c.type === "playClip" ? e.c.clip : null))).toEqual([
      { lang: "de", id: two.id },
    ]);
    expect(d.overlaps()).toEqual([]);
  });

  it("Repeat pressed in the same instant as a step chime: the replay waits for it, and plays once", () => {
    const d = startL2();
    for (const o of levelOrders(2).slice(0, 6)) solve(d, o);
    const two = levelOrders(2)[6];
    const p = rightPoint(d, two.steps[0]);
    d.input({ type: "grab", object: two.steps[0].object });
    d.input({ type: "release", object: two.steps[0].object, x: p.x, d: p.d });
    const chime = d.log.find((e, i) => i >= d.log.length - 3 && e.c.type === "playSfx" && e.c.sfx === "step_chime") as Stamped;
    const before = d.log.length;
    d.input({ type: "pressRepeat" });
    d.advance(1);
    const replays = d.log.slice(before).filter((e) => e.c.type === "playClip");
    expect(replays).toHaveLength(1);
    expect(replays[0].t - chime.t).toBeGreaterThanOrEqual(SFX_SECONDS.step_chime - 1e-9);
    expect(d.overlaps()).toEqual([]);
  });

  it("Repeat after step 1, then step 2 done at once: the waiting replay is dropped, only the praise speaks", () => {
    const d = startL2();
    for (const o of levelOrders(2).slice(0, 6)) solve(d, o);
    const two = levelOrders(2)[6];
    const p1 = rightPoint(d, two.steps[0]);
    d.input({ type: "grab", object: two.steps[0].object });
    d.input({ type: "release", object: two.steps[0].object, x: p1.x, d: p1.d });
    const before = d.log.length;
    d.input({ type: "pressRepeat" });
    d.advance(0.05);
    const p2 = rightPoint(d, two.steps[1]);
    d.input({ type: "grab", object: two.steps[1].object });
    d.input({ type: "release", object: two.steps[1].object, x: p2.x, d: p2.d });
    d.advance(1.2);
    const spoken = d.log.slice(before).filter((e) => e.c.type === "playClip").map((e) => (e.c.type === "playClip" ? e.c.clip.id : ""));
    expect(spoken).toHaveLength(1);
    expect(spoken[0]).toMatch(/^praise_/);
  });

  it("a level pick while a replay waits for a step chime: the new level's first order speaks, once", () => {
    const d = startL2();
    for (const o of levelOrders(2).slice(0, 6)) solve(d, o);
    const two = levelOrders(2)[6];
    const p = rightPoint(d, two.steps[0]);
    d.input({ type: "grab", object: two.steps[0].object });
    d.input({ type: "release", object: two.steps[0].object, x: p.x, d: p.d });
    d.input({ type: "pressRepeat" }); // held behind the step chime
    const before = d.log.length;
    d.input({ type: "openPanel" });
    d.input({ type: "setLevel", level: 1 });
    d.advance(1);
    const spoken = d.log.slice(before).filter((e) => e.c.type === "playClip").map((e) => (e.c.type === "playClip" ? e.c.clip.id : ""));
    expect(spoken).toEqual([d.s.state().orderId]);
    expect(d.overlaps()).toEqual([]);
  });

  it("a language switch in the gap: the praise plays once, in the new language", () => {
    const d = startL1();
    const o = levelOrders(1)[0];
    d.input({ type: "grab", object: o.steps[0].object });
    d.input({ type: "release", object: o.steps[0].object, x: 0, d: 0 });
    d.advance(0.2);
    d.input({ type: "openPanel" });
    d.input({ type: "setLanguage", lang: "sl" as Lang });
    d.advance(3);
    const praises = d.clips().filter((e) => e.c.type === "playClip" && e.c.clip.id.startsWith("praise_"));
    expect(praises.map((e) => (e.c.type === "playClip" ? e.c.clip.lang : ""))).toEqual(["sl"]);
    expect(d.overlaps()).toEqual([]);
  });
});
