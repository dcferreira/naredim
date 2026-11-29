// Shared pieces for the Naredim LEAF scenarios (Assets/Scripts/leaf/).
//
// Scenarios assert on the same plain data tools/logic/done-criteria.test.ts asserts on:
// the session state and the command log, read through the director's read-only probe.
// They drive the lens the way a hand does (drag, pinch a puck), never through the probe.
import type {Command} from "../core/commands"
import type {Level, ObjectId, Order, Rel} from "../core/orders"
import {OBJECT_IDS, ORDERS, levelOrders} from "../core/orders"
import type {Pos} from "../core/layout"
import {FIXTURES, FOOTPRINT_R, RELATION_ZONE, homeFor} from "../core/layout"
import type {SessionState} from "../core/session"
import {NaredimDirector} from "../lens/NaredimDirector"
import {GrabbableObject} from "../lens/GrabbableObject"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {RoundedRectangleVisual} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangleVisual"
import {findSceneObjectByName, nextFrame, sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"

/** NaredimDirector.getProbe(): read-only, a copy of the command log. */
export type Probe = {
  state(): SessionState
  log(): readonly Command[]
}

/** Waiting allowed per step: a step that takes longer is a failure. */
export const STEP_MS = 10000

const STEER_GAIN = 0.25 // share of the remaining error closed per drag update
const DRAG_MS = 2500 // long enough for the loop to converge at 25% per update
const IK_DEFAULT_REACH_CM = 500 // BaseInteractor's default maxRaycastDistance

/**
 * Every scenario assumes a fresh lens (a level-1 take order active or about to be, nothing grabbed
 * yet). With the shuffle on the first order is any of o01-o05, so it is not pinned to one id.
 * LEAF resets the preview before an isolated run, but NOT between scenarios run as one session,
 * so run them one at a time; this turns a wrong run into a clear failure instead of a timeout.
 */
export function requireFreshLens(): void {
  const s = probe().state()
  const firstKind = s.orderId === null ? "take" : orderById(s.orderId).kind
  const fresh =
    (s.phase === "intro" || s.phase === "order") &&
    s.level === 1 &&
    firstKind === "take" &&
    s.wrongDrops === 0 &&
    s.hinted.length === 0 &&
    !s.recap
  if (!fresh) {
    throw new Error(`not a fresh lens (phase ${s.phase}, order ${s.orderId}): run this scenario on its own`)
  }
}

/** An order by id (ORDERS is the fixed table; the shuffle only changes the sequence). */
export function orderById(id: string): Order {
  const o = ORDERS.find((x) => x.id === id)
  if (!o) throw new Error(`no order ${id}`)
  return o
}

/** The order that is active right now, read from the probe (never assumed from a number). */
export function activeOrder(): Order {
  const id = probe().state().orderId
  if (id === null) throw new Error(`no active order (phase ${probe().state().phase})`)
  return orderById(id)
}

/** A prop that is neither the object nor the container of any step of `o`: whatever is done
 *  with it can never solve or advance `o` (tools/logic/order-agnostic.test.ts checks this). */
export function wrongObjectFor(o: Order): ObjectId {
  const used = o.steps.flatMap((s) => (s.container ? [s.object, s.container] : [s.object]))
  for (const id of OBJECT_IDS) if (used.indexOf(id) < 0) return id
  throw new Error("no wrong object")
}

export function probe(): Probe {
  const root = findSceneObjectByName("Naredim")
  const director = root.getComponent(NaredimDirector.getTypeName()) as unknown as {getProbe?: () => Probe}
  if (!director || !director.getProbe) {
    throw new Error("NaredimDirector has no getProbe(): the probe has not landed in the scene yet")
  }
  return director.getProbe()
}

/** The lens's own view of whether a prop is in the hand (GrabbableObject.isHeld). */
function heldNow(objectName: string): boolean {
  return (findSceneObjectByName(objectName).getComponent(GrabbableObject.getTypeName()) as unknown as GrabbableObject).isHeld()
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
   * steers instead, the way a mouse does: the ray keeps starting at the eye and turns towards an
   * aim point, which each update moves by a fraction of the remaining error between the object's
   * world position and the target (height ignored: the object rides the tabletop). Closed loop,
   * so it also absorbs the manipulation's own filtering and grab offset. (Sliding the whole ray
   * instead moves the hand away from the head, and IK's depth stretch then pushes the held point
   * along the ray: on the far side of the table that stalls the loop short of the target.)
   */
  /** When set, a drag must have picked up exactly the named object (the lens's own isHeld says so):
   *  a grab that aimed through an occluder at another prop fails here instead of going unseen. */
  assertHeld = false

  /**
   * LEAF's simulated ray reports a reach (maxRaycastDistance) of 0. IK's depth stretch divides by
   * that reach less an arm's length, so any change in the hand's distance from the head pins the
   * held object about 1 cm from the ray origin: a vertical hand move lands it at the camera.
   * Report the reach a real IK interactor has (500 cm, its default) so a held object follows the
   * hand as it would on a mouse or a Specs hand.
   */
  protected overrideSikProperties(): void {
    super.overrideSikProperties()
    Object.defineProperty(this.sikInteractor, "maxRaycastDistance", {get: () => IK_DEFAULT_REACH_CM, configurable: true})
  }

  async dropAt(objectName: string, x: number, d: number): Promise<void> {
    const target = findInteractableByName(objectName)
    if (!target) throw new Error(`"${objectName}" has no Interactable (or is disabled)`)
    let wrongGrab = ""
    let checked = false
    const root = findSceneObjectByName("Naredim").getTransform()
    const here = target.getSceneObject().getTransform()
    const goal = root.getWorldTransform().multiplyPoint(new vec3(x, here.getLocalPosition().y, -d))
    let aim = goal
    const stopSteering = target.onDragUpdate.add(() => {
      if (this.assertHeld && !checked) {
        checked = true
        const held = OBJECT_IDS.filter((id) => heldNow(id))
        if (held.join(",") !== objectName) wrongGrab = `grabbed [${held.join(",")}] instead of ${objectName}`
      }
      const err = goal.sub(here.getWorldPosition())
      aim = aim.add(new vec3(err.x, 0, err.z).uniformScale(STEER_GAIN))
      const ray = this.endPoint.sub(this.startPoint)
      this.endPoint = this.startPoint.add(aim.sub(this.startPoint).normalize().uniformScale(ray.length))
    })
    try {
      await this.drag(target, vec3.zero(), DRAG_MS)
    } finally {
      stopSteering()
    }
    if (wrongGrab) throw new Error(wrongGrab)
    await sleep(200)
  }

  /**
   * Pick an object up, move the hand by `delta` (world cm) and let go. Open loop: the hand goes
   * where it is sent, whatever the lens does with the object meanwhile, the way a learner's hand
   * keeps moving while the object lags or stops. Moves the whole ray (start and end together),
   * so its direction stays the same.
   */
  async moveHand(objectName: string, delta: vec3): Promise<void> {
    const target = findInteractableByName(objectName)
    if (!target) throw new Error(`"${objectName}" has no Interactable (or is disabled)`)
    let moved = vec3.zero()
    const stopMoving = target.onDragUpdate.add(() => {
      const step = delta.sub(moved).uniformScale(STEER_GAIN)
      moved = moved.add(step)
      this.startPoint = this.startPoint.add(step)
      this.endPoint = this.endPoint.add(step)
    })
    try {
      await this.drag(target, vec3.zero(), DRAG_MS)
    } finally {
      stopMoving()
    }
    await sleep(200)
  }

  /**
   * Pick an object up, turn the ray to point at `worldPoint` and let go: what a mouse does in the
   * preview (the ray keeps starting at the eye and only turns). Open loop: the ray turns to the
   * point whatever the lens does with the object meanwhile.
   */
  async pointAt(objectName: string, worldPoint: vec3): Promise<void> {
    const target = findInteractableByName(objectName)
    if (!target) throw new Error(`"${objectName}" has no Interactable (or is disabled)`)
    const stopTurning = target.onDragUpdate.add(() => {
      const ray = this.endPoint.sub(this.startPoint)
      const want = worldPoint.sub(this.startPoint).normalize()
      const dir = vec3.lerp(ray.normalize(), want, STEER_GAIN).normalize()
      this.endPoint = this.startPoint.add(dir.uniformScale(ray.length))
    })
    try {
      await this.drag(target, vec3.zero(), DRAG_MS)
    } finally {
      stopTurning()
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

/** How close, in cm, an object's real position must be to where core says it is. */
export const CM = 1.5

/**
 * Where the object really is, in the table frame: its world position taken into the local
 * frame of "Naredim" (x right, d = -z). The probe only shows what the director DECIDED; this
 * reads the scene itself, so a command that is logged but never carried out is caught.
 */
export function sceneTablePos(objectName: string): {x: number; d: number} {
  const root = findSceneObjectByName("Naredim").getTransform()
  const world = findSceneObjectByName(objectName).getTransform().getWorldPosition()
  const p = root.getInvertedWorldTransform().multiplyPoint(world)
  return {x: p.x, d: -p.z}
}

/**
 * Height above the tabletop, cm: the object's y in the table frame. An object resting on the
 * table sits at its own rest height; the director lifts it when it comes to rest ON a plate,
 * IN a bowl or cup, so a rise here is the placement really being carried out.
 */
export function sceneHeight(objectName: string): number {
  const root = findSceneObjectByName("Naredim").getTransform()
  const world = findSceneObjectByName(objectName).getTransform().getWorldPosition()
  return root.getInvertedWorldTransform().multiplyPoint(world).y
}

/** One frame's view of an object, tagged with how many commands the director had run by then. */
export type Sample = {logLen: number; pos: {x: number; d: number}; height: number}

/**
 * Sample an object's scene position every frame until stopped. Tagging each sample with the
 * command-log length pins a check to the commands, not to wall-clock windows: "after `place`
 * and before `glideHome`" holds however slowly the preview runs.
 */
export function startSampler(objectName: string): {stop(): Sample[]} {
  const samples: Sample[] = []
  let on = true
  const loop = async () => {
    while (on) {
      samples.push({logLen: probe().log().length, pos: sceneTablePos(objectName), height: sceneHeight(objectName)})
      await nextFrame()
    }
  }
  loop()
  return {
    stop() {
      on = false
      return samples
    }
  }
}

/** Sample an object's visibility and uniform scale every frame until stopped (for open and close animations). */
export function startScaleSampler(objectName: string): {stop(): {shown: boolean; scale: number}[]} {
  const samples: {shown: boolean; scale: number}[] = []
  let on = true
  const loop = async () => {
    try {
      while (on) {
        const so = findSceneObjectByName(objectName)
        samples.push({shown: so.enabled, scale: so.getTransform().getLocalScale().x})
        await nextFrame()
      }
    } catch (e) {
      on = false // the object is gone: stop sampling rather than throw into the void
    }
  }
  loop()
  return {
    stop() {
      on = false
      return samples
    }
  }
}

/** Fail now (no waiting) unless the object is at table-frame (x, d): for "and it is still there". */
export function expectSceneAt(objectName: string, x: number, d: number): void {
  const p = sceneTablePos(objectName)
  if (!(Math.abs(p.x - x) < CM && Math.abs(p.d - d) < CM)) {
    throw new Error(`${objectName} is at x ${p.x.toFixed(1)}, d ${p.d.toFixed(1)}; expected x ${x.toFixed(1)}, d ${d.toFixed(1)}`)
  }
}

/** Wait until the object has really arrived at table-frame (x, d), or fail with where it is. */
export async function untilSceneAt(objectName: string, x: number, d: number, timeoutMs: number = STEP_MS): Promise<void> {
  const near = () => {
    const p = sceneTablePos(objectName)
    return Math.abs(p.x - x) < CM && Math.abs(p.d - d) < CM
  }
  await waitUntil(near, timeoutMs, () => {
    const p = sceneTablePos(objectName)
    return `${objectName} is at x ${p.x.toFixed(1)}, d ${p.d.toFixed(1)}; expected x ${x.toFixed(1)}, d ${d.toFixed(1)}`
  })
}

/** A scene object by name, or null when it does not exist (the hints are created and destroyed at run time). */
export function optionalObject(name: string): SceneObject | null {
  return findSceneObjectByName(name) || null
}

/** Wait until the named object exists and is enabled (a word tag, the glow, the ring). */
export async function untilShown(name: string, timeoutMs: number = STEP_MS): Promise<void> {
  await waitUntil(
    () => {
      const so = optionalObject(name)
      // In the hierarchy: a disabled parent hides the object as surely as disabling it.
      return !!so && !isNull(so) && so.isEnabledInHierarchy
    },
    timeoutMs,
    () => `"${name}" is not in the scene or not visible (disabled itself or through a parent)`,
  )
}

/** Wait until the named object no longer exists (the hints are destroyed when cleared). */
export async function untilGone(name: string, timeoutMs: number = STEP_MS): Promise<void> {
  await waitUntil(
    () => {
      const so = optionalObject(name)
      return !so || isNull(so)
    },
    timeoutMs,
    () => `"${name}" is still in the scene`,
  )
}

/** Wait until the named object is in the scene but not visible (the wordmark is kept and hidden). */
export async function untilHidden(name: string, timeoutMs: number = STEP_MS): Promise<void> {
  await waitUntil(
    () => {
      const so = optionalObject(name)
      return !!so && !isNull(so) && !so.isEnabledInHierarchy
    },
    timeoutMs,
    () => `"${name}" is missing, or still visible`,
  )
}

// Design-system tokens (design/naredim-ds tokens.json), written out here so the check does not
// read them back from the code under test.
const hex = (h: string, a: number = 1): vec4 =>
  new vec4(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255, a)
const DS = {
  cream: hex("#fff4dc"),
  beanMid: hex("#ff8418"),
  repeatMid: hex("#1662d8"),
  repeatLight: hex("#3896f4"),
  tagFill: 0.38, // opacity-tag-fill: the most a fill may carry under cream text
}

// The texture each language button's flag shows (Assets/Textures/).
const FLAG_OF: Record<string, string> = {
  Lang_en: "Flag_of_the_United_States",
  Lang_sl: "Flag_of_Slovenia",
  Lang_pt: "Flag_of_Portugal",
  Lang_de: "Flag_of_Germany",
}

function childNamed(so: SceneObject, name: string): SceneObject | null {
  for (let i = 0; i < so.getChildrenCount(); i++) if (so.getChild(i).name === name) return so.getChild(i)
  return null
}

/** Names of the objects under a root (itself included) that carry text. */
function textCarriers(so: SceneObject): string[] {
  const out: string[] = []
  if (so.getComponents("Component.Text").length > 0 || so.getComponent(ElementContent.getTypeName())) out.push(so.name)
  for (let i = 0; i < so.getChildrenCount(); i++) out.push(...textCarriers(so.getChild(i)))
  return out
}

/** How a panel button breaks the design system's panel look (empty when it matches): an idle
 *  button is a clear fill with a cream ring, the current one is filled in bean with a bean ring
 *  and grown a tenth, the aimed one in repeat; no text. */
function buttonLookIssues(so: SceneObject, current: boolean): string[] {
  const button = so.getComponent(Button.getTypeName()) as Button
  const v = button.visual as RoundedRectangleVisual
  const near = (a: vec4, b: vec4) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) + Math.abs(a.a - b.a) < 0.02
  const withA = (c: vec4, a: number) => new vec4(c.r, c.g, c.b, a)
  const issues: string[] = []
  if (v.baseDefaultColor.a > 0.01) issues.push(`idle fill ${v.baseDefaultColor}`)
  if (!v.defaultHasBorder || v.defaultBorderType !== "Color" || !near(v.borderDefaultColor, DS.cream)) issues.push(`idle ring ${v.defaultBorderType} ${v.borderDefaultColor}`)
  if (button.isOn !== current) issues.push(current ? "not marked current" : "marked current")
  const scale = so.getTransform().getLocalScale().x
  if (Math.abs(scale - (current ? 1.1 : 1)) > 0.001) issues.push(`scale ${scale.toFixed(3)}`)
  if (v.defaultBorderSize < 0.5) issues.push(`ring ${v.defaultBorderSize} cm, under the 0.5 cm stroke`)
  if (!near(v.baseToggledDefaultColor, withA(DS.beanMid, DS.tagFill))) issues.push(`current fill ${v.baseToggledDefaultColor}`)
  if (!near(v.borderToggledDefaultColor, DS.beanMid)) issues.push(`current ring ${v.borderToggledDefaultColor}`)
  if (!near(v.baseHoveredColor, withA(DS.repeatMid, DS.tagFill))) issues.push(`aimed fill ${v.baseHoveredColor}`)
  if (!near(v.borderHoveredColor, DS.repeatLight)) issues.push(`aimed ring ${v.borderHoveredColor}`)
  const text = textCarriers(so)
  if (text.length > 0) issues.push(`text on ${text.join(",")}`)
  return issues
}

/** A language button's look issues (empty when it matches): the panel look, and its own flag on
 *  a quad in front of its face. */
export function langButtonLookIssues(name: string, current: boolean): string[] {
  const so = findSceneObjectByName(name)
  const issues = buttonLookIssues(so, current)
  const plate = childNamed(so, "FlagPlate")
  const flag = plate ? childNamed(plate, "Flag") : null
  const rmv = flag ? (flag.getComponent("Component.RenderMeshVisual") as RenderMeshVisual) : null
  const tex = rmv && rmv.mainMaterial ? rmv.mainMaterial.mainPass.baseTex : null
  if (!plate) issues.push("no flag plate")
  if (!flag || !flag.enabled || !rmv) issues.push("no flag quad")
  else if (!tex || tex.name.indexOf(FLAG_OF[name]) !== 0) issues.push(`flag ${tex ? tex.name : "none"}, not ${FLAG_OF[name]}`)
  else if (flag.getTransform().getLocalPosition().z <= 0) issues.push("flag behind the face")
  return issues
}

/** A level button's look issues (empty when it matches): the panel look, and its bar icon on a
 *  cream plate, two bars with the first `level` filled. */
export function levelButtonLookIssues(name: string, level: Level, current: boolean): string[] {
  const so = findSceneObjectByName(name)
  const issues = buttonLookIssues(so, current)
  const plate = childNamed(so, "LevelPlate")
  const bars: SceneObject[] = []
  if (plate) for (const n of ["Bar1", "Bar2"]) {
    const b = childNamed(plate, n)
    if (b) bars.push(b)
  }
  if (bars.length !== 2) issues.push(`${bars.length} bars`)
  else {
    const filled = bars.map((b) => (b.getComponent(RoundedRectangle.getTypeName()) as RoundedRectangle).backgroundColor.r < 0.5)
    const want = [true, level === 2]
    if (filled[0] !== want[0] || filled[1] !== want[1]) issues.push(`bars filled ${filled.join(",")}`)
  }
  return issues
}

/** Objects in the panel that carry text (none: the panel is text-free). */
export function panelTextCarriers(): string[] {
  return textCarriers(findSceneObjectByName("PanelSurface"))
}

/** Whether a tag's word is drawn after its pill (a translucent fill drawn over the word would dim
 *  it). False when there is no tag, no word or no pill. */
export function tagTextOnTop(objectId: string): boolean {
  const tag = optionalObject(`Tag_${objectId}`)
  if (!tag || isNull(tag)) return false
  let text: Text | null = null
  let pill: RenderMeshVisual | null = null
  for (let i = 0; i < tag.getChildrenCount(); i++) {
    const child = tag.getChild(i)
    if (child.name === "TagText") text = child.getComponent("Component.Text") as Text
    if (child.name === "Pill") pill = child.getComponent("Component.RenderMeshVisual") as RenderMeshVisual
  }
  return !!text && !!pill && text.renderOrder > pill.renderOrder
}

/** The word on an object's tag ("Tag_<id>/TagText"), or null when there is no tag. */
export function tagWord(objectId: string): string | null {
  const tag = optionalObject(`Tag_${objectId}`)
  if (!tag || isNull(tag)) return null
  for (let i = 0; i < tag.getChildrenCount(); i++) {
    const child = tag.getChild(i)
    if (child.name === "TagText") return (child.getComponent("Component.Text") as Text).text
  }
  return null
}

/**
 * The speech AudioComponent. The tutor bean carries two (speech then sfx, in that order:
 * Scene.scene, Bean's components), and only the speech one plays an order, so the first is it.
 */
export function speechAudio(): AudioComponent {
  const audios = findSceneObjectByName("Bean").getComponents("Component.AudioComponent") as AudioComponent[]
  if (audios.length < 1) throw new Error("the Bean has no AudioComponent")
  return audios[0]
}

/** Wait until the speech audio is playing (or, with `playing` false, silent). */
export async function untilSpeech(playing: boolean, timeoutMs: number = STEP_MS): Promise<void> {
  await waitUntil(
    () => speechAudio().isPlaying() === playing,
    timeoutMs,
    () => `speech audio is ${playing ? "silent" : "still playing"}`,
  )
}

/**
 * The bean pulses while the speech plays (done criterion 1): its scale changes from frame to
 * frame. Samples for `windowMs` of speech and fails if the scale never varied by at least 2%.
 */
export async function untilBeanPulses(windowMs: number = 600): Promise<void> {
  const bean = findSceneObjectByName("Bean").getTransform()
  let lo = Number.POSITIVE_INFINITY
  let hi = Number.NEGATIVE_INFINITY
  await untilSpeech(true)
  const end = getTime() + windowMs / 1000
  while (getTime() < end && speechAudio().isPlaying()) {
    const y = bean.getLocalScale().y
    lo = Math.min(lo, y)
    hi = Math.max(hi, y)
    await nextFrame()
  }
  if (!(hi > 0 && (hi - lo) / hi >= 0.02)) {
    throw new Error(`the bean did not pulse while speaking: scale y ranged ${lo.toFixed(3)}..${hi.toFixed(3)}`)
  }
}

export const clipIds = (cs: readonly Command[]) =>
  cs.flatMap((c) => (c.type === "playClip" ? [c.clip.id] : []))
export const cmdTypes = (cs: readonly Command[]) => cs.map((c) => c.type)

/** Wait until a predicate over the probe holds; the error names what was awaited. */
export async function until(what: string, pred: () => boolean, timeoutMs: number = STEP_MS): Promise<void> {
  await waitUntil(pred, timeoutMs, () => `${what} (state: ${JSON.stringify(probe().state())})`)
}

/** The lens has started and an order is active with its spoken clip played (which one is up to
 *  the lens: o01-o05 in a fixed session, any take order when shuffled). */
export async function untilFirstOrder(): Promise<void> {
  await until("the first order spoken", () => {
    const p = probe()
    const id = p.state().orderId
    return id !== null && p.state().phase === "order" && clipIds(p.log()).indexOf(id) >= 0
  })
}

/** A different order than `prevId` is active and its clip was played after log index `mark`.
 *  Comparing ids, not clips, so a late auto-repeat of the old order cannot pass for the next one. */
export async function untilOrderAfter(prevId: string, mark: number): Promise<void> {
  await until(`an order after ${prevId} spoken`, () => {
    const p = probe()
    const id = p.state().orderId
    return id !== null && id !== prevId && p.state().phase === "order" && clipIds(p.log().slice(mark)).indexOf(id) >= 0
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

/** Solve the first n-1 orders PRESENTED and stop with the n-th active and spoken. By position, so
 *  it holds with the shuffle on or off: orders 1-5 are takes, 6-10 puts, 11-12 two-step. */
export async function startAt(hand: NaredimLeafInteractor, n: number): Promise<void> {
  await untilFirstOrder()
  for (let i = 1; i < n; i++) {
    const o = activeOrder()
    const mark = probe().log().length
    await solveOrder(hand, o)
    await untilOrderAfter(o.id, mark)
  }
}

// ===========================================================================
// Level 2 helpers (c6-c8). A separate region on purpose: additive only.
// ===========================================================================

/** Scene names the Level 2 scenarios look up (from naredim-scene, 25 Nov); one place to change. */
export const L2_NAMES = {
  gear: "Gear",
  panel: "PanelSurface",
  levelButton: {1: "Level_1", 2: "Level_2"} as Record<Level, string>,
  zoneRing: "Ring_zone",
  beanRing: "Ring_bean",
  bean: "Bean",
}

/** Table-frame point `side` (+1/-1) of the reference, in the middle of a relation zone.
 *  Built from the design numbers in core/layout (footprint R, gap 2..14), not from the resolver,
 *  so the scenario does not use the code under test as its own oracle. */
export function relationPoint(rel: Rel, ref: Pos, refId: ObjectId, side: 1 | -1 = 1): Pos {
  const mid = FOOTPRINT_R[refId] + (RELATION_ZONE.gapMin + RELATION_ZONE.gapMax) / 2
  if (rel === "nextTo") return {x: ref.x + side * mid, d: ref.d}
  if (rel === "behind") return {x: ref.x, d: ref.d + mid}
  if (rel === "inFrontOf") return {x: ref.x, d: ref.d - mid}
  throw new Error(`no zone for relation ${rel}`)
}

/** The opposite side of a front/behind relation: a drop that is wrong for `rel`. */
export function wrongSidePoint(rel: Rel, ref: Pos, refId: ObjectId): Pos {
  return relationPoint(rel === "behind" ? "inFrontOf" : "behind", ref, refId)
}

/** A spot beside the bean, inside the give disc (3 cm off its centre, nowhere near the 9 cm rim). */
export function beanSpot(): Pos {
  return {x: FIXTURES.bean.x + 3, d: FIXTURES.bean.d + 3}
}

/** Expected resting place of every prop at the level's home, in the table frame. */
export const homePos = (level: Level, id: ObjectId): Pos => homeFor(level)[id]

/** Wait until the object really is within `tol` cm of (x, d) in the scene. */
export async function untilSceneNear(objectName: string, x: number, d: number, tol: number, timeoutMs: number = STEP_MS): Promise<void> {
  await waitUntil(
    () => {
      const p = sceneTablePos(objectName)
      return Math.abs(p.x - x) <= tol && Math.abs(p.d - d) <= tol
    },
    timeoutMs,
    () => {
      const p = sceneTablePos(objectName)
      return `${objectName} is at x ${p.x.toFixed(1)}, d ${p.d.toFixed(1)}; expected x ${x.toFixed(1)}, d ${d.toFixed(1)} (+-${tol} cm)`
    },
  )
}

/** Every prop is at the level's home (within `tol` cm) in the SCENE, not just in core's books. */
export async function untilAllHome(level: Level, tol: number = 1, timeoutMs: number = STEP_MS): Promise<void> {
  for (const id of OBJECT_IDS) {
    const h = homePos(level, id)
    await untilSceneNear(id, h.x, h.d, tol, timeoutMs)
  }
}

/** The panel is shown (open) or hidden: PanelSurface's own enabled flag, as c5 reads it. */
export const panelShown = (): boolean => findSceneObjectByName(L2_NAMES.panel).enabled

/** Gear -> the panel is open AND at full size (a button pressed during the 0.22 s open animation is ignored). */
export async function openLevelPanel(hand: NaredimLeafInteractor): Promise<void> {
  await hand.press(L2_NAMES.gear)
  await until("the panel open", panelShown)
  await until("the panel at full size", () => Math.abs(findSceneObjectByName(L2_NAMES.panel).getTransform().getLocalScale().x - 1) < 0.001, 1000)
}

/** With the panel open: press the level button; waits for the panel to close and core to report the level. */
export async function pickLevel(hand: NaredimLeafInteractor, level: Level): Promise<void> {
  await hand.pinch(L2_NAMES.levelButton[level])
  await until(`level ${level} picked and the panel closed`, () => probe().state().level === level && !probe().state().panelOpen)
  await waitUntil(() => !panelShown(), STEP_MS, () => "the panel is still shown after the level pick")
}

export async function chooseLevel(hand: NaredimLeafInteractor, level: Level): Promise<void> {
  await openLevelPanel(hand)
  await pickLevel(hand, level)
}

/** Wait until the lens itself says the object is in the hand (GrabbableObject.isHeld), or, with
 *  `held` false, that it is not. */
export async function untilHeld(objectName: string, held: boolean = true, timeoutMs: number = STEP_MS): Promise<void> {
  await waitUntil(() => heldNow(objectName) === held, timeoutMs, () => `${objectName} is ${held ? "not held" : "still held"}`)
}

/** Order `id` (e.g. "o14") is active and spoken, counting only clips played after log index `since`. */
export async function untilOrderId(id: string, since: number): Promise<void> {
  await until(`order ${id} spoken`, () => {
    const p = probe()
    return p.state().orderId === id && p.state().phase === "order" && clipIds(p.log().slice(since)).indexOf(id) >= 0
  })
}

/** The sfx AudioComponent (the Bean's second one; the first is speech). */
export function sfxAudio(): AudioComponent {
  const audios = findSceneObjectByName("Bean").getComponents("Component.AudioComponent") as AudioComponent[]
  if (audios.length < 2) throw new Error("the Bean has no second (sfx) AudioComponent")
  return audios[1]
}

/** Watch an AudioComponent frame by frame: `heard()` is true once it was seen playing. Short chimes
 *  are over before a poll after the drop would see them, so start this BEFORE the drop. */
export function watchAudio(audio: () => AudioComponent): {heard(): boolean; stop(): void} {
  let on = true
  let seen = false
  const loop = async () => {
    while (on) {
      if (audio().isPlaying()) seen = true
      await nextFrame()
    }
  }
  loop()
  return {
    heard: () => seen,
    stop() {
      on = false
    },
  }
}

/** Do one level-2 order by hand: relation steps go to the middle of the reference's zone (read
 *  from where the reference is NOW), give steps to the bean, plain steps as in solveOrder. */
export async function solveOrderL2(hand: NaredimLeafInteractor, o: Order): Promise<void> {
  for (const step of o.steps) {
    const positions = probe().state().positions
    if (step.rel === "give") {
      const b = beanSpot()
      await hand.dropAt(step.object, b.x, b.d)
    } else if (step.rel && step.container) {
      const p = relationPoint(step.rel, positions[step.container], step.container)
      await hand.dropAt(step.object, p.x, p.d)
    } else {
      throw new Error(`solveOrderL2: ${o.id} has a level-1 step`)
    }
    await sleep(300)
  }
}

/** From a fresh lens: pick level 2, then solve presented orders by hand until `want(activeId)`
 *  holds; that order is left active and spoken. Its id is returned. (With the shuffle on, the
 *  level-2 puts o13-o18 come in any order and then o19/o20 in either order; with it off, in id order.) */
export async function solveL2Until(hand: NaredimLeafInteractor, want: (id: string) => boolean): Promise<string> {
  for (let guard = 0; guard < levelOrders(2).length; guard++) {
    const s = probe().state()
    if (s.phase === "ended") throw new Error("the level ended before the wanted order came")
    const o = activeOrder()
    if (want(o.id)) return o.id
    const mark = probe().log().length
    await solveOrderL2(hand, o)
    await untilOrderAfter(o.id, mark)
  }
  throw new Error("the wanted order never came")
}

/** From a fresh lens: pick level 2 and wait for its first order (any of the puts o13-o18). */
export async function enterLevel2(hand: NaredimLeafInteractor): Promise<void> {
  await untilFirstOrder()
  const since = probe().log().length
  await chooseLevel(hand, 2)
  await until("a level-2 order spoken", () => {
    const p = probe()
    const id = p.state().orderId
    return p.state().level === 2 && id !== null && p.state().phase === "order" && clipIds(p.log().slice(since)).indexOf(id) >= 0
  })
}

/** From a fresh lens: pick level 2, then solve presented orders until the order with this id is
 *  active (kept for c9, which walks to o15). */
export async function startAtL2(hand: NaredimLeafInteractor, n: number): Promise<void> {
  await enterLevel2(hand)
  await solveL2Until(hand, (id) => id === `o${n}`)
}

// ===========================================================================
// Glow (the object itself shines): a shine layer and the silhouette hull on the target.
// ===========================================================================

/** The glowing object's own nodes: its shine layer and its silhouette hull, both its children. */
export function glowParts(objectName: string): {shine: SceneObject | null; hull: SceneObject | null} {
  const so = findSceneObjectByName(objectName)
  let shine: SceneObject | null = null
  let hull: SceneObject | null = null
  for (let i = 0; i < so.getChildrenCount(); i++) {
    const c = so.getChild(i)
    if (c.name === "GlowShine") shine = c
    if (c.name === "GlowHull") hull = c
  }
  return {shine, hull}
}

/** How much the shine's brightness changes over `ms` (largest minus smallest red, 0..1). */
export async function shineBreath(objectName: string, ms: number = 1000): Promise<number> {
  const {shine} = glowParts(objectName)
  if (!shine) return 0
  const mat = (shine.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mainMaterial
  let lo = 1e9
  let hi = -1e9
  const end = getTime() + ms / 1000
  while (getTime() < end) {
    const r = mat.mainPass.baseColor.r
    lo = Math.min(lo, r)
    hi = Math.max(hi, r)
    await nextFrame()
  }
  return hi - lo
}

/** The shine draws with its own material, not the hull's, and the hull still draws inside out. */
export function shineOwnMaterial(objectName: string): boolean {
  const {shine, hull} = glowParts(objectName)
  if (!shine || !hull) return false
  const sm = (shine.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mainMaterial
  const hm = (hull.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mainMaterial
  return sm !== hm && hm.mainPass.cullMode === CullMode.Front && sm.mainPass.cullMode === CullMode.Back
}
