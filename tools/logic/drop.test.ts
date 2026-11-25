import { describe, expect, it } from "vitest";
import { resolveDrop } from "../../Assets/Scripts/core/drop";
import { HOME } from "../../Assets/Scripts/core/layout";
import type { ObjectId, Step } from "../../Assets/Scripts/core/orders";

const positions = () => ({ ...HOME }) as Record<ObjectId, { x: number; d: number }>;
const onPlate: Step = { object: "apple", container: "plate" };
const inBowl: Step = { object: "apple", container: "bowl" };
const spoonInCup: Step = { object: "spoon", container: "cup" };
const cupOnPlate: Step = { object: "cup", container: "plate" };

describe("resolveDrop: on/in rules (design.md §4)", () => {
  it("on the plate counts within 11 cm and rests at the release point", () => {
    const p = HOME.plate;
    expect(resolveDrop(onPlate, "apple", p.x + 11, p.d, positions())).toEqual({
      result: "right",
      place: { x: p.x + 11, d: p.d },
    });
    expect(resolveDrop(onPlate, "apple", p.x + 11.01, p.d, positions()).result).toBe("wrong");
  });

  it("measures straight-line distance in x and d", () => {
    const p = HOME.plate;
    expect(resolveDrop(onPlate, "apple", p.x + 7.7, p.d + 7.7, positions()).result).toBe("right"); // 10.89
    expect(resolveDrop(onPlate, "apple", p.x + 7.8, p.d + 7.8, positions()).result).toBe("wrong"); // 11.03
  });

  it("in the bowl counts within 6.5 cm and snaps to the bowl centre", () => {
    const b = HOME.bowl;
    expect(resolveDrop(inBowl, "apple", b.x + 6.5, b.d, positions())).toEqual({
      result: "right",
      place: { x: b.x, d: b.d },
    });
    expect(resolveDrop(inBowl, "apple", b.x + 6.6, b.d, positions()).result).toBe("wrong");
  });

  it("the spoon in the cup counts within 6 cm and snaps in standing at 20 degrees", () => {
    const c = HOME.cup;
    expect(resolveDrop(spoonInCup, "spoon", c.x, c.d + 6, positions())).toEqual({
      result: "right",
      place: { x: c.x, d: c.d, tiltDeg: 20 },
    });
    expect(resolveDrop(spoonInCup, "spoon", c.x, c.d + 6.1, positions()).result).toBe("wrong");
  });

  it("the cup on the plate counts within 11 cm and rests at the release point", () => {
    const p = HOME.plate;
    expect(resolveDrop(cupOnPlate, "cup", p.x - 10, p.d + 3, positions())).toEqual({
      result: "right",
      place: { x: p.x - 10, d: p.d + 3 },
    });
  });

  it("uses the container's current centre, not its home", () => {
    const pos = positions();
    pos.plate = { x: 30, d: 60 };
    expect(resolveDrop(onPlate, "apple", 35, 60, pos).result).toBe("right");
    expect(resolveDrop(onPlate, "apple", HOME.plate.x, HOME.plate.d, pos).result).toBe("wrong");
  });

  it("a wrong drop in range of the container is wrong when the object is not the step's object", () => {
    const c = HOME.cup;
    expect(resolveDrop(spoonInCup, "apple", c.x, c.d, positions())).toEqual({
      result: "wrong",
      place: { x: c.x, d: c.d },
    });
  });

  it("a take step never resolves by release", () => {
    expect(resolveDrop({ object: "apple" }, "apple", 0, 40, positions()).result).toBe("wrong");
  });
});

describe("resolveDrop: off the table", () => {
  it.each([
    [60.1, 40],
    [-60.1, 40],
    [0, -0.1],
    [0, 80.1],
  ])("(%f, %f) is off the table and has no placement", (x, d) => {
    expect(resolveDrop(onPlate, "apple", x, d, positions())).toEqual({ result: "offTable" });
  });

  it.each([
    [60, 80],
    [-60, 0],
  ])("(%f, %f) on the table edge is still on the table", (x, d) => {
    expect(resolveDrop(onPlate, "apple", x, d, positions()).result).toBe("wrong");
  });
});
