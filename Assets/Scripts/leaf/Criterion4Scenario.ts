// Done criterion 4: pinching Repeat replays the order, pinching Slower plays it slowly.
// Mirrors tools/logic/done-criteria.test.ts, "done criterion 4".
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {NaredimLeafInteractor, clipIds, probe, requireFreshLens, startAt} from "./NaredimLeafSupport"

@component
export class Criterion4Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    await startAt(hand, 3) // order 3 is active and has been spoken

    let before = probe().log().length
    await hand.press("Repeat")
    expect(probe().log().slice(before).map((c) => c.type).join(",")).toBe("playClip")
    expect(clipIds(probe().log().slice(before)).join(",")).toBe("o03")

    before = probe().log().length
    await hand.press("Slower")
    expect(probe().log().slice(before).map((c) => c.type).join(",")).toBe("playClip")
    expect(clipIds(probe().log().slice(before)).join(",")).toBe("o03_slow")
  }
}
