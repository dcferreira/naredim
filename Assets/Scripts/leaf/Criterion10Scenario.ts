// Starting over after the end. Mirrors tools/logic/restart.test.ts through the real pucks:
// finish level 1 -> Repeat and Slower go, the gold Restart puck shows on their spot -> press it ->
// the first order of a fresh run, Repeat and Slower back, Restart gone. Then the second way out:
// finish again -> Gear -> Slovenščina -> the level starts again, in Slovene.
// Order-agnostic (the shuffle is on). Two full runs of level 1: run it with
// __leaf__timeout_secs = 900.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findInteractableByName, getInteractables} from "Leaf.lspkg/Interactors/InteractableUtils"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {levelOrders} from "../core/orders"
import {
  NaredimLeafInteractor,
  activeOrder,
  clipIds,
  openLevelPanel,
  probe,
  requireFreshLens,
  sceneTablePos,
  solveOrder,
  startAt,
  until,
  untilAllHome,
  untilHidden,
  untilShown,
} from "./NaredimLeafSupport"

const shown = (name: string) => findSceneObjectByName(name).isEnabledInHierarchy
const pucks = () => `Repeat ${shown("Repeat")}, Slower ${shown("Slower")}, Restart ${shown("Restart")}, Gear ${shown("Gear")}`

/** A fresh first order: a level-1 take, spoken (in `lang`) after log index `since`, nothing carried over. */
async function untilFreshRun(since: number, lang: string): Promise<void> {
  await until(`a fresh first order spoken in ${lang}`, () => {
    const s = probe().state()
    if (s.phase !== "order" || s.orderId === null || s.recap || s.hinted.length > 0 || s.level !== 1) return false
    const said = probe().log().slice(since).flatMap((c) => (c.type === "playClip" ? [c.clip] : []))
    return said.some((c) => c.id === s.orderId && c.lang === lang) && activeOrder().kind === "take"
  })
}

/** Play the rest of level 1 from wherever it is (no wrong drops, so no recap) to the end. */
async function finishLevel(hand: NaredimLeafInteractor): Promise<void> {
  const left = levelOrders(1).length
  await startAt(hand, left) // solves orders 1..11 presented, leaves the 12th active
  await solveOrder(hand, activeOrder())
  await until("the session ended", () => probe().state().phase === "ended", 30000)
}

@component
export class Criterion10Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    // During play the Restart puck is not there at all (no collider, no hover), even after the pop-in.
    await sleep(1500)
    expect(`during play: ${pucks()}`).toBe("during play: Repeat true, Slower true, Restart false, Gear true")
    expect(!!findInteractableByName("Restart", undefined, true)).toBe(false)

    // ---- way out 1: the Restart puck ------------------------------------------------------
    await finishLevel(hand)
    await until("the end pucks", () => shown("Restart") && !shown("Repeat") && !shown("Slower"), 3000)
    expect(`at the end: ${pucks()}`).toBe("at the end: Repeat false, Slower false, Restart true, Gear true")
    // It pops in to full size, on the spot between Repeat's and Slower's.
    await until("Restart at full size", () => Math.abs(findSceneObjectByName("Restart").getTransform().getLocalScale().x - 1) < 0.001, 2000)
    const at = sceneTablePos("Restart")
    const spot = Math.abs(at.x - 0.25) <= 0.5 && Math.abs(at.d - 6) <= 0.5
    expect(spot ? "on its spot" : `Restart at ${at.x.toFixed(2)},${at.d.toFixed(2)}`).toBe("on its spot")
    // A real hand finds it through the interaction manager, not by a walk of the scene: the
    // puck starts disabled, so it must register when it is first shown.
    const registered = getInteractables().some((i) => i.getSceneObject().name === "Restart")
    expect(registered ? "Restart registered" : "Restart not registered").toBe("Restart registered")
    await untilShown("Wordmark")
    // Repeat stays a no-op at the end: it is hidden, and core ignores the input anyway.
    expect(!!findInteractableByName("Repeat", undefined, true)).toBe(false)

    let since = probe().log().length
    await hand.press("Restart")
    await untilFreshRun(since, "en")
    expect(clipIds(probe().log().slice(since)).length).toBe(1) // just the first order: no intro, no closing
    await until("the play pucks back", () => !shown("Restart") && shown("Repeat") && shown("Slower"), 3000)
    expect(`after Restart: ${pucks()}`).toBe("after Restart: Repeat true, Slower true, Restart false, Gear true")
    await untilHidden("Wordmark")
    await untilAllHome(1)

    // ---- way out 2: a language pick after the end -----------------------------------------
    await finishLevel(hand)
    await until("the end pucks again", () => shown("Restart") && !shown("Repeat"), 3000)
    since = probe().log().length
    await openLevelPanel(hand) // the gear stays live at the end
    await hand.pinch("Lang_sl")
    await untilFreshRun(since, "sl")
    expect(probe().state().lang).toBe("sl")
    await until("the play pucks back after the language pick", () => !shown("Restart") && shown("Repeat") && shown("Slower"), 3000)
    await untilHidden("Wordmark")
  }
}
