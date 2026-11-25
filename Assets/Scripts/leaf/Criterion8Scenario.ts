// Level switch: a fresh lens is level 1 at o01. Picking a level in the middle of an order, with a
// prop in the hand, closes the panel, lets go of the prop, restarts at the level's first order and
// glides everything to that level's home.
//   a. Hold the spoon (not o01's target) and pick Level 1 again: picking the current level is a
//      replay (the panel closes, the order is spoken again, nothing restarts; only the spoon in the hand
//      settles back).
//   b. Hold the spoon and pick Level 2: panel closed, o13, all five props at the level-2 home, and the
//      spoon let go (the lens says it is no longer held).
//   c. Pick Level 1: o01 again at the level-1 home.
// The prop is held by a SECOND hand (a second interactor) while the first works the gear panel.
// Asserts the scene: panel really closed, props really at the homes. Run it alone from a fresh lens.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {
  NaredimLeafInteractor,
  chooseLevel,
  clipIds,
  cmdTypes,
  openLevelPanel,
  panelShown,
  pickLevel,
  probe,
  requireFreshLens,
  untilAllHome,
  untilHeld,
  untilHidden,
  untilOrder,
  untilOrderId,
} from "./NaredimLeafSupport"

@component
export class Criterion8Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    const holder = new NaredimLeafInteractor()
    requireFreshLens()

    // 1. Fresh lens: level 1, order o01, props at the level-1 home (in the scene).
    await untilOrder(1)
    expect(probe().state().level).toBe(1)
    expect(probe().state().orderId).toBe("o01")
    await untilAllHome(1)

    // The second hand takes a prop and keeps it for a few seconds; a cut-off drag is not under test.
    const hold = async (name: string, ms: number) => {
      const target = findInteractableByName(name)
      if (!target) throw new Error(`"${name}" has no Interactable (or is disabled)`)
      const dragging = holder.drag(target, vec3.zero(), ms).catch(() => {})
      await untilHeld(name)
      return {dragging}
    }
    // The drag loop can stall once the prop is disabled by the panel: never wait for it past 3 s.
    const letGo = async (h: {dragging: Promise<void>}) => {
      await Promise.race([h.dragging, sleep(3000)])
    }

    // 2a. Spoon in the hand, Level 1 picked again: the panel closes, o01 is spoken again, no restart.
    let dragging = await hold("spoon", 4000)
    expect(probe().state().orderId).toBe("o01") // holding a non-target solves nothing
    await openLevelPanel(hand)
    let mark = probe().log().length
    await pickLevel(hand, 1)
    await sleep(1000)
    let after = probe().log().slice(mark)
    expect(cmdTypes(after).indexOf("closePanel") >= 0).toBe(true)
    // No restart: nothing but the held spoon is sent home. (A spoon the hand carried off the table
    // settles back; the other four props never move.)
    const glides = after.filter((c) => c.type === "glideHome") as {objects: string[]}[]
    expect(glides.map((g) => g.objects.join(",")).join(";")).toBe(glides.length ? "spoon" : "")
    expect(clipIds(after).indexOf("o01") >= 0).toBe(true) // the current order replays
    expect(probe().state().orderId).toBe("o01")
    expect(panelShown()).toBe(false)
    await letGo(dragging)
    await untilHeld("spoon", false)
    await untilAllHome(1)

    // 2b. Spoon in the hand, Level 2 picked mid-order: closed panel, o13, everything at the L2 home,
    //     and the spoon let go.
    dragging = await hold("spoon", 15000) // far longer than the check: only the lens can let it go in time
    await openLevelPanel(hand)
    mark = probe().log().length
    await pickLevel(hand, 2)
    await untilOrderId("o13", mark)
    after = probe().log().slice(mark)
    expect(cmdTypes(after)[0]).toBe("closePanel")
    expect(cmdTypes(after).indexOf("glideHome") >= 0).toBe(true)
    expect(probe().state().level).toBe(2)
    expect(probe().state().orderId).toBe("o13")
    expect(probe().state().panelOpen).toBe(false)
    expect(panelShown()).toBe(false)
    await untilHidden("PanelSurface")
    await untilHeld("spoon", false, 2000) // let go by the lens, not by the end of the hold
    await untilAllHome(2) // all five props at HOME_L2 in the scene, the spoon too
    await letGo(dragging)
    await untilAllHome(2)

    // 3. Back to level 1: o01 again, at the level-1 home.
    mark = probe().log().length
    await chooseLevel(hand, 1)
    await untilOrderId("o01", mark)
    expect(probe().state().level).toBe(1)
    expect(probe().state().orderId).toBe("o01")
    expect(clipIds(probe().log().slice(mark)).indexOf("o01")).toBeGreaterThan(-1)
    expect(panelShown()).toBe(false)
    await untilAllHome(1)
  }
}
