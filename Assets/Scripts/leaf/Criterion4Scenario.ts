// Done criterion 4: pinching Repeat replays the order, pinching Slower plays it slowly.
// Mirrors tools/logic/done-criteria.test.ts, "done criterion 4".
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {NaredimLeafInteractor, activeOrder, clipIds, probe, requireFreshLens, startAt, untilSpeech} from "./NaredimLeafSupport"

@component
export class Criterion4Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    await startAt(hand, 3) // the 3rd order presented (a take) is active and has been spoken
    const id = activeOrder().id

    // Wait for the order to finish speaking, so any sound after a press is the press's own.
    await untilSpeech(false)

    let before = probe().log().length
    const repeatHeard = untilSpeech(true, 5000) // watch from before the pinch: the clip is short
    await hand.press("Repeat")
    expect(probe().log().slice(before).map((c) => c.type).join(",")).toBe("playClip")
    expect(clipIds(probe().log().slice(before)).join(",")).toBe(id)
    await repeatHeard // the speech audio really played

    await untilSpeech(false)
    before = probe().log().length
    const slowerHeard = untilSpeech(true, 5000)
    await hand.press("Slower")
    expect(probe().log().slice(before).map((c) => c.type).join(",")).toBe("playClip")
    expect(clipIds(probe().log().slice(before)).join(",")).toBe(`${id}_slow`)
    await slowerHeard
  }
}
