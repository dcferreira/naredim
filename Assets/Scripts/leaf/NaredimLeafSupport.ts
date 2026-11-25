// Shared pieces for the Naredim LEAF scenarios (Assets/Scripts/leaf/).
//
// Scenarios assert on the same plain data tools/logic/done-criteria.test.ts asserts on:
// the session state and the command log, read through the director's read-only probe.
// They drive the lens the way a hand does (drag, pinch a puck), never through the probe.
import type {Command} from "../core/commands"
import type {ObjectId, Order} from "../core/orders"
import {ORDERS} from "../core/orders"
import type {SessionState} from "../core/session"
import {NaredimDirector} from "../lens/NaredimDirector"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {findSceneObjectByName, sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"

/** Added to NaredimDirector by naredim-scene (ruling 1): read-only, a copy of the log. */
export type Probe = {
  state(): SessionState
  log(): readonly Command[]
}

/** Seconds' worth of waiting per step (ruling 7): a step that takes longer is a failure. */
export const STEP_MS = 10000

const STEER_GAIN = 0.25 // share of the remaining error closed per drag update
const DRAG_MS = 2500 // long enough for the loop to converge at 25% per update

/**
 * Every scenario assumes a fresh lens (order 1 active or about to be, nothing grabbed yet).
 * LEAF resets the preview before an isolated run, but NOT between scenarios run as one session,
 * so run them one at a time; this turns a wrong run into a clear failure instead of a timeout.
 */
export function requireFreshLens(): void {
  const s = probe().state()
  const fresh =
    (s.phase === "intro" || s.phase === "order") &&
    (s.orderId === null || s.orderId === "o01") &&
    s.wrongDrops === 0 &&
    !s.recap
  if (!fresh) {
    throw new Error(`not a fresh lens (phase ${s.phase}, order ${s.orderId}): run this scenario on its own`)
  }
}

export function probe(): Probe {
  const root = findSceneObjectByName("Naredim")
  const director = root.getComponent(NaredimDirector.getTypeName()) as unknown as {getProbe?: () => Probe}
  if (!director || !director.getProbe) {
    throw new Error("NaredimDirector has no getProbe(): the probe has not landed in the scene yet")
  }
  return director.getProbe()
}

export class NaredimLeafInteractor extends DefaultLeafInteractor {
  // Fail with an error naming the awaited event, instead of waiting for the scenario timeout.
  eventTimeoutMs = 10000

  /**
   * Pick an object up and let go of it at a table-frame point (x cm right of centre, d cm from
   * the near edge). The table frame is the local frame of "Naredim".
   *
   * LEAF's `drag(target, vector, ms)` adds `vector` to the hand on EVERY drag update, so a
   * total displacement would overshoot by the frame count. So the vector is zero and a listener
   * steers instead: each update moves the hand a fraction of the remaining error between the
   * object's world position and the target (height ignored: the object lands straight down).
   * Closed loop, so it also absorbs the manipulation's own filtering and stretch.
   */
  async dropAt(objectName: string, x: number, d: number): Promise<void> {
    const target = findInteractableByName(objectName)
    if (!target) throw new Error(`"${objectName}" has no Interactable (or is disabled)`)
    const root = findSceneObjectByName("Naredim").getTransform()
    const here = target.getSceneObject().getTransform()
    const goal = root.getWorldTransform().multiplyPoint(new vec3(x, here.getLocalPosition().y, -d))
    const stopSteering = target.onDragUpdate.add(() => {
      const err = goal.sub(here.getWorldPosition())
      const step = new vec3(err.x, 0, err.z).uniformScale(STEER_GAIN)
      this.startPoint = this.startPoint.add(step)
      this.endPoint = this.endPoint.add(step)
    })
    try {
      await this.drag(target, vec3.zero(), DRAG_MS)
    } finally {
      stopSteering()
    }
    await sleep(200)
  }

  /** Pinch a puck on the table: "Repeat", "Slower" or "Gear". */
  async press(puckName: string): Promise<void> {
    const puck = findInteractableByName(puckName)
    if (!puck) throw new Error(`puck "${puckName}" has no Interactable (or is disabled)`)
    await this.trigger(puck)
    await sleep(200)
  }

  /** Pinch any interactable by name (the panel's language buttons). */
  async pinch(interactableName: string): Promise<void> {
    const target = findInteractableByName(interactableName)
    if (!target) throw new Error(`"${interactableName}" has no Interactable (or is disabled)`)
    await this.trigger(target)
    await sleep(200)
  }
}

export const clipIds = (cs: readonly Command[]) =>
  cs.flatMap((c) => (c.type === "playClip" ? [c.clip.id] : []))
export const cmdTypes = (cs: readonly Command[]) => cs.map((c) => c.type)

/** Wait until a predicate over the probe holds; the error names what was awaited. */
export async function until(what: string, pred: () => boolean, timeoutMs: number = STEP_MS): Promise<void> {
  await waitUntil(pred, timeoutMs, () => `${what} (state: ${JSON.stringify(probe().state())})`)
}

/** The lens has started and order `n` (1-based) is the active one, its spoken clip played. */
export async function untilOrder(n: number): Promise<void> {
  const id = `o${String(n).padStart(2, "0")}`
  await until(`order ${id} spoken`, () => {
    const p = probe()
    return p.state().orderId === id && clipIds(p.log()).indexOf(id) >= 0 && p.state().phase === "order"
  })
}

/**
 * Do order `o` by hand: pick each step's object up and put it where the order says
 * (a take is any drop; a put is the container's own position), then wait for the next order.
 */
export async function solveOrder(hand: NaredimLeafInteractor, o: Order): Promise<void> {
  for (const step of o.steps) {
    const name: ObjectId = step.object
    if (step.container) {
      const c = probe().state().positions[step.container]
      await hand.dropAt(name, c.x, c.d)
    } else {
      await hand.dropAt(name, 0, 0)
    }
    await sleep(300)
  }
}

/** Solve orders 1..n-1 and stop with order n active and spoken. */
export async function startAt(hand: NaredimLeafInteractor, n: number): Promise<void> {
  await untilOrder(1)
  for (const o of ORDERS.slice(0, n - 1)) {
    await solveOrder(hand, o)
    await untilOrder(Number(o.id.slice(1)) + 1)
  }
}
