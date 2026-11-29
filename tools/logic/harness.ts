// Shared test harness: drives a core session the way the scene adapter will.

import { CHIME_SECONDS } from "../../Assets/Scripts/core/commands";
import type { Command } from "../../Assets/Scripts/core/commands";
import { PUT_NEXT_AFTER, TIMING } from "../../Assets/Scripts/core/layout";
import { levelOrders } from "../../Assets/Scripts/core/orders";
import type { ClipId, Lang, ObjectId, Order } from "../../Assets/Scripts/core/orders";
import { createSession } from "../../Assets/Scripts/core/session";
import type { Input } from "../../Assets/Scripts/core/session";

// How long to wait after a right drop for the next order to start (#96: the praise waits
// for the chime, so both reward timelines are CHIME_SECONDS longer), with a 0.1 s margin.
export const PUT_WAIT = PUT_NEXT_AFTER + CHIME_SECONDS + 0.1;
export const TAKE_WAIT = CHIME_SECONDS + TIMING.takeNextAfterRelease + 0.1; // let go at once

export function harness() {
  const s = createSession();
  const log: Command[] = [];
  const h = {
    s,
    log,
    input(e: Input): Command[] {
      const c = s.input(e);
      log.push(...c);
      return c;
    },
    advance(seconds: number, dt = 0.05): Command[] {
      const out: Command[] = [];
      let t = 0;
      while (t < seconds - 1e-9) {
        const step = Math.min(dt, seconds - t);
        out.push(...s.tick(step));
        t += step;
      }
      log.push(...out);
      return out;
    },
    grab(object: ObjectId) {
      return h.input({ type: "grab", object });
    },
    release(object: ObjectId, x: number, d: number) {
      return h.input({ type: "release", object, x, d });
    },
    /** A wrong drop: any release of the apple/cup far from every container. */
    wrongDrop(object: ObjectId = "apple") {
      h.grab(object);
      return h.release(object, -50, 70);
    },
    finished(id: ClipId, lang: Lang = "en") {
      return h.input({ type: "clipFinished", clip: { lang, id } });
    },
    solve(o: Order) {
      for (const step of o.steps) {
        h.grab(step.object);
        if (step.container) {
          const c = s.state().positions[step.container];
          h.release(step.object, c.x, c.d);
        } else h.release(step.object, 0, 0);
      }
      h.advance(o.kind === "take" ? TAKE_WAIT : PUT_WAIT);
    },
    /** Start the lens and solve orders 1..n-1, leaving order n playing. */
    startAt(n: number) {
      h.input({ type: "start" });
      h.advance(1.7);
      for (const o of levelOrders(1).slice(0, n - 1)) h.solve(o);
    },
  };
  return h;
}

export const ofType = <T extends Command["type"]>(cs: Command[], type: T) =>
  cs.filter((c): c is Extract<Command, { type: T }> => c.type === type);
export const clipIds = (cs: Command[]) => ofType(cs, "playClip").map((c) => c.clip.id);
export const types = (cs: Command[]) => cs.map((c) => c.type);
