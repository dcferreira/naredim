// Level 2 (orders o13-o20): relation zones, give, setLevel, a scripted session.
// Zone numbers come from the brief (decision #58) and the tech lead's rulings 3-15.

import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHIME_SECONDS } from "../../Assets/Scripts/core/commands";
import { hintZone, resolveDrop } from "../../Assets/Scripts/core/drop";
import {
  DROP_RULES,
  FIXTURES,
  FIXTURE_R,
  FOOTPRINT_R,
  GIVE_RADIUS,
  HOME,
  HOME_L2,
  PUT_NEXT_AFTER,
  RING_MARGIN,
  TIMING,
  homeFor,
  visibleHalfWidth,
} from "../../Assets/Scripts/core/layout";
import type { Pos } from "../../Assets/Scripts/core/layout";
import { CLIP_IDS, CLIP_TEXT, LANGS, LEVELS, OBJECT_IDS, levelOrders } from "../../Assets/Scripts/core/orders";
import type { ObjectId, Order, Step } from "../../Assets/Scripts/core/orders";
import { PUT_WAIT, clipIds, harness, ofType, types } from "./harness";

const dist = (a: Pos, b: Pos) => Math.hypot(a.x - b.x, a.d - b.d);
const RULE_RADIUS = { plate: 11, bowl: 6.5, cup: 6 } as const;
const rel = (object: ObjectId, container: ObjectId, r: Step["rel"]): Step => ({ object, container, rel: r });

function level2Home(): Record<ObjectId, Pos> {
  const p = {} as Record<ObjectId, Pos>;
  for (const id of OBJECT_IDS) p[id] = { x: HOME_L2[id].x, d: HOME_L2[id].d };
  return p;
}

// A neutral table for the resolver geometry: the bowl (R 7.5) is the reference at
// (0, 40); everything else is parked far from the zones and from the bean.
function bench(): Record<ObjectId, Pos> {
  return {
    bowl: { x: 0, d: 40 },
    plate: { x: 40, d: 70 },
    cup: { x: -40, d: 70 },
    apple: { x: -40, d: 20 },
    spoon: { x: 40, d: 20 },
  };
}

describe("level 2 data", () => {
  it("o13-o20 are the agreed orders", () => {
    const L2 = levelOrders(2);
    expect(L2.map((o) => o.id)).toEqual(["o13", "o14", "o15", "o16", "o17", "o18", "o19", "o20"]);
    expect(L2.map((o) => o.steps.map((s) => `${s.object}:${s.rel}:${s.container ?? "-"}`).join(","))).toEqual([
      "apple:nextTo:cup",
      "cup:inFrontOf:bowl",
      "cup:behind:bowl",
      "apple:give:-",
      "spoon:behind:bowl",
      "apple:inFrontOf:bowl",
      "apple:behind:bowl,cup:give:-",
      "apple:nextTo:plate,spoon:give:-",
    ]);
    expect(L2.map((o) => o.kind)).toEqual(["put", "put", "put", "put", "put", "put", "two", "two"]);
    for (const o of levelOrders(1)) for (const s of o.steps) expect(s.rel).toBeUndefined();
  });

  it("each relation is used at least twice, give at least twice, the plate is a reference at most once", () => {
    const steps = levelOrders(2).flatMap((o) => o.steps);
    for (const r of ["nextTo", "inFrontOf", "behind", "give"] as const)
      expect(steps.filter((s) => s.rel === r).length).toBeGreaterThanOrEqual(2);
    expect(steps.filter((s) => s.container === "plate").length).toBeLessThanOrEqual(1);
  });

  it("has the english texts, and all four languages for every level-2 clip", () => {
    expect(levelOrders(2).map((o) => CLIP_TEXT.en[o.id])).toEqual([
      "Put the apple next to the cup.",
      "Put the cup in front of the bowl.",
      "Put the cup behind the bowl.",
      "Give me the apple.",
      "Put the spoon behind the bowl.",
      "Put the apple in front of the bowl.",
      "Put the apple behind the bowl, then give me the cup.",
      "Put the apple next to the plate, then give me the spoon.",
    ]);
    for (const lang of LANGS)
      for (const id of LEVELS[2]) {
        expect(CLIP_IDS).toContain(id);
        expect(CLIP_IDS).toContain(`${id}_slow`);
        expect(CLIP_TEXT[lang][id].length).toBeGreaterThan(0);
      }
    for (const id of LEVELS[2]) expect(new Set(LANGS.map((l) => CLIP_TEXT[l][id])).size).toBe(4);
    // German movement takes the accusative.
    expect(CLIP_TEXT.de.o13).toBe("Leg den Apfel neben die Tasse.");
    expect(CLIP_TEXT.de.o14).toBe("Stell die Tasse vor die Schüssel.");
    expect(CLIP_TEXT.de.o15).toBe("Stell die Tasse hinter die Schüssel.");
  });

  it("o14/o15 and o18/o19 are minimal pairs around the bowl", () => {
    const [, o14, o15, , , o18, o19] = levelOrders(2);
    expect(o14.steps[0].container).toBe("bowl");
    expect(o15.steps[0].container).toBe("bowl");
    expect(o14.steps[0].object).toBe(o15.steps[0].object);
    expect(o18.steps[0].container).toBe("bowl");
    expect(o19.steps[0].container).toBe("bowl");
    expect(o18.steps[0].object).toBe(o19.steps[0].object);
  });

  it("footprint radii are the measured mesh radii; give radius 9", () => {
    expect(FOOTPRINT_R).toEqual({ plate: 13, bowl: 7.5, cup: 5.85, apple: 4, spoon: 9 });
    expect(GIVE_RADIUS).toBe(9);
    expect(visibleHalfWidth(46)).toBeCloseTo(20.49 + 0.2392 * 46 - 2, 9);
  });
});

describe("homeFor", () => {
  it("level 1 is exactly the level-1 HOME", () => {
    expect(homeFor(1)).toBe(HOME);
    expect(HOME).toEqual({
      plate: { x: -9, d: 41 },
      bowl: { x: 14.5, d: 39 },
      apple: { x: -16, d: 21 },
      cup: { x: 15.5, d: 21 },
      spoon: { x: 0, d: 19 },
    });
    expect(homeFor(2)).toBe(HOME_L2);
  });

  it("HOME_L2 fits the visible table, clear of the fixtures and of each other, within d 46", () => {
    for (const a of OBJECT_IDS) {
      const p = HOME_L2[a];
      const reach = FOOTPRINT_R[a] + RING_MARGIN;
      expect(p.d).toBeLessThanOrEqual(46);
      expect(p.d - reach).toBeGreaterThanOrEqual(0);
      expect(Math.abs(p.x) + reach).toBeLessThanOrEqual(visibleHalfWidth(p.d) + 1e-9);
      for (const f of Object.values(FIXTURES)) expect(dist(p, f)).toBeGreaterThanOrEqual(reach + FIXTURE_R + RING_MARGIN);
      for (const b of OBJECT_IDS)
        if (a < b) expect(dist(p, HOME_L2[b])).toBeGreaterThanOrEqual(FOOTPRINT_R[a] + FOOTPRINT_R[b] + 2);
    }
  });
});

describe("relation zones (resolver)", () => {
  // Reference: the bowl at (0, 40), R 7.5 -> zone band 9.5 .. 21.5 from it, lateral 8.
  const res = (step: Step, x: number, d: number, positions = bench()) => resolveDrop(step, step.object, x, d, positions);
  const next = rel("apple", "bowl", "nextTo");

  it("next to: |dd| <= 8, |dx| in [R+2, R+14], either side; rests where released", () => {
    expect(res(next, 15, 40)).toEqual({ result: "right", place: { x: 15, d: 40 } });
    expect(res(next, -15, 40).result).toBe("right");
    expect(res(next, 9.5, 48).result).toBe("right"); // inner corner, inclusive
    expect(res(next, -21.5, 32).result).toBe("right"); // outer corner, inclusive
    expect(res(next, 9.4, 40).result).toBe("wrong"); // inside the gap R+2
    expect(res(next, 21.6, 40).result).toBe("wrong"); // beyond R+14
    expect(res(next, 15, 48.1).result).toBe("wrong"); // too far in d
    expect(res(next, 0, 25).result).toBe("wrong"); // in front, not next to
    expect(res(next, 0, 55).result).toBe("wrong"); // behind, not next to
  });

  it("in front of: |dx| <= 8, dd in [-(R+14), -(R+2)]; behind: dd in [R+2, R+14]", () => {
    const front = rel("apple", "bowl", "inFrontOf");
    expect(res(front, 0, 25).result).toBe("right");
    expect(res(front, 8, 30.5).result).toBe("right");
    expect(res(front, -8, 18.5).result).toBe("right");
    expect(res(front, 8.1, 25).result).toBe("wrong");
    expect(res(front, 0, 30.6).result).toBe("wrong");
    expect(res(front, 0, 18.4).result).toBe("wrong");
    expect(res(front, 0, 55).result).toBe("wrong"); // behind, not in front
    const behind = rel("apple", "bowl", "behind");
    expect(res(behind, 0, 55).result).toBe("right");
    expect(res(behind, 8, 61.5).result).toBe("right");
    expect(res(behind, 0, 61.6).result).toBe("wrong");
    expect(res(behind, 0, 49.4).result).toBe("wrong");
    expect(res(behind, 0, 49.5).result).toBe("right");
    expect(res(behind, 0, 25).result).toBe("wrong"); // in front, not behind
  });

  it("zones are measured from the reference's CURRENT position", () => {
    const positions = bench();
    positions.bowl = { x: 20, d: 60 };
    const behind = rel("apple", "bowl", "behind");
    expect(res(behind, 20, 75, positions).result).toBe("right");
    expect(res(behind, 0, 55, positions).result).toBe("wrong"); // the old zone
  });

  it("only the named object counts", () => {
    expect(resolveDrop(next, "cup", 15, 40, bench()).result).toBe("wrong");
  });

  it("a relation zone never overlaps the reference's on/in radius", () => {
    for (const c of ["plate", "bowl", "cup"] as const) {
      const positions = bench();
      positions.bowl = { x: 45, d: 5 }; // park the bowl so only c's own radius is in play
      positions[c] = { x: 0, d: 40 };
      expect(FOOTPRINT_R[c] + 2).toBeGreaterThan(RULE_RADIUS[c]);
      const moved: ObjectId = "apple";
      for (const r of ["nextTo", "inFrontOf", "behind"] as const)
        for (let dx = -RULE_RADIUS[c]; dx <= RULE_RADIUS[c]; dx += 0.5)
          for (let dd = -RULE_RADIUS[c]; dd <= RULE_RADIUS[c]; dd += 0.5) {
            if (Math.hypot(dx, dd) > RULE_RADIUS[c]) continue;
            expect(res(rel(moved, c, r), dx, 40 + dd, positions).result).not.toBe("right");
          }
    }
  });

  it("ruling 3b: not right inside another container's on/in radius", () => {
    const positions = bench();
    positions.cup = { x: 16, d: 40 }; // rule radius 6
    expect(res(next, 15, 40, positions).result).toBe("wrong"); // in the zone, in the cup
    expect(res(next, 10, 40, positions).result).toBe("wrong"); // exactly 6 from the cup centre
    expect(res(next, 10.5, 44, positions).result).toBe("right"); // 6.8 from the cup: free
    // The moved object's own radius does not block it.
    expect(resolveDrop(rel("cup", "bowl", "nextTo"), "cup", 15, 40, positions).result).toBe("right");
  });

  it("ruling 3c: not right within the give radius of the bean", () => {
    const positions = bench();
    positions.apple = { x: -16, d: 21 }; // reference apple R 4: zone x -24..-8, d 3..15 in front
    const step = rel("cup", "apple", "inFrontOf");
    const bean = FIXTURES.bean;
    expect(resolveDrop(step, "cup", bean.x, 6, positions).result).toBe("wrong"); // in the zone, 1 cm from the bean
    expect(dist({ x: -16, d: 14 }, bean)).toBeGreaterThan(9);
    expect(resolveDrop(step, "cup", -16, 14, positions).result).toBe("right");
  });

  it("off the table is offTable", () => {
    expect(res(next, 100, 41)).toEqual({ result: "offTable" });
  });

  it("the zone mutation guard: without the other containers parked, the radius loop is not vacuous", () => {
    // A point 1 cm from the plate centre is inside the plate's on/in radius only: a relation never says right there.
    const positions = bench();
    positions.bowl = { x: 45, d: 5 };
    positions.plate = { x: 0, d: 40 };
    expect(res(rel("apple", "plate", "nextTo"), 1, 40, positions).result).toBe("wrong");
    // and the same point just outside the plate's radius but inside its zone band is right
    expect(res(rel("apple", "plate", "nextTo"), 16, 40, positions).result).toBe("right");
  });

  it("level-1 rules are unchanged (on/in, snap, tilt)", () => {
    const put: Step = { object: "spoon", container: "cup" };
    const positions = level2Home();
    const r = resolveDrop(put, "spoon", positions.cup.x + 1, positions.cup.d, positions);
    expect(r).toEqual({ result: "right", place: { x: positions.cup.x, d: positions.cup.d, tiltDeg: 20 } });
    expect(DROP_RULES.plate.radius).toBe(11);
  });
});

describe("give (the bean is the target)", () => {
  const give: Step = { object: "apple", rel: "give" };
  const bean = FIXTURES.bean;
  const res = (obj: ObjectId, x: number, d: number) => resolveDrop(give, obj, x, d, level2Home());

  it("right within 9 cm of the bean, resting where released", () => {
    expect(res("apple", bean.x + 8.9, bean.d)).toEqual({ result: "right", place: { x: bean.x + 8.9, d: bean.d } });
    expect(res("apple", bean.x, bean.d + 9).result).toBe("right");
  });
  it("wrong beyond 9 cm, for another object, and off the table", () => {
    expect(res("apple", bean.x + 9.1, bean.d).result).toBe("wrong");
    expect(res("cup", bean.x, bean.d).result).toBe("wrong");
    expect(res("apple", 100, 5)).toEqual({ result: "offTable" });
  });
  it("the part of the give disc on the learner's side of the near edge still counts", () => {
    // The bean is at d 5, so the 9 cm disc reaches d -4: a release just past the edge is a give, resting on the edge.
    const out = res("apple", bean.x, -1);
    expect(out).toEqual({ result: "right", place: { x: bean.x, d: 0 } });
    expect(res("apple", bean.x, -4.1)).toEqual({ result: "offTable" });
  });
  it("a grab alone is not a give", () => {
    const h = startLevel2();
    for (const o of levelOrders(2).slice(0, 3)) solveL2(h, o);
    expect(h.s.state().orderId).toBe("o16");
    h.grab("apple");
    expect(h.s.state()).toMatchObject({ orderId: "o16", phase: "order" });
  });
});

describe("hint zones", () => {
  const ref = (positions: Record<ObjectId, Pos>) => positions.bowl;

  it("in front of / behind: one centre where the rings just touch (R_ref + R_moved + 3), r 6", () => {
    const p = bench();
    expect(hintZone(rel("apple", "bowl", "behind"), p)).toEqual({ x: 0, d: 40 + 7.5 + 4 + 3, r: 6 });
    expect(hintZone(rel("apple", "bowl", "inFrontOf"), p)).toEqual({ x: 0, d: 40 - 14.5, r: 6 });
    expect(hintZone(rel("spoon", "bowl", "behind"), p)).toEqual({ x: 0, d: 40 + 19.5, r: 6 });
    expect(hintZone(rel("cup", "bowl", "inFrontOf"), p)?.d).toBeCloseTo(40 - 16.35, 9);
  });
  it("next to with both sides clear: the side nearer x = 0", () => {
    const p = bench();
    p.bowl = { x: 2, d: 40 };
    expect(hintZone(rel("apple", "bowl", "nextTo"), p)).toEqual({ x: 2 - 14.5, d: 40, r: 6 });
    p.bowl = { x: -2, d: 40 };
    expect(hintZone(rel("apple", "bowl", "nextTo"), p)).toEqual({ x: -2 + 14.5, d: 40, r: 6 });
  });
  it("next to with one side blocked: the clear side, even if farther from x = 0", () => {
    const p = bench();
    p.bowl = { x: 2, d: 40 };
    p.plate = { x: -12.5, d: 40 }; // sits on the left candidate
    expect(hintZone(rel("apple", "bowl", "nextTo"), p)).toEqual({ x: 16.5, d: 40, r: 6 });
    expect(ref(p).x).toBe(2);
  });
  it("a ring that would fall off the table is not pointed at: no zone", () => {
    const p = bench();
    p.bowl = { x: 0, d: 70 }; // behind-the-bowl ring at d 84.5, past the 80 cm depth
    expect(hintZone(rel("apple", "bowl", "behind"), p)).toBeNull();
    // next to: an on-table side is preferred over an off-table one even when neither is clear
    p.bowl = { x: 58, d: 40 };
    p.plate = { x: 43.5, d: 40 }; // blocks the left candidate
    const z = hintZone(rel("apple", "bowl", "nextTo"), p);
    expect(z === null || Math.abs(z.x) <= 60).toBe(true);
  });
  it("give and container steps have no zone", () => {
    expect(hintZone({ object: "apple", rel: "give" }, bench())).toBeNull();
    expect(hintZone({ object: "apple", container: "plate" }, bench())).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Rulings 6, 10, 11, 14: every level-2 target is sane at HOME_L2.
// ---------------------------------------------------------------------------
describe("every level-2 target is sane at HOME_L2", () => {
  const MARGIN = 1.5;
  function alreadyInZone(step: Step, p: Pos, positions: Record<ObjectId, Pos>): boolean {
    const r = positions[step.container as ObjectId];
    const R = FOOTPRINT_R[step.container as ObjectId];
    const dx = p.x - r.x;
    const dd = p.d - r.d;
    const near = R + 2 - MARGIN;
    const far = R + 14 + MARGIN;
    const lateral = 8 + MARGIN;
    if (step.rel === "nextTo") return Math.abs(dd) <= lateral && Math.abs(dx) >= near && Math.abs(dx) <= far;
    if (Math.abs(dx) > lateral) return false;
    const along = step.rel === "behind" ? dd : -dd;
    return along >= near && along <= far;
  }

  const table: Record<string, unknown>[] = [];
  for (const order of levelOrders(2)) {
    it(`${order.id}: not pre-solved, hint ring clear, visible and a right answer`, () => {
      const positions = level2Home();
      order.steps.forEach((step, i) => {
        const moved = step.object;
        if (step.rel === "give") {
          // far enough from the bean that carrying the object there is a real move
          const slack = dist(positions[moved], FIXTURES.bean) - (GIVE_RADIUS + MARGIN + FOOTPRINT_R[moved]);
          expect(slack).toBeGreaterThan(0);
          table.push({ order: order.id, step: i + 1, rel: "give", object: moved, target: "bean", slack });
          return;
        }
        const reference = step.container as ObjectId;
        expect(alreadyInZone(step, positions[moved], positions)).toBe(false);
        const z = hintZone(step, positions);
        expect(z).not.toBeNull();
        const c = z as NonNullable<typeof z>;
        const reach = FOOTPRINT_R[moved] + RING_MARGIN;
        // the two rings just touch the reference's ring: meshes 3 cm apart
        expect(dist(c, positions[reference])).toBeCloseTo(FOOTPRINT_R[reference] + FOOTPRINT_R[moved] + 2 * RING_MARGIN, 9);
        // the whole moved object, ring included, is on the visible table
        const visSlack = visibleHalfWidth(c.d) - (Math.abs(c.x) + reach);
        expect(visSlack).toBeGreaterThanOrEqual(0);
        expect(c.d - reach).toBeGreaterThanOrEqual(0);
        expect(c.d + reach).toBeLessThanOrEqual(80);
        // clear of every other object (not the moved one, not the reference) and of every fixture
        let nearest = Infinity;
        let nearestName = "";
        for (const other of OBJECT_IDS) {
          if (other === moved || other === reference) continue;
          const slack = dist(c, positions[other]) - (reach + FOOTPRINT_R[other] + RING_MARGIN);
          if (slack < nearest) [nearest, nearestName] = [slack, other];
          if (other in RULE_RADIUS) expect(dist(c, positions[other])).toBeGreaterThan(RULE_RADIUS[other as keyof typeof RULE_RADIUS]);
        }
        for (const [name, f] of Object.entries(FIXTURES)) {
          const slack = dist(c, f) - (reach + FIXTURE_R + RING_MARGIN);
          if (slack < nearest) [nearest, nearestName] = [slack, name];
        }
        expect(nearest).toBeGreaterThanOrEqual(0);
        expect(dist(c, FIXTURES.bean)).toBeGreaterThan(GIVE_RADIUS);
        // the ring centre really is a right answer for the resolver
        expect(resolveDrop(step, moved, c.x, c.d, positions).result).toBe("right");
        table.push({
          order: order.id,
          step: i + 1,
          rel: step.rel,
          object: moved,
          reference,
          zone: { x: +c.x.toFixed(2), d: +c.d.toFixed(2), r: c.r },
          nearestClearanceCm: +nearest.toFixed(2),
          nearest: nearestName,
          visibleSlackCm: +visSlack.toFixed(2),
        });
        positions[moved] = { x: c.x, d: c.d }; // step 2 of o19/o20 sees the moved object there
      });
    });
  }

  it("the plate's ring fits the visible table at its home", () => {
    const p = HOME_L2.plate;
    const slack = visibleHalfWidth(p.d) - (Math.abs(p.x) + FOOTPRINT_R.plate + RING_MARGIN);
    expect(slack).toBeGreaterThanOrEqual(0);
    table.push({ plate: HOME_L2.plate, visibleSlackCm: +slack.toFixed(2) });
    if (process.env.ZONE_TABLE_OUT) writeFileSync(process.env.ZONE_TABLE_OUT, JSON.stringify(table, null, 1));
  });
});

// ---------------------------------------------------------------------------
// Session: setLevel, hint commands, scripted sessions.
// ---------------------------------------------------------------------------

/** The first point on a 1 cm grid, nearest the hint centre, that the resolver calls right. */
function rightPoint(step: Step, positions: Record<ObjectId, Pos>): Pos {
  if (step.rel === "give") return { x: FIXTURES.bean.x + 3, d: FIXTURES.bean.d + 3 };
  const z = hintZone(step, positions) as NonNullable<ReturnType<typeof hintZone>>;
  return { x: z.x, d: z.d };
}

function solveL2(h: ReturnType<typeof harness>, o: Order) {
  for (const step of o.steps) {
    const p = rightPoint(step, h.s.state().positions);
    h.grab(step.object);
    h.release(step.object, p.x, p.d);
  }
  h.advance(PUT_WAIT); // every level-2 order is a put/give: reward + glide + next order
}

function startLevel2() {
  const h = harness();
  h.input({ type: "start" });
  h.advance(1.7);
  h.input({ type: "openPanel" });
  h.input({ type: "setLevel", level: 2 });
  return h;
}

// A wrong drop that leaves the table's zones alone: the spoon, far to the right.
function badDrop(h: ReturnType<typeof harness>) {
  h.grab("spoon");
  return h.release("spoon", 22, 30);
}

describe("setLevel", () => {
  it("is panel-only: a no-op while the panel is closed; level defaults to 1", () => {
    const h = harness();
    expect(h.s.state().level).toBe(1);
    h.input({ type: "start" });
    h.advance(1.7);
    expect(h.input({ type: "setLevel", level: 2 })).toEqual([]);
    expect(h.s.state()).toMatchObject({ level: 1, orderId: "o01" });
  });

  it("closes the panel and restarts at the first order of level 2; no intro, no wordmark", () => {
    const h = harness();
    h.input({ type: "start" });
    h.advance(1.7);
    h.input({ type: "openPanel" });
    const out = h.input({ type: "setLevel", level: 2 });
    expect(types(out).indexOf("closePanel")).toBeLessThan(types(out).indexOf("playClip"));
    expect(ofType(out, "playClip").map((c) => c.clip)).toEqual([{ lang: "en", id: "o13" }]);
    expect(types(out)).not.toContain("popIn");
    expect(types(out)).not.toContain("showWordmark");
    expect(h.s.state()).toMatchObject({ level: 2, orderId: "o13", phase: "order", panelOpen: false, recap: false, hinted: [], wrongDrops: 0 });
    // the level-2 objects sit at HOME_L2
    expect(h.s.state().positions).toEqual(level2Home());
    expect(out).toContainEqual({ type: "glideHome", objects: expect.arrayContaining(["plate", "apple"]) });
  });

  it("restarts mid-order: hinted set and praise counter start fresh, objects glide home", () => {
    const h = harness();
    h.startAt(5);
    h.wrongDrop();
    h.wrongDrop();
    expect(h.s.state().hinted).toEqual(["o05"]);
    h.input({ type: "openPanel" });
    h.input({ type: "setLevel", level: 2 });
    expect(h.s.state().hinted).toEqual([]);
    solveL2(h, levelOrders(2)[0]);
    expect(clipIds(h.log).filter((i) => i.startsWith("praise")).slice(-1)).toEqual(["praise_1"]);
  });

  it("cancels pending timers of the old level (no stray next order)", () => {
    const h = harness();
    h.startAt(2);
    h.grab("cup");
    h.release("cup", 0, 0);
    h.input({ type: "openPanel" });
    h.input({ type: "setLevel", level: 2 });
    h.advance(3);
    expect(h.s.state().orderId).toBe("o13");
  });

  it("selecting the same level keeps the progress: closes the panel and replays the order, like a language pick", () => {
    const h = startLevel2();
    solveL2(h, levelOrders(2)[0]);
    badDrop(h);
    badDrop(h); // o14 hinted, slow replay
    expect(h.s.state()).toMatchObject({ orderId: "o14", hinted: ["o14"], wrongDrops: 2 });
    h.input({ type: "openPanel" });
    const out = h.input({ type: "setLevel", level: 2 });
    expect(types(out)).toContain("closePanel");
    expect(types(out)).not.toContain("glideHome");
    expect(ofType(out, "playClip").map((c) => c.clip)).toEqual([{ lang: "en", id: "o14" }]);
    expect(h.s.state()).toMatchObject({ level: 2, orderId: "o14", hinted: ["o14"], wrongDrops: 2, panelOpen: false });
    // the same on level 1
    const h1 = harness();
    h1.startAt(3);
    h1.input({ type: "openPanel" });
    expect(ofType(h1.input({ type: "setLevel", level: 1 }), "playClip").map((c) => c.clip)).toEqual([{ lang: "en", id: "o03" }]);
    expect(h1.s.state()).toMatchObject({ level: 1, orderId: "o03", panelOpen: false });
  });

  it("selecting the same level after the end starts it again", () => {
    const h = startLevel2();
    for (const o of levelOrders(2)) solveL2(h, o);
    expect(h.s.state().phase).toBe("ended");
    h.input({ type: "openPanel" });
    const out = h.input({ type: "setLevel", level: 2 });
    expect(out).toContainEqual({ type: "hideWordmark" });
    expect(h.s.state()).toMatchObject({ phase: "order", orderId: "o13", level: 2 });
  });

  it("selecting 1 from level 2 goes back to o01 and the level-1 home", () => {
    const h = startLevel2();
    solveL2(h, levelOrders(2)[0]);
    expect(h.s.state().orderId).toBe("o14");
    h.input({ type: "openPanel" });
    const out = h.input({ type: "setLevel", level: 1 });
    expect(h.s.state()).toMatchObject({ level: 1, orderId: "o01" });
    expect(h.s.state().positions).toEqual(HOME);
    expect(out).toContainEqual({ type: "glideHome", objects: expect.arrayContaining(["plate", "bowl"]) });
  });

  it("a restart from the ended state hides the wordmark and starts again", () => {
    const h = startLevel2();
    for (const o of levelOrders(2)) solveL2(h, o);
    expect(h.s.state().phase).toBe("ended");
    h.input({ type: "openPanel" });
    const out = h.input({ type: "setLevel", level: 1 });
    expect(out).toContainEqual({ type: "hideWordmark" });
    expect(h.s.state()).toMatchObject({ phase: "order", orderId: "o01", level: 1 });
  });

  it("an object in the hand when another level is picked glides to its new home", () => {
    const h = harness();
    h.input({ type: "start" });
    h.advance(1.7);
    h.grab("apple"); // o01: the take is done, apple still in the hand
    h.input({ type: "openPanel" });
    h.input({ type: "release", object: "apple", x: 5, d: 30, forced: true }); // the panel's forced release
    const out = h.input({ type: "setLevel", level: 2 });
    expect(out).toContainEqual({ type: "glideHome", objects: expect.arrayContaining(["apple"]) });
    expect(h.s.state().positions.apple).toEqual(level2Home().apple);
    // the real release after the panel is ignored (nothing held), and nothing breaks
    expect(h.release("apple", 5, 30)).toEqual([]);
    expect(h.s.state()).toMatchObject({ level: 2, orderId: "o13", phase: "order" });
  });

  it("an object in the hand on a same-level pick is settled like on a language pick", () => {
    const viaLevel = harness();
    const viaLang = harness();
    for (const h of [viaLevel, viaLang]) {
      h.input({ type: "start" });
      h.advance(1.7);
      h.grab("apple");
      h.input({ type: "openPanel" });
      h.input({ type: "release", object: "apple", x: 5, d: 30, forced: true });
    }
    const a = viaLevel.input({ type: "setLevel", level: 1 });
    const b = viaLang.input({ type: "setLanguage", lang: "en" });
    expect(a).toEqual(b);
    expect(viaLevel.s.state()).toEqual(viaLang.s.state());
  });

  it("keeps the language", () => {
    const h = harness();
    h.input({ type: "start" });
    h.advance(1.7);
    h.input({ type: "openPanel" });
    h.input({ type: "setLanguage", lang: "de" });
    h.input({ type: "openPanel" });
    expect(h.input({ type: "setLevel", level: 2 })).toContainEqual({ type: "playClip", clip: { lang: "de", id: "o13" } });
  });
});

describe("hint ladder on level 2", () => {
  function atOrder(id: string) {
    const h = startLevel2();
    for (const o of levelOrders(2)) {
      if (o.id === id) break;
      solveL2(h, o);
    }
    return h;
  }

  it("relation order: tags name object and reference, glow carries the zone", () => {
    const h = atOrder("o13");
    badDrop(h);
    badDrop(h);
    expect(badDrop(h)).toContainEqual({ type: "showTags", objects: ["apple", "cup"], lang: "en" });
    const glow = badDrop(h).find((c) => c.type === "glow");
    const zone = hintZone(levelOrders(2)[0].steps[0], h.s.state().positions);
    expect(glow).toEqual({ type: "glow", object: "apple", zone });
    expect(JSON.stringify(glow)).not.toContain("ring");
  });

  it("give order: glow rings the bean", () => {
    const h = atOrder("o16");
    badDrop(h);
    badDrop(h);
    expect(badDrop(h)).toContainEqual({ type: "showTags", objects: ["apple"], lang: "en" });
    expect(badDrop(h)).toContainEqual({ type: "glow", object: "apple", ring: "bean" });
  });

  it("relation order: each wrong drop after the glow re-emits it with the zone from the reference's current spot", () => {
    const h = atOrder("o13"); // apple next to the cup
    for (let i = 0; i < 4; i++) badDrop(h);
    // the player moves the reference: a wrong drop that also moves the cup
    h.grab("cup");
    const out = h.release("cup", -5, 40);
    expect(h.s.state().positions.cup).toEqual({ x: -5, d: 40 });
    const step = levelOrders(2)[0].steps[0];
    const zone = hintZone(step, h.s.state().positions);
    expect(zone).not.toEqual(hintZone(step, { ...h.s.state().positions, cup: level2Home().cup }));
    expect(ofType(out, "glow")).toEqual([{ type: "glow", object: "apple", zone }]);
    expect(ofType(badDrop(h), "glow")).toEqual([{ type: "glow", object: "apple", zone }]); // and on every later one
  });

  it("give order: no repeated glow after the fourth wrong drop", () => {
    const h = atOrder("o16");
    for (let i = 0; i < 4; i++) badDrop(h);
    expect(types(badDrop(h))).not.toContain("glow");
  });

  it("level 1: no repeated glow after the fourth wrong drop", () => {
    const h = harness();
    h.startAt(9);
    for (let i = 0; i < 4; i++) h.wrongDrop();
    expect(types(h.wrongDrop())).not.toContain("glow");
  });

  it("level-1 glow commands stay byte-identical", () => {
    const h = harness();
    h.startAt(9);
    h.wrongDrop();
    h.wrongDrop();
    h.wrongDrop();
    expect(JSON.stringify(h.wrongDrop().find((c) => c.type === "glow"))).toBe('{"type":"glow","object":"cup","ring":"plate"}');
  });

  it("the right object outside the zone is a wrong drop: it stays where released, no reward", () => {
    const h = atOrder("o13");
    h.grab("apple");
    const out = h.release("apple", -9, 70);
    expect(out).toContainEqual({ type: "place", object: "apple", x: -9, d: 70 });
    expect(h.s.state().wrongDrops).toBe(1);
    expect(ofType(out, "playSfx")).toHaveLength(0);
  });
});

describe("level 2 sessions", () => {
  it("o19 two-step: step 1 chimes, step 2 (give the cup) rewards; the apple rests where it was put", () => {
    const h = startLevel2();
    for (const o of levelOrders(2).slice(0, 6)) solveL2(h, o);
    expect(h.s.state().orderId).toBe("o19");
    const step1 = levelOrders(2)[6].steps[0];
    const p = rightPoint(step1, h.s.state().positions);
    h.grab("apple");
    expect(h.release("apple", p.x, p.d)).toContainEqual({ type: "playSfx", sfx: "step_chime" });
    expect(h.s.state()).toMatchObject({ stepIndex: 1 });
    expect(h.s.state().positions.apple).toEqual(p);
    h.grab("cup");
    const out2 = h.release("cup", FIXTURES.bean.x + 2, FIXTURES.bean.d + 2);
    expect(out2).toContainEqual({ type: "playSfx", sfx: "chime" });
    h.advance(PUT_WAIT);
    expect(h.s.state().orderId).toBe("o20");
    expect(h.s.state().positions).toEqual(level2Home()); // everything glided home
  });

  it("a give reward: the object rests at the bean, then glides home after the praise", () => {
    const h = startLevel2();
    for (const o of levelOrders(2).slice(0, 3)) solveL2(h, o);
    h.grab("apple");
    const out = h.release("apple", FIXTURES.bean.x + 3, FIXTURES.bean.d + 2);
    expect(out).toContainEqual({ type: "place", object: "apple", x: FIXTURES.bean.x + 3, d: FIXTURES.bean.d + 2 });
    expect(out).toContainEqual({ type: "playSfx", sfx: "chime" });
    expect(clipIds(out)).toEqual([]); // #96: the praise waits for the chime
    const after = h.advance(TIMING.rewardGlideAfter + 0.1);
    expect(after).toContainEqual({ type: "glideHome", objects: expect.arrayContaining(["apple"]) });
    expect(clipIds(after)).toEqual([expect.stringMatching(/^praise_/)]); // CHIME_SECONDS in, before the glide home is done
    expect(h.s.state().positions.apple).toEqual(HOME_L2.apple);
    // the next order starts PUT_NEXT_AFTER + CHIME_SECONDS (2.6 s) after the drop; t is now 0.6
    const nextAt = PUT_NEXT_AFTER + CHIME_SECONDS;
    expect(clipIds(h.advance(nextAt - TIMING.rewardGlideAfter - 0.1 - 0.1))).toEqual([]);
    expect(clipIds(h.advance(0.2))).toEqual(["o17"]);
  });

  it("recap within level 2 replays only hinted level-2 orders, then closes", () => {
    const h = startLevel2();
    for (const o of levelOrders(2)) {
      if (o.id === "o15" || o.id === "o19") {
        badDrop(h);
        badDrop(h);
        // put the spoon back before solving (a wrong drop leaves it where it fell)
        h.input({ type: "grab", object: "spoon" });
        h.input({ type: "release", object: "spoon", x: HOME_L2.spoon.x, d: HOME_L2.spoon.d });
      }
      solveL2(h, o);
    }
    expect(h.s.state().hinted).toEqual(["o15", "o19"]);
    expect(clipIds(h.log).slice(-1)).toEqual(["recap_intro"]);
    h.advance(3.1);
    expect(h.s.state()).toMatchObject({ recap: true, orderId: "o15", level: 2 });
    solveL2(h, levelOrders(2)[2]);
    expect(h.s.state().orderId).toBe("o19");
    solveL2(h, levelOrders(2)[6]);
    expect(clipIds(h.log).filter((i) => !i.startsWith("praise")).slice(-4)).toEqual(["recap_intro", "o15", "o19", "closing"]);
    expect(h.s.state().phase).toBe("ended");
  });

  it("full scripted level-2 session: o13..o20 in order, then the closing line", () => {
    const h = startLevel2();
    for (const o of levelOrders(2)) {
      expect(h.s.state().orderId).toBe(o.id);
      solveL2(h, o);
    }
    expect(clipIds(h.log).filter((i) => !i.startsWith("praise")).slice(-9)).toEqual([...LEVELS[2], "closing"]);
    const sfx = ofType(h.log, "playSfx").map((c) => c.sfx);
    expect(sfx.filter((s) => s === "chime")).toHaveLength(8);
    expect(sfx.filter((s) => s === "step_chime")).toHaveLength(2);
    expect(h.s.state()).toMatchObject({ phase: "ended", hinted: [] });
    expect(ofType(h.log, "end")).toHaveLength(1);
    for (const c of ofType(h.log, "playClip")) expect(CLIP_TEXT[c.clip.lang][c.clip.id].length).toBeGreaterThan(0);
  });
});
