// Level switch: a fresh lens is level 1 at its first take order (o01 when the shuffle is off). Picking a level in the middle of an order, with a
// prop in the hand, closes the panel, lets go of the prop, restarts at the level's first order (o13 when not shuffled; with the shuffle on, "the first take" /
// "the first level-2 order", whichever the lens draws) and glides everything to that level's home.
//   a. Hold a prop that is not the active order's target and pick Level 1 again: picking the current level is a
//      replay (the panel closes, the order is spoken again, nothing restarts; only the spoon in the hand
//      settles back).
//   b. Hold that prop and pick Level 2: panel closed, a level-2 put, all five props at the level-2 home, and the
//      prop let go (the lens says it is no longer held).
//   c. Pick Level 1: a level-1 take order again at the level-1 home.
// The prop is held by a SECOND hand (a second interactor) while the first works the gear panel.
// Asserts the scene: panel really closed, props really at the homes. Run it alone from a fresh lens.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {levelOrders} from "../core/orders"
import {
  NaredimLeafInteractor,
  activeOrder,
  chooseLevel,
  clipIds,
  cmdTypes,
  openLevelPanel,
  panelShown,
  pickLevel,
  probe,
  requireFreshLens,
  untilAllHome,
  untilFirstOrder,
  untilHeld,
  wrongObjectFor,
  untilHidden,
  until,
} from "./NaredimLeafSupport"

@component
export class Criterion8Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    const holder = new NaredimLeafInteractor()
    requireFreshLens()

    // 1. Fresh lens: level 1, a take order ("the first take"), props at the level-1 home (in the scene).
    await untilFirstOrder()
    expect(probe().state().level).toBe(1)
    const first = activeOrder()
    expect(first.kind).toBe("take")
    // The prop the hand will hold: any that the first order does not ask for (grabbing the target
    // would solve it).
    const held = wrongObjectFor(first)
    await untilAllHome(1)
    // The order that is active (and spoken) after a level pick: the level's first order.
    const untilLevelFirst = (level: 1 | 2, kind: "take" | "put", since: number) =>
      until(`the level ${level} first order (a ${kind}) spoken`, () => {
        const st = probe().state()
        const id = st.orderId
        const o = levelOrders(level).find((x) => x.id === id)
        return st.level === level && !!o && o.kind === kind && st.phase === "order" && clipIds(probe().log().slice(since)).indexOf(o.id) >= 0
      })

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

    // 2a. A prop in the hand, Level 1 picked again: the panel closes, the order is spoken again, no restart.
    let dragging = await hold(held, 4000)
    expect(probe().state().orderId).toBe(first.id) // holding a non-target solves nothing
    await openLevelPanel(hand)
    let mark = probe().log().length
    await pickLevel(hand, 1)
    await sleep(1000)
    let after = probe().log().slice(mark)
    expect(cmdTypes(after).indexOf("closePanel") >= 0).toBe(true)
    // No restart: nothing but the held prop is sent home. (A prop the hand carried off the table
    // settles back; the other four never move.)
    const glides = after.filter((c) => c.type === "glideHome") as {objects: string[]}[]
    expect(glides.map((g) => g.objects.join(",")).join(";")).toBe(glides.length ? held : "")
    expect(clipIds(after).indexOf(first.id) >= 0).toBe(true) // the current order replays
    expect(probe().state().orderId).toBe(first.id) // and it is still the same one: no new draw
    expect(panelShown()).toBe(false)
    await letGo(dragging)
    await untilHeld(held, false)
    await untilAllHome(1)

    // 2b. A prop in the hand, Level 2 picked mid-order: closed panel, the first level-2 order, everything at
    //     the L2 home, and the prop let go.
    dragging = await hold(held, 15000) // far longer than the check: only the lens can let it go in time
    await openLevelPanel(hand)
    mark = probe().log().length
    await pickLevel(hand, 2)
    await untilLevelFirst(2, "put", mark)
    after = probe().log().slice(mark)
    expect(cmdTypes(after)[0]).toBe("closePanel")
    expect(cmdTypes(after).indexOf("glideHome") >= 0).toBe(true)
    expect(probe().state().level).toBe(2)
    expect(levelOrders(2).some((x) => x.id === probe().state().orderId)).toBe(true) // the first level-2 order
    expect(probe().state().panelOpen).toBe(false)
    expect(panelShown()).toBe(false)
    await untilHidden("PanelSurface")
    await untilHeld(held, false, 2000) // let go by the lens, not by the end of the hold
    await untilAllHome(2) // all five props at HOME_L2 in the scene, the held one too
    await letGo(dragging)
    await untilAllHome(2)

    // 3. Back to level 1: its first take order (a fresh draw when shuffled), at the level-1 home.
    mark = probe().log().length
    await chooseLevel(hand, 1)
    await untilLevelFirst(1, "take", mark)
    expect(probe().state().level).toBe(1)
    expect(activeOrder().kind).toBe("take")
    expect(clipIds(probe().log().slice(mark)).indexOf(activeOrder().id)).toBeGreaterThan(-1)
    expect(panelShown()).toBe(false)
    await untilAllHome(1)
  }
}
