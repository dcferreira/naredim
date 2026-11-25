import { describe, expect, it } from "vitest";
import { fadeStep } from "../../Assets/Scripts/art/artMath";

describe("fadeStep (the wordmark's fade)", () => {
  const dt = 1 / 60;
  const run = (from: number, target: number, frames: number): number[] => {
    const out: number[] = [];
    let a = from;
    for (let i = 0; i < frames; i++) out.push((a = fadeStep(a, target, dt, 0.4, 0.5)));
    return out;
  };

  it("fades in over 0.4 s and then holds at exactly 1", () => {
    const a = run(0, 1, 60);
    expect(a[23]).toBeLessThan(1); // 0.4 s is 24 frames
    expect(a.slice(25).every((x) => x === 1)).toBe(true);
  });

  it("fades out over 0.5 s and then holds at exactly 0", () => {
    const a = run(1, 0, 60);
    expect(a[28]).toBeGreaterThan(0); // 0.5 s is 30 frames
    expect(a.slice(31).every((x) => x === 0)).toBe(true);
  });

  it("turns around from where it is", () => {
    expect(fadeStep(0.5, 1, dt, 0.4, 0.5)).toBeCloseTo(0.5 + dt / 0.4);
    expect(fadeStep(0.5, 0, dt, 0.4, 0.5)).toBeCloseTo(0.5 - dt / 0.5);
  });
});
