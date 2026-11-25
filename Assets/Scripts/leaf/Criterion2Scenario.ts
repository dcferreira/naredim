// Done criterion 2: a wrong drop does nothing and the order stays active.
// Mirrors tools/logic/done-criteria.test.ts, "done criterion 2", first case: the object
// dropped on the table, far from the plate. The second case (the wrong object on the right
// container) is Criterion2bScenario, because it needs a fresh ladder.
// The core test's "release of an object never grabbed" step has no hand equivalent: a hand
// cannot release what it never held, so it stays in the node test only.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {NaredimLeafInteractor, cmdTypes, probe, requireFreshLens, startAt} from "./NaredimLeafSupport"

const CM = 1.5 // how close, in cm, an object must land to where it was let go

@component
export class Criterion2Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    await startAt(hand, 6) // order 6: "Put the apple on the plate."

    // The apple, dropped on the table far from the plate: exactly one placement, nothing else.
    const before = probe().log().length
    await hand.dropAt("apple", 50, 70)
    await sleep(1500)
    const fresh = probe().log().slice(before)
    expect(cmdTypes(fresh).join(",")).toBe("place")
    expect(probe().state().orderId).toBe("o06")
    expect(Math.abs(probe().state().positions.apple.x - 50) < CM).toBe(true)
    expect(Math.abs(probe().state().positions.apple.d - 70) < CM).toBe(true)

    // Time passing changes nothing either.
    const quiet = probe().log().length
    await sleep(1000)
    expect(probe().log().length).toBe(quiet)
  }
}
