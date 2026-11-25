// The drop points the Level 2 LEAF scenarios use (Assets/Scripts/leaf/NaredimLeafSupport.ts:
// relationPoint, wrongSidePoint, beanSpot) are written out here from the design numbers and
// played through the real session, so a scenario cannot fail in the lens because its own
// points were never right. LEAF runs only in Lens Studio; this is the node-side check.
import { describe, expect, it } from "vitest";
import { FIXTURES, FOOTPRINT_R, RELATION_ZONE } from "../../Assets/Scripts/core/layout";
import type { Pos } from "../../Assets/Scripts/core/layout";
import { levelOrders } from "../../Assets/Scripts/core/orders";
import type { ObjectId, Rel } from "../../Assets/Scripts/core/orders";
import { createSession } from "../../Assets/Scripts/core/session";

// Same formulas as the support file.
const mid = (ref: ObjectId) => FOOTPRINT_R[ref] + (RELATION_ZONE.gapMin + RELATION_ZONE.gapMax) / 2;
function relationPoint(rel: Rel, ref: Pos, refId: ObjectId): Pos {
  if (rel === "nextTo") return { x: ref.x + mid(refId), d: ref.d };
  if (rel === "behind") return { x: ref.x, d: ref.d + mid(refId) };
  return { x: ref.x, d: ref.d - mid(refId) };
}
const beanSpot = (): Pos => ({ x: FIXTURES.bean.x + 3, d: FIXTURES.bean.d + 3 });

function level2Session() {
  const s = createSession();
  s.input({ type: "start" });
  s.tick(2);
  s.input({ type: "openPanel" });
  s.input({ type: "setLevel", level: 2 });
  return s;
}

describe("the Level 2 scenarios' drop points", () => {
  it("solve o13-o20 in order, by hand, with no wrong drop", () => {
    const s = level2Session();
    for (const o of levelOrders(2)) {
      expect(s.state().orderId).toBe(o.id);
      for (const step of o.steps) {
        const p = step.rel === "give" ? beanSpot() : relationPoint(step.rel as Rel, s.state().positions[step.container as ObjectId], step.container as ObjectId);
        s.input({ type: "grab", object: step.object });
        s.input({ type: "release", object: step.object, x: p.x, d: p.d });
        expect(s.state().wrongDrops, `${o.id}: wrong drop at ${JSON.stringify(p)}`).toBe(0);
      }
      s.tick(5);
    }
    expect(s.state().phase).toBe("ended");
  });

  it("the wrong side is wrong, the wrong object at the bean is wrong, four wrong drops reach a zone glow", () => {
    const s = level2Session();
    // o13..o14 by hand
    for (const id of ["o13", "o14"]) {
      const o = levelOrders(2).find((x) => x.id === id)!;
      const st = o.steps[0];
      const p = relationPoint(st.rel as Rel, s.state().positions[st.container as ObjectId], st.container as ObjectId);
      s.input({ type: "grab", object: st.object });
      s.input({ type: "release", object: st.object, x: p.x, d: p.d });
      s.tick(5);
    }
    expect(s.state().orderId).toBe("o15"); // cup behind the bowl
    const bowl = s.state().positions.bowl;
    const front = relationPoint("inFrontOf", bowl, "bowl");
    const cmds = [];
    for (let i = 0; i < 4; i++) {
      s.input({ type: "grab", object: "cup" });
      cmds.push(...s.input({ type: "release", object: "cup", x: front.x, d: front.d }));
    }
    expect(s.state().wrongDrops).toBe(4);
    const glow = cmds.filter((c) => c.type === "glow");
    expect(glow).toHaveLength(1);
    const zone = (glow[0] as { zone?: { x: number; d: number } }).zone;
    expect(zone).toBeDefined();
    expect(Math.abs((zone as Pos).x - bowl.x)).toBeLessThan(1);
    expect(Math.abs((zone as Pos).d - (bowl.d + FOOTPRINT_R.bowl + FOOTPRINT_R.cup + 3))).toBeLessThan(1);
    // o16 give: a cup at the bean is wrong
    const back = relationPoint("behind", bowl, "bowl");
    s.input({ type: "grab", object: "cup" });
    s.input({ type: "release", object: "cup", x: back.x, d: back.d });
    s.tick(5);
    expect(s.state().orderId).toBe("o16");
    const b = beanSpot();
    s.input({ type: "grab", object: "cup" });
    s.input({ type: "release", object: "cup", x: b.x, d: b.d });
    expect(s.state().wrongDrops).toBe(1);
    expect(s.state().orderId).toBe("o16");
  });
});
