// The Naredim session state machine (devpost/design.md §3).
//
// Engine-free and deterministic: time enters only through tick(dt), every
// input and tick returns the plain commands the adapter must execute, and the
// core is the authority on object positions (table frame, see layout.ts).

import { CHIME_SECONDS, PRAISE_GAP, PRAISE_SECONDS, SFX_SECONDS } from "./commands";
import type { ClipRef, Command } from "./commands";
import { hintZone, isOnTable, resolveDrop } from "./drop";
import { homeFor, PUT_NEXT_AFTER, TIMING } from "./layout";
import type { Pos } from "./layout";
import { ORDERS, OBJECT_IDS, PRAISE_COUNT, levelOrders, shuffledLevelOrders } from "./orders";
import type { Lang, Level, ObjectId, Order, OrderId, Step } from "./orders";

// When the next order starts, in seconds after the reward chime (#96, #105): the praise starts
// CHIME_SECONDS in and the next order never cuts it off (PRAISE_SECONDS + PRAISE_GAP after it).
// After a put the glide home sets a floor; after a take, so does takeNextAfterRelease, which
// is also kept from the release itself.
const PRAISE_SLOT = PRAISE_SECONDS + PRAISE_GAP;
export const PUT_NEXT_AT = CHIME_SECONDS + Math.max(PUT_NEXT_AFTER, PRAISE_SLOT);
export const TAKE_NEXT_AT = CHIME_SECONDS + Math.max(TIMING.takeNextAfterRelease, PRAISE_SLOT);

export type Input =
  | { type: "start" }
  | { type: "grab"; object: ObjectId }
  // forced: the release ended a manipulation the panel interrupted; it settles
  // where it is and never counts as a wrong drop.
  | { type: "release"; object: ObjectId; x: number; d: number; forced?: boolean }
  | { type: "pressRepeat" }
  | { type: "pressSlower" }
  | { type: "openPanel" }
  | { type: "closePanel" }
  | { type: "setLanguage"; lang: Lang }
  // Panel-only, like setLanguage: closes the panel and restarts at the first order of the level.
  | { type: "setLevel"; level: Level }
  // The Restart puck, shown only after the end: the level again from its first order.
  | { type: "restart" }
  | { type: "clipFinished"; clip: ClipRef };

export type Phase =
  | "idle" // before start
  | "intro" // start until the first order is spoken
  | "order" // an order is active and accepts grabs and drops
  | "takeHeld" // a take order is done, waiting for the object to be let go
  | "reward" // timed reward, glide home, quiet
  | "recapIntro" // recap intro clip, then the first recap order
  | "ended";

export type SessionState = {
  phase: Phase;
  lang: Lang;
  level: Level;
  orderId: OrderId | null;
  stepIndex: number;
  wrongDrops: number;
  hinted: OrderId[];
  panelOpen: boolean;
  positions: Record<ObjectId, Pos>;
  tagsActive: boolean;
  glowActive: boolean;
  recap: boolean;
  clock: number;
};

export type Session = {
  input(event: Input): Command[];
  tick(dtSeconds: number): Command[];
  state(): SessionState;
};

type Action = "hideWordmark" | "glideAll" | "nextOrder" | "praise" | "speakDeferred";
type Timer = { at: number; seq: number; action: Action };

const EPS = 1e-9;

function homePositions(level: Level): Record<ObjectId, Pos> {
  const home = homeFor(level);
  const p = {} as Record<ObjectId, Pos>;
  for (const id of OBJECT_IDS) p[id] = { x: home[id].x, d: home[id].d };
  return p;
}

// `random` turns the shuffle on: the orders of each difficulty tier come in a random order,
// drawn from it (it returns [0, 1), like Math.random). Without it the order is the fixed
// one. The core never draws random numbers itself, so it stays a pure function of its inputs.
export type SessionOptions = { random?: () => number };

export function createSession(opts: SessionOptions = {}): Session {
  const random = opts.random;
  const ordersFor = (lvl: Level): Order[] => (random ? shuffledLevelOrders(lvl, random) : levelOrders(lvl));
  let phase: Phase = "idle";
  let lang: Lang = "en";
  let level: Level = 1;
  let clock = 0;
  let seq = 0;
  let timers: Timer[] = [];
  let positions = homePositions(level);

  let queue: Order[] = ordersFor(level);
  let qi = -1;
  let recap = false;
  const hinted = new Set<OrderId>();
  let praiseCount = 0;

  let order: Order | null = null;
  let stepIndex = 0;
  let wrongDrops = 0;
  let tagsActive = false;
  let glowActive = false;
  let autoRepeatUsed = false;
  let idleElapsed: number | null = null;
  let currentClip: ClipRef | null = null;
  let takeObject: ObjectId | null = null;
  // The praise clip waiting for the reward chime to end (#96), and when that reward began.
  let pendingPraise = 1;
  let rewardAt = 0;
  // Objects currently in the hand, tracked in every phase (a grab or release is
  // only applied if it pairs with the other one).
  const held = new Set<ObjectId>();
  // Releases made while the panel was open: applied when the panel closes.
  const pendingReleases = new Map<ObjectId, Pos & { forced: boolean }>();
  let panelOpen = false;

  function schedule(after: number, action: Action) {
    timers.push({ at: clock + after, seq: seq++, action });
  }

  // #96: no spoken clip starts while an sfx sounds. Every batch of commands passes through
  // gate(): each sfx marks when it ends, and a clip that would start before then waits for it
  // (the newest waiting clip wins). An order clip that waited is dropped when it is due if its
  // order is no longer the active one (e.g. Repeat pressed just before the order was solved).
  let sfxUntil = -Infinity;
  let deferred: { clip: ClipRef; order: OrderId | null } | null = null;

  function gate(out: Command[], from = 0) {
    for (let i = from; i < out.length; i++) {
      const c = out[i];
      if (c.type === "playSfx") sfxUntil = Math.max(sfxUntil, clock + SFX_SECONDS[c.sfx]);
    }
    for (let i = from; i < out.length; i++) {
      const c = out[i];
      if (c.type !== "playClip" || clock >= sfxUntil - EPS) continue;
      out.splice(i--, 1);
      if (deferred === null) schedule(sfxUntil - clock, "speakDeferred");
      deferred = { clip: c.clip, order: phase === "order" && order ? order.id : null };
    }
  }

  function speakDeferred(out: Command[]) {
    const d = deferred;
    deferred = null;
    if (d === null) return;
    if (d.order !== null && (phase !== "order" || order === null || order.id !== d.order)) return;
    out.push({ type: "playClip", clip: d.clip }); // gated again: waits more if an sfx began since
  }

  function currentStep(): Step {
    return (order as Order).steps[stepIndex];
  }

  function stepObjects(step: Step): ObjectId[] {
    return step.container ? [step.object, step.container] : [step.object];
  }

  // A take step has neither a container nor a relation (a give step has a relation only).
  function isTake(step: Step): boolean {
    return step.container === undefined && step.rel === undefined;
  }

  function homeOf(id: ObjectId): Pos {
    const h = homeFor(level)[id];
    return { x: h.x, d: h.d };
  }

  function orderClip(slow: boolean): ClipRef {
    const id = (order as Order).id;
    return { lang, id: slow ? (`${id}_slow` as ClipRef["id"]) : id };
  }

  function playOrder(slow: boolean): Command {
    currentClip = orderClip(slow);
    idleElapsed = null; // restarts when this clip finishes
    return { type: "playClip", clip: currentClip };
  }

  function presentOrder(out: Command[]) {
    order = queue[qi];
    phase = "order";
    stepIndex = 0;
    wrongDrops = 0;
    tagsActive = false;
    glowActive = false;
    autoRepeatUsed = false;
    takeObject = null;
    out.push(playOrder(false));
  }

  function finish(out: Command[]) {
    phase = "ended";
    order = null;
    currentClip = null;
    out.push(
      { type: "playClip", clip: { lang, id: "closing" } },
      { type: "beanHop" },
      { type: "hopAll" },
      { type: "showWordmark" },
      { type: "end" },
    );
  }

  function nextOrder(out: Command[]) {
    qi++;
    if (qi < queue.length) return presentOrder(out);
    if (!recap && hinted.size > 0) {
      recap = true;
      // The hinted orders again, in the order they were played. The queue holds only the
      // current level's orders, so a hint from another level can never get in.
      queue = queue.filter((o) => hinted.has(o.id));
      qi = -1;
      phase = "recapIntro";
      order = null;
      currentClip = null;
      out.push({ type: "playClip", clip: { lang, id: "recap_intro" } });
      schedule(TIMING.recapIntro, "nextOrder");
      return;
    }
    finish(out);
  }

  // Every object glides home except the ones still in the hand.
  function glideAll(out: Command[]) {
    const objects = OBJECT_IDS.filter((id) => !held.has(id));
    for (const id of objects) positions[id] = homeOf(id);
    if (objects.length > 0) out.push({ type: "glideHome", objects });
  }

  function clearHints(out: Command[]) {
    if (tagsActive) out.push({ type: "hideTags" });
    if (glowActive) out.push({ type: "clearHints" });
    tagsActive = false;
    glowActive = false;
  }

  function reward(object: ObjectId, take: boolean, out: Command[]) {
    const praise = (praiseCount % PRAISE_COUNT) + 1;
    praiseCount++;
    currentClip = null;
    idleElapsed = null;
    // The praise waits for the chime to end (#96: sequenced, never mixed); it is spoken in
    // the language set when it fires, so a language pick in the gap is honoured.
    out.push({ type: "playSfx", sfx: "chime" }, { type: "sparkle", object }, { type: "beanHop" });
    pendingPraise = praise;
    rewardAt = clock;
    schedule(CHIME_SECONDS, "praise");
    if (take) {
      phase = "takeHeld";
      takeObject = object;
    } else {
      phase = "reward";
      schedule(TIMING.rewardGlideAfter, "glideAll");
      schedule(PUT_NEXT_AT, "nextOrder");
    }
  }

  function completeStep(object: ObjectId, take: boolean, out: Command[]) {
    const last = stepIndex === (order as Order).steps.length - 1;
    clearHints(out);
    stepIndex++;
    wrongDrops = 0;
    if (!last) {
      out.push({ type: "playSfx", sfx: "step_chime" });
      if (idleElapsed !== null) idleElapsed = 0;
      return;
    }
    reward(object, take, out);
  }

  function registerWrong(out: Command[]) {
    wrongDrops++;
    const step = currentStep();
    if (wrongDrops === 2) {
      hinted.add((order as Order).id);
      out.push(playOrder(true));
    } else if (wrongDrops === 3) {
      tagsActive = true;
      out.push({ type: "showTags", objects: stepObjects(step), lang });
    } else if (wrongDrops === 4) {
      glowActive = true;
      out.push(glowFor(step));
    } else if (wrongDrops > 4 && glowActive && step.rel !== undefined && step.rel !== "give") {
      // The player may have moved the reference: the spot follows it.
      out.push(glowFor(step));
    }
  }

  function glowFor(step: Step): Command {
    const glow: Command = { type: "glow", object: step.object };
    if (step.rel === "give") glow.ring = "bean";
    else if (step.rel !== undefined) {
      const zone = hintZone(step, positions);
      if (zone) glow.zone = zone;
    } else if (step.container) glow.ring = step.container;
    return glow;
  }

  // A release when no order is active: the object rests (or glides home), never a wrong drop.
  function settleFree(object: ObjectId, x: number, d: number, out: Command[]) {
    if (!isOnTable(x, d)) {
      positions[object] = homeOf(object);
      out.push({ type: "glideHome", objects: [object] });
    } else {
      positions[object] = { x, d };
      out.push({ type: "place", object, x, d });
    }
  }

  function onGrab(object: ObjectId, out: Command[]) {
    if (panelOpen) return;
    held.add(object);
    if (phase !== "order") return;
    if (idleElapsed !== null) idleElapsed = 0;
    const step = currentStep();
    if (isTake(step) && object === step.object) {
      completeStep(object, true, out);
    }
  }

  function onRelease(object: ObjectId, x: number, d: number, out: Command[], forced = false) {
    if (!held.has(object)) return; // never grabbed: ignore
    if (panelOpen) {
      pendingReleases.set(object, { x, d, forced });
      return;
    }
    held.delete(object);
    if (phase === "takeHeld") {
      if (object !== takeObject) return settleFree(object, x, d, out);
      glideAll(out);
      takeObject = null;
      phase = "reward";
      // A quick let-go must not start the next order over the delayed praise.
      schedule(Math.max(TIMING.takeNextAfterRelease, rewardAt + TAKE_NEXT_AT - clock), "nextOrder");
      return;
    }
    if (phase !== "order" || forced) return settleFree(object, x, d, out);
    if (idleElapsed !== null) idleElapsed = 0;
    const res = resolveDrop(currentStep(), object, x, d, positions);
    if (res.result === "offTable") {
      positions[object] = homeOf(object);
      out.push({ type: "glideHome", objects: [object] });
      return registerWrong(out);
    }
    positions[object] = { x: res.place.x, d: res.place.d };
    const place: Command = { type: "place", object, x: res.place.x, d: res.place.d };
    if (res.place.tiltDeg !== undefined) place.tiltDeg = res.place.tiltDeg;
    out.push(place);
    if (res.result === "wrong") return registerWrong(out);
    completeStep(object, false, out);
  }

  // The panel closed: apply the releases that happened behind it.
  function flushPendingReleases(out: Command[]) {
    const items = Array.from(pendingReleases);
    pendingReleases.clear();
    for (const [object, p] of items) onRelease(object, p.x, p.d, out, p.forced);
  }

  // Everything starts over at the first order of the level, freshly shuffled (a level pick,
  // the Restart puck, or a language pick after the end). No intro; the language is kept.
  function restartAtLevel(next: Level, out: Command[]) {
    const wasEnded = phase === "ended";
    if (panelOpen) out.push({ type: "closePanel" });
    panelOpen = false;
    clearHints(out);
    if (wasEnded) out.push({ type: "hideWordmark" });
    level = next;
    timers = [];
    deferred = null;
    // An object in the hand (or released behind the panel) is somewhere the core does
    // not know about: send it home with the rest, even if its old position is already home.
    const inHand = new Set<ObjectId>([...held, ...pendingReleases.keys()]);
    held.clear();
    pendingReleases.clear();
    hinted.clear();
    recap = false;
    praiseCount = 0;
    takeObject = null;
    currentClip = null;
    idleElapsed = null;
    queue = ordersFor(level);
    qi = 0;
    const home = homePositions(level);
    const moved = OBJECT_IDS.filter(
      (id) => inHand.has(id) || positions[id].x !== home[id].x || positions[id].d !== home[id].d,
    );
    positions = home;
    if (moved.length > 0) out.push({ type: "glideHome", objects: moved });
    presentOrder(out);
  }

  // A panel pick that keeps the session where it is: close, settle releases made behind
  // the panel, and replay the current order (in the language now set).
  function closePanelAndResume(out: Command[]) {
    panelOpen = false;
    out.push({ type: "closePanel" });
    flushPendingReleases(out);
    if (phase === "order") {
      if (tagsActive && !out.some((c) => c.type === "showTags"))
        out.push({ type: "showTags", objects: stepObjects(currentStep()), lang });
      // A release behind the panel may already have started a (slow) replay.
      if (!out.some((c) => c.type === "playClip")) out.push(playOrder(false));
    }
  }

  function fire(action: Action, out: Command[]) {
    if (action === "hideWordmark") out.push({ type: "hideWordmark" });
    else if (action === "glideAll") glideAll(out);
    else if (action === "praise")
      out.push({ type: "playClip", clip: { lang, id: `praise_${pendingPraise}` as ClipRef["id"] } });
    else if (action === "speakDeferred") speakDeferred(out);
    else nextOrder(out);
  }

  const session: Session = {
    input(event: Input): Command[] {
      const out: Command[] = [];
      switch (event.type) {
        case "start":
          if (phase !== "idle") break;
          phase = "intro";
          out.push({ type: "popIn" }, { type: "playSfx", sfx: "pop" }, { type: "showWordmark" });
          schedule(TIMING.wordmarkUntil, "hideWordmark");
          schedule(TIMING.firstOrderAt, "nextOrder");
          break;
        case "grab":
          onGrab(event.object, out);
          break;
        case "release":
          onRelease(event.object, event.x, event.d, out, event.forced === true);
          break;
        case "pressRepeat":
        case "pressSlower":
          if (panelOpen || phase !== "order") break;
          out.push(playOrder(event.type === "pressSlower"));
          break;
        case "openPanel":
          if (panelOpen || phase === "idle" || phase === "intro") break;
          panelOpen = true;
          out.push({ type: "stopSpeech" });
          break;
        case "closePanel":
          if (!panelOpen) break;
          panelOpen = false;
          flushPendingReleases(out);
          if (phase === "order" && !autoRepeatUsed) idleElapsed = 0;
          break;
        case "setLanguage":
          if (!panelOpen) break;
          lang = event.lang;
          // After the end there is nothing to resume: start the level again, in the new language.
          if (phase === "ended") restartAtLevel(level, out);
          else closePanelAndResume(out);
          break;
        case "setLevel":
          if (!panelOpen || (event.level !== 1 && event.level !== 2)) break;
          // The lit level tapped again keeps the progress (like a language pick); after the
          // end it starts that level again.
          if (event.level === level && phase !== "ended") closePanelAndResume(out);
          else restartAtLevel(event.level, out);
          break;
        case "restart":
          // Not while an object is in the hand: the lens could not send it home, and its
          // release would then be lost. Let go first, then press again.
          if (phase === "ended" && held.size === 0) restartAtLevel(level, out);
          break;
        case "clipFinished":

          if (panelOpen || phase !== "order" || autoRepeatUsed || currentClip === null) break;
          if (event.clip.lang === currentClip.lang && event.clip.id === currentClip.id) idleElapsed = 0;
          break;
      }
      gate(out);
      return out;
    },

    tick(dtSeconds: number): Command[] {
      const out: Command[] = [];
      if (panelOpen || phase === "idle" || phase === "ended") return out;
      let remaining = dtSeconds;
      while (remaining > 1e-12) {
        const segStart = out.length;
        let seg = remaining;
        if (timers.length > 0) {
          const next = Math.min(...timers.map((t) => t.at));
          seg = Math.min(seg, Math.max(0, next - clock));
        }
        const idling = phase === "order" && idleElapsed !== null && held.size === 0;
        if (idling) seg = Math.min(seg, Math.max(0, TIMING.idleRepeatAfter - (idleElapsed as number)));
        clock += seg;
        remaining -= seg;
        if (idling) idleElapsed = (idleElapsed as number) + seg;

        const due = timers.filter((t) => t.at <= clock + EPS).sort((a, b) => a.at - b.at || a.seq - b.seq);
        timers = timers.filter((t) => t.at > clock + EPS);
        for (const t of due) fire(t.action, out);

        if (
          phase === "order" &&
          idleElapsed !== null &&
          held.size === 0 &&
          !autoRepeatUsed &&
          idleElapsed >= TIMING.idleRepeatAfter - EPS
        ) {
          autoRepeatUsed = true;
          out.push(playOrder(false));
        }
        gate(out, segStart);
        if ((phase as Phase) === "ended") break; // fire() may have ended the session
      }
      return out;
    },

    state(): SessionState {
      const p = {} as Record<ObjectId, Pos>;
      for (const id of OBJECT_IDS) p[id] = { x: positions[id].x, d: positions[id].d };
      return {
        phase,
        lang,
        level,
        orderId: order ? order.id : null,
        stepIndex,
        wrongDrops,
        hinted: ORDERS.filter((o) => hinted.has(o.id)).map((o) => o.id),
        panelOpen,
        positions: p,
        tagsActive,
        glowActive,
        recap,
        clock,
      };
    },
  };
  return session;
}
