// The LEAF scenarios c1-c8 must pass whether or not the shuffle is on, so they pick their drops
// from the ACTIVE order, never from an order number. LEAF only runs inside Lens Studio, so this
// node test checks the strategies the scenarios use against the real session, over many seeds
// and in both modes (no random source = fixed order; seeded random = shuffled within tiers).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FIXTURES, FOOTPRINT_R, RELATION_ZONE, homeFor } from "../../Assets/Scripts/core/layout";
import type { Pos } from "../../Assets/Scripts/core/layout";
import { OBJECT_IDS, ORDERS, levelOrders } from "../../Assets/Scripts/core/orders";
import type { Level, ObjectId, Order, OrderId, Rel } from "../../Assets/Scripts/core/orders";
import { createSession } from "../../Assets/Scripts/core/session";
import type { Session } from "../../Assets/Scripts/core/session";
import { clipIds } from "./harness";

const SUPPORT = readFileSync(
  join(__dirname, "..", "..", "Assets", "Scripts", "leaf", "NaredimLeafSupport.ts"),
  "utf8",
);

// ---- the strategies, as the scenarios use them (the support file must carry the same text) ----
function wrongObjectFor(o: Order): ObjectId {
  const used = o.steps.flatMap((s) => (s.container ? [s.object, s.container] : [s.object]));
  for (const id of OBJECT_IDS) if (used.indexOf(id) < 0) return id;
  throw new Error("no wrong object");
}

const bodyOf = (src: string, name: string): string => {
  const at = src.indexOf(`function ${name}(`);
  if (at < 0) return "";
  const open = src.indexOf("{", src.indexOf(")", at));
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === "{") depth++;
    if (src[i] === "}" && --depth === 0) return src.slice(open + 1, i).replace(/__vite_ssr_import_\d+__\./g, "").replace(/[()\s;]+/g, " ").trim();
  }
  return "";
};

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MODES: { name: string; opts: (seed: number) => { random?: () => number } }[] = [
  { name: "shuffle off", opts: () => ({}) },
  { name: "shuffle on", opts: (seed) => ({ random: seeded(seed) }) },
];
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const byId = (id: OrderId | null) => ORDERS.find((o) => o.id === id) as Order;
const beanSpot = (): Pos => ({ x: FIXTURES.bean.x + 3, d: FIXTURES.bean.d + 3 });
const FAR: Pos = { x: -50, d: 70 };

function started(opts: { random?: () => number }, level: Level): Session {
  const s = createSession(opts);
  s.input({ type: "start" });
  s.tick(2);
  if (level === 2) {
    s.input({ type: "openPanel" });
    s.input({ type: "setLevel", level: 2 });
    s.tick(5);
  }
  return s;
}

function drop(s: Session, object: ObjectId, p: Pos) {
  s.input({ type: "grab", object });
  return s.input({ type: "release", object, x: p.x, d: p.d });
}

const mid = (ref: ObjectId) => FOOTPRINT_R[ref] + (RELATION_ZONE.gapMin + RELATION_ZONE.gapMax) / 2;
function relationPoint(rel: Rel, ref: Pos, refId: ObjectId): Pos {
  if (rel === "nextTo") return { x: ref.x + mid(refId), d: ref.d };
  if (rel === "behind") return { x: ref.x, d: ref.d + mid(refId) };
  return { x: ref.x, d: ref.d - mid(refId) };
}

// Where the right drop for a step goes (the resolver's own zones are used by the scenarios' maths
// in leaf-l2-points.test.ts; here only "right" matters, so use the container / bean / zone spot).
function rightPoint(s: Session, step: Order["steps"][number]): Pos {
  if (step.rel === "give") return beanSpot();
  const ref = step.container ? s.state().positions[step.container] : { x: 0, d: 0 };
  if (step.rel && step.container) return relationPoint(step.rel, ref, step.container);
  return ref;
}

describe("the support file carries the order-agnostic helpers", () => {
  for (const name of ["activeOrder", "untilFirstOrder", "untilOrderAfter", "wrongObjectFor", "solveL2Until"]) {
    it(`exports ${name}`, () => {
      expect(SUPPORT.includes(`export function ${name}(`) || SUPPORT.includes(`export async function ${name}(`)).toBe(true);
    });
  }
  it("wrongObjectFor in the support file is the strategy tested here", () => {
    expect(bodyOf(SUPPORT, "wrongObjectFor")).toBe(bodyOf(wrongObjectFor.toString(), "wrongObjectFor"));
  });
  it("requireFreshLens no longer pins o01", () => {
    expect(bodyOf(SUPPORT, "requireFreshLens").includes('"o01"')).toBe(false);
  });
});

describe("wrongObjectFor never solves or advances the active order", () => {
  for (const level of [1, 2] as Level[]) {
    for (const mode of MODES) {
      it(`level ${level}, ${mode.name}: every order, at the home positions`, () => {
        let seen = 0;
        for (const seed of SEEDS) {
          const s = started(mode.opts(seed), level);
          for (let guard = 0; guard < 40 && s.state().phase !== "ended"; guard++) {
            const st = s.state();
            if (st.phase !== "order") {
              s.tick(1);
              continue;
            }
            const o = byId(st.orderId);
            const home = homeFor(level);
            expect(st.positions.apple, "props at home before the check").toEqual(home.apple);
            const wrong = wrongObjectFor(o);
            expect(o.steps.some((x) => x.object === wrong || x.container === wrong)).toBe(false);
            // Every place a scenario drops the wrong object: far away, on the container, at the bean.
            const step = o.steps[0];
            const spots: Pos[] = [FAR, beanSpot()];
            if (step.container) spots.push(st.positions[step.container]);
            for (const p of spots) {
              drop(s, wrong, p);
              s.tick(0.5);
              const now = s.state();
              expect(now.orderId, `${o.id} ${mode.name} seed ${seed}`).toBe(o.id);
              expect(now.stepIndex).toBe(0);
              expect(now.phase).toBe("order");
              // put the wrong object back so the next check starts from the home layout
              drop(s, wrong, home[wrong]);
              s.tick(0.5);
            }
            // Then solve it properly and move on.
            for (const st2 of o.steps) {
              drop(s, st2.object, rightPoint(s, st2));
            }
            s.tick(5);
            seen++;
          }
        }
        expect(seen).toBeGreaterThan(SEEDS.length * (level === 1 ? 10 : 6));
      });
    }
  }
});

describe("hints read from the active order", () => {
  for (const mode of MODES) {
    it(`${mode.name}: 2 wrong drops hint it, 3 show tags [object, container], 4 glow it`, () => {
      for (const seed of SEEDS) {
        const s = started(mode.opts(seed), 1);
        // c3 reaches the 8th order presented, c2/c2b the 6th: both are puts in every mode.
        for (let n = 1; n < 8; n++) {
          const o = byId(s.state().orderId);
          if (n === 6 || n === 8) expect(o.kind).toBe("put");
          for (const step of o.steps) drop(s, step.object, rightPoint(s, step));
          s.tick(5);
        }
        const o = byId(s.state().orderId);
        expect(o.kind).toBe("put");
        const step = o.steps[0];
        const all = [] as ReturnType<Session["input"]>[];
        for (let i = 0; i < 4; i++) all.push(drop(s, step.object, FAR));
        expect(clipIds(all[1])).toEqual([`${o.id}_slow`]);
        expect(s.state().hinted).toEqual([o.id]);
        const tags = all[2].find((c) => c.type === "showTags");
        expect(tags && tags.type === "showTags" && tags.objects).toEqual([step.object, step.container]);
        const glow = all[3].find((c) => c.type === "glow");
        expect(glow && glow.type === "glow" && [glow.object, glow.ring]).toEqual([step.object, step.container]);
      }
    });
  }
});

describe("c5: wrong drops on the 4th and 9th orders presented", () => {
  for (const mode of MODES) {
    it(`${mode.name}: hinted is the set of those two, the recap replays them in play order`, () => {
      for (const seed of SEEDS) {
        const s = started(mode.opts(seed), 1);
        const played: OrderId[] = [];
        for (let n = 1; n <= 12; n++) {
          const o = byId(s.state().orderId);
          played.push(o.id);
          if (n === 4 || n === 9) {
            const wrong = o.kind === "take" ? wrongObjectFor(o) : o.steps[0].object;
            drop(s, wrong, FAR);
            drop(s, wrong, FAR);
          }
          for (const step of o.steps) drop(s, step.object, rightPoint(s, step));
          s.tick(5);
        }
        const want = [played[3], played[8]];
        expect(byId(want[0]).kind).toBe("take");
        expect(byId(want[1]).kind).toBe("put");
        expect(s.state().hinted).toEqual(want.slice().sort());
        // The recap intro plays, then the orders come back in play order.
        const recap: OrderId[] = [];
        for (let guard = 0; guard < 30 && s.state().phase !== "ended"; guard++) {
          const st = s.state();
          if (st.phase !== "order") {
            s.tick(1);
            continue;
          }
          const o = byId(st.orderId);
          recap.push(o.id);
          for (const step of o.steps) drop(s, step.object, rightPoint(s, step));
          s.tick(5);
        }
        expect(recap, `seed ${seed}`).toEqual(want);
      }
    });
  }
});

describe("level 2 in either mode", () => {
  for (const mode of MODES) {
    it(`${mode.name}: o14, o15 and o16 come before o19 and o20, and o19 may be the last order`, () => {
      let lastIsO19 = false;
      let firstIsO13 = false;
      for (const seed of SEEDS) {
        const s = started(mode.opts(seed), 2);
        const played: OrderId[] = [];
        for (let guard = 0; guard < 20 && s.state().phase !== "ended"; guard++) {
          const st = s.state();
          if (st.phase !== "order") {
            s.tick(1);
            continue;
          }
          const o = byId(st.orderId);
          played.push(o.id);
          for (const step of o.steps) drop(s, step.object, rightPoint(s, step));
          s.tick(5);
        }
        expect(played.length).toBe(levelOrders(2).length);
        for (const id of ["o14", "o15", "o16"] as OrderId[]) expect(played.indexOf(id)).toBeLessThan(6);
        for (const id of ["o19", "o20"] as OrderId[]) expect(played.indexOf(id)).toBeGreaterThanOrEqual(6);
        expect(s.state().phase).toBe("ended");
        lastIsO19 ||= played[7] === "o19";
        firstIsO13 ||= played[0] === "o13";
      }
      // Shuffled: o19 is last for some seed, so c7 must cope with the session ending after it.
      if (mode.name === "shuffle on") expect(lastIsO19).toBe(true);
      expect(firstIsO13).toBe(true);
    });
  }
});
