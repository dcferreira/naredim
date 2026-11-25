// Done criterion 2, second case: the wrong object on the right container is also nothing.
// Mirrors tools/logic/done-criteria.test.ts, "the wrong object on the right container is also
// nothing" (a fresh ladder: the spoon is the first wrong drop of order 6).
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CM, NaredimLeafInteractor, cmdTypes, probe, requireFreshLens, sceneHeight, startAt, untilSceneAt} from "./NaredimLeafSupport"

@component
export class Criterion2bScenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    await startAt(hand, 6) // order 6: "Put the apple on the plate."

    const plate = probe().state().positions.plate
    const restHeight = sceneHeight("spoon")
    const before = probe().log().length
    await hand.dropAt("spoon", plate.x, plate.d)
    await sleep(1500)
    const fresh = probe().log().slice(before)
    expect(cmdTypes(fresh).join(",")).toBe("place") // one placement, no hint, no reward
    expect(probe().state().orderId).toBe("o06")
    expect(probe().state().wrongDrops).toBe(1)
    expect(Math.abs(probe().state().positions.spoon.x - plate.x) < CM).toBe(true)
    expect(Math.abs(probe().state().positions.spoon.d - plate.d) < CM).toBe(true)
    await untilSceneAt("spoon", plate.x, plate.d, 3000) // really there in the scene, not just in core
    // The spoon rests ON the plate: the director carried out the placement, lifting it clear of
    // the tabletop (a placement that is logged but never executed leaves it at the table).
    expect(sceneHeight("spoon") - restHeight > 0.5).toBe(true)
  }
}
