// Done criterion 2: a wrong drop does nothing and the order stays active.
// Mirrors tools/logic/done-criteria.test.ts, "done criterion 2", first case: the object
// dropped on the table, far from the plate. The second case (the wrong object on the right
// container) is Criterion2bScenario, because it needs a fresh ladder.
// The core test's "release of an object never grabbed" step has no hand equivalent: a hand
// cannot release what it never held, so it stays in the node test only.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CM, NaredimLeafInteractor, cmdTypes, expectSceneAt, probe, requireFreshLens, startAt, untilSceneAt} from "./NaredimLeafSupport"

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
    // ...and the apple really is there in the scene, not just in core's books.
    await untilSceneAt("apple", 50, 70, 3000)

    // Time passing changes nothing either, and the apple is still where it was dropped:
    // a wrong drop must not send it home, whatever core's record says.
    const quiet = probe().log().length
    await sleep(2000)
    expect(probe().log().length).toBe(quiet)
    expectSceneAt("apple", 50, 70)
  }
}
