// Tiny frame-driven tweens for presentation only (pop-in, hops, pulses).
// The director calls step(dt) once per frame.

type Job = { t: number; dur: number; delay: number; fn: (k: number) => void; done?: () => void };

export class Tweens {
  private jobs: Job[] = [];

  // fn receives progress 0..1 every frame from start to end (inclusive of 1).
  run(dur: number, fn: (k: number) => void, delay: number = 0, done?: () => void): void {
    this.jobs.push({ t: 0, dur: Math.max(dur, 1e-3), delay, fn, done });
  }

  step(dt: number): void {
    const keep: Job[] = [];
    for (const j of this.jobs) {
      if (j.delay > 0) {
        j.delay -= dt;
        if (j.delay > 0) {
          keep.push(j);
          continue;
        }
      }
      j.t = Math.min(j.dur, j.t + dt);
      const k = j.t / j.dur;
      j.fn(k);
      if (k < 1) keep.push(j);
      else if (j.done) j.done();
    }
    this.jobs = keep;
  }
}

// A hop: height offset over progress k, a single arc with a small second bounce.
export function hopOffset(k: number, height: number): number {
  if (k < 0.7) return height * Math.sin((k / 0.7) * Math.PI);
  return height * 0.25 * Math.sin(((k - 0.7) / 0.3) * Math.PI);
}

// Overshooting ease for pop-in scale.
export function easeOutBack(k: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
}
