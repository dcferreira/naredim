// Random order of the orders: createSession({ random }) shuffles within each difficulty
// tier (the order kind: take, then put, then two-step). Without `random` the order is the
// fixed one. Tests drive the real session with a seeded PRNG, like the lens will with
// Math.random.
import { describe, expect, it } from "vitest";
import { FIXTURES, FOOTPRINT_R, RELATION_ZONE } from "../../Assets/Scripts/core/layout";
import type { Pos } from "../../Assets/Scripts/core/layout";
import { LEVELS, OBJECT_IDS, ORDERS, levelOrders, shuffledLevelOrders } from "../../Assets/Scripts/core/orders";
import type { Level, ObjectId, Order, OrderId, OrderKind, Rel } from "../../Assets/Scripts/core/orders";
import { createSession } from "../../Assets/Scripts/core/session";
import type { Session } from "../../Assets/Scripts/core/session";

// mulberry32: a small seeded PRNG returning values in [0, 1).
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

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const RANK: Record<OrderKind, number> = { take: 0, put: 1, two: 2 };
const kindOf = (id: OrderId) => (ORDERS.find((o) => o.id === id) as Order).kind;
const canonical = (level: Level) => LEVELS[level].slice();

// The same drop points the Level 2 scenarios use (leaf-l2-points.test.ts).
const mid = (ref: ObjectId) => FOOTPRINT_R[ref] + (RELATION_ZONE.gapMin + RELATION_ZONE.gapMax) / 2;
function relationPoint(rel: Rel, ref: Pos, refId: ObjectId): Pos {
  if (rel === "nextTo") return { x: ref.x + mid(refId), d: ref.d };
  if (rel === "behind") return { x: ref.x, d: ref.d + mid(refId) };
  return { x: ref.x, d: ref.d - mid(refId) };
}
const beanSpot = (): Pos => ({ x: FIXTURES.bean.x + 3, d: FIXTURES.bean.d + 3 });

function started(opts?: { random?: () => number }, level: Level = 1): Session {
  const s = createSession(opts);
  s.input({ type: "start" });
  s.tick(2);
  if (level === 2) {
    s.input({ type: "openPanel" });
    s.input({ type: "setLevel", level: 2 });
  }
  return s;
}

function solve(s: Session, o: Order) {
  for (const step of o.steps) {
    s.input({ type: "grab", object: step.object });
    let p: Pos = { x: 0, d: 0 };
    if (step.rel === "give") p = beanSpot();
    else if (step.rel) p = relationPoint(step.rel, s.state().positions[step.container as ObjectId], step.container as ObjectId);
    else if (step.container) p = s.state().positions[step.container];
    s.input({ type: "release", object: step.object, x: p.x, d: p.d });
  }
  s.tick(5);
}

// Plays the whole session; `hintAt` lists the play positions that get two wrong drops first.
// Returns the orders in the order they were presented (the recap included).
function play(s: Session, hintAt: number[] = []) {
  const played: OrderId[] = [];
  const advanced: boolean[] = [];
  for (let guard = 0; guard < 200 && s.state().phase !== "ended"; guard++) {
    const st = s.state();
    if (st.phase !== "order") {
      s.tick(1);
      continue;
    }
    const o = ORDERS.find((x) => x.id === st.orderId) as Order;
    const n = played.length;
    played.push(o.id);
    if (hintAt.includes(n) && !st.recap) {
      const other = OBJECT_IDS.find((id) => id !== o.steps[0].object) as ObjectId;
      for (let i = 0; i < 2; i++) {
        s.input({ type: "grab", object: other });
        s.input({ type: "release", object: other, x: -50, d: 70 });
      }
    }
    solve(s, o);
    // The first attempt must have finished the order: it is no longer the active one.
    const after = s.state();
    advanced.push(!(after.phase === "order" && after.orderId === o.id));
  }
  return { played, advanced, ended: s.state().phase === "ended" };
}

describe("shuffledLevelOrders", () => {
  it("returns a fresh array of the level's orders and leaves ORDERS and LEVELS alone", () => {
    const before = ORDERS.map((o) => o.id);
    const l1 = LEVELS[1].slice();
    const out = shuffledLevelOrders(1, seeded(3));
    expect(out).not.toBe(ORDERS);
    expect(out.map((o) => o.id).sort()).toEqual(canonical(1).sort());
    expect(ORDERS.map((o) => o.id)).toEqual(before);
    expect(LEVELS[1]).toEqual(l1);
  });

  it("a random() of exactly 0 or exactly 1 stays in range and still covers every order once", () => {
    for (const level of [1, 2] as Level[]) {
      for (const r of [() => 0, () => 1, () => 0.999999999]) {
        expect(shuffledLevelOrders(level, r).map((o) => o.id).sort()).toEqual(canonical(level).sort());
      }
    }
  });
});

describe("a shuffled session", () => {
  for (const level of [1, 2] as Level[]) {
    describe(`level ${level}`, () => {
      it("covers every order of the level exactly once, for every seed", () => {
        for (const seed of SEEDS) {
          const { played, ended } = play(started({ random: seeded(seed) }, level));
          expect(ended, `seed ${seed}`).toBe(true);
          expect(played.slice().sort(), `seed ${seed}`).toEqual(canonical(level).sort());
        }
      });

      it("keeps the tier order: take, then put, then two-step", () => {
        for (const seed of SEEDS) {
          const { played } = play(started({ random: seeded(seed) }, level));
          const ranks = played.map((id) => RANK[kindOf(id)]);
          expect(ranks, `seed ${seed}`).toEqual(ranks.slice().sort((a, b) => a - b));
        }
      });

      it("is not the fixed order for at least some seeds, and every tier moves for some seed", () => {
        const seqs = SEEDS.map((seed) => play(started({ random: seeded(seed) }, level)).played);
        expect(seqs.some((p) => p.join() !== canonical(level).join())).toBe(true);
        for (const kind of ["take", "put", "two"] as OrderKind[]) {
          const ids = canonical(level).filter((id) => kindOf(id) === kind);
          if (ids.length < 2) continue;
          expect(
            seqs.some((p) => p.filter((id) => kindOf(id) === kind).join() !== ids.join()),
            `tier ${kind}`,
          ).toBe(true);
        }
      });

      it("solves every order at the first attempt, in any order: orders do not depend on each other", () => {
        for (const seed of SEEDS) {
          const { advanced, played, ended } = play(started({ random: seeded(seed) }, level));
          expect(ended, `seed ${seed}`).toBe(true);
          expect(advanced.length, `seed ${seed}`).toBe(canonical(level).length);
          expect(advanced.every(Boolean), `seed ${seed}`).toBe(true);
          expect(played.length, `seed ${seed}`).toBe(canonical(level).length);
        }
      });

      it("is the fixed order when no random is given", () => {
        expect(play(started(undefined, level)).played).toEqual(canonical(level));
        expect(play(started({}, level)).played).toEqual(canonical(level));
      });
    });
  }

  it("is deterministic for a fixed seed, and a different seed gives a different order", () => {
    const a = play(started({ random: seeded(5) })).played;
    const b = play(started({ random: seeded(5) })).played;
    expect(a).toEqual(b);
    const c = play(started({ random: seeded(6) })).played;
    expect(c).not.toEqual(a);
  });

  it("setLevel reshuffles from the injected random, within the new level", () => {
    let drawn = 0;
    const r = seeded(11);
    const s = started({ random: () => (drawn++, r()) });
    const atCreate = drawn;
    expect(atCreate).toBeGreaterThan(0);
    // The expected L2 order: the same stream, advanced past what creation used.
    const stream = seeded(11);
    for (let i = 0; i < atCreate; i++) stream();
    const expected = shuffledLevelOrders(2, stream).map((o) => o.id);
    s.input({ type: "openPanel" });
    s.input({ type: "setLevel", level: 2 });
    expect(drawn).toBeGreaterThan(atCreate);
    const { played } = play(s);
    expect(played).toEqual(expected);
    expect(played.slice().sort()).toEqual(canonical(2).sort());
  });

  it("setLevel back to level 1 reshuffles level 1 as well", () => {
    let drawn = 0;
    const r = seeded(12);
    const s = started({ random: () => (drawn++, r()) }, 2);
    const before = drawn;
    s.input({ type: "openPanel" });
    s.input({ type: "setLevel", level: 1 });
    expect(drawn).toBeGreaterThan(before);
    const { played, ended } = play(s);
    expect(ended).toBe(true);
    expect(played.slice().sort()).toEqual(canonical(1).sort());
  });

  it("a setLevel after the end starts the level again with a fresh shuffle", () => {
    let drawn = 0;
    const r = seeded(13);
    const s = started({ random: () => (drawn++, r()) });
    play(s);
    const before = drawn;
    s.input({ type: "openPanel" });
    s.input({ type: "setLevel", level: 1 });
    expect(drawn).toBeGreaterThan(before);
    expect(play(s).played.slice().sort()).toEqual(canonical(1).sort());
  });
});

describe("the recap", () => {
  for (const level of [1, 2] as Level[]) {
    it(`level ${level}: replays the hinted orders in the order they were played`, () => {
      const n = canonical(level).length;
      const diffs: boolean[] = [];
      for (const seed of SEEDS) {
        const first = play(started({ random: seeded(seed) }, level), []).played;
        const hintAt = [1, n - 1, 0].slice(0, 3);
        const run = play(started({ random: seeded(seed) }, level), hintAt);
        // Same seed, same first pass: the hinted orders are the ones at those play positions.
        expect(run.played.slice(0, n)).toEqual(first);
        const hinted = hintAt.map((i) => first[i]);
        const recap = run.played.slice(n);
        const inPlayOrder = first.filter((id) => hinted.includes(id));
        expect(recap, `seed ${seed}`).toEqual(inPlayOrder);
        diffs.push(recap.join() !== canonical(level).filter((id) => hinted.includes(id)).join());
      }
      // For some seed the recap differs from the canonical order, so the check can fail.
      expect(diffs.some(Boolean)).toBe(true);
    });
  }

  it("without random the recap order is the fixed one, as before", () => {
    const run = play(started(), [0, 7]);
    expect(run.played.slice(12)).toEqual(["o01", "o08"]);
  });
});
