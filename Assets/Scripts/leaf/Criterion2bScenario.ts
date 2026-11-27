// Done criterion 2, second case: the wrong object on the right container is also nothing.
// Mirrors tools/logic/done-criteria.test.ts, "the wrong object on the right container is also
// nothing" (a fresh ladder: the wrong prop is the first wrong drop of the 6th order presented, a put).
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CM, NaredimLeafInteractor, activeOrder, cmdTypes, probe, requireFreshLens, sceneHeight, startAt, untilSceneAt, wrongObjectFor} from "./NaredimLeafSupport"

@component
export class Criterion2bScenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    await startAt(hand, 6) // the 6th order presented is the first put
    const o = activeOrder()
    expect(o.kind).toBe("put")
    const wrong = wrongObjectFor(o) // a prop the order does not use
    const container = o.steps[0].container as "plate" | "bowl" | "cup"
    const plate = probe().state().positions[container]
    const restHeight = sceneHeight(wrong)
    const before = probe().log().length
    await hand.dropAt(wrong, plate.x, plate.d)
    await sleep(1500)
    const fresh = probe().log().slice(before)
    expect(cmdTypes(fresh).join(",")).toBe("place") // one placement, no hint, no reward
    expect(probe().state().orderId).toBe(o.id)
    expect(probe().state().wrongDrops).toBe(1)
    expect(Math.abs(probe().state().positions[wrong].x - plate.x) < CM).toBe(true)
    expect(Math.abs(probe().state().positions[wrong].d - plate.d) < CM).toBe(true)
    await untilSceneAt(wrong, plate.x, plate.d, 3000) // really there in the scene, not just in core
    // The wrong prop rests ON the container: the director carried out the placement, lifting it clear of
    // the tabletop (a placement that is logged but never executed leaves it at the table).
    expect(sceneHeight(wrong) - restHeight > 0.5).toBe(true)
  }
}
