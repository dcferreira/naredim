// Done criterion 3: the hint ladder. 2 wrong drops replay slowly, 1 more shows the word,
// 1 more makes the object glow. Mirrors tools/logic/done-criteria.test.ts, "done criterion 3".
// Each wrong drop must add its own placement and exactly one new rung, never an earlier or later one.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {NaredimLeafInteractor, cmdTypes, probe, requireFreshLens, startAt} from "./NaredimLeafSupport"

@component
export class Criterion3Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    await startAt(hand, 8) // order 8: "Put the apple in the bowl."

    const wrongDrop = async () => {
      const before = probe().log().length
      await hand.dropAt("apple", -50, 70) // on the table, far from every container
      await sleep(800)
      return probe().log().slice(before)
    }

    const first = await wrongDrop()
    expect(cmdTypes(first).join(",")).toBe("place")

    const second = await wrongDrop()
    expect(cmdTypes(second).join(",")).toBe("place,playClip")
    const slow = second.find((c) => c.type === "playClip")
    expect(!!slow && slow.type === "playClip" && slow.clip.lang === "en" && slow.clip.id === "o08_slow").toBe(true)

    const third = await wrongDrop()
    expect(cmdTypes(third).join(",")).toBe("place,showTags")
    const tags = third.find((c) => c.type === "showTags")
    expect(!!tags && tags.type === "showTags" && tags.objects.join(",") === "apple,bowl" && tags.lang === "en").toBe(true)

    const fourth = await wrongDrop()
    expect(cmdTypes(fourth).join(",")).toBe("place,glow")
    const glow = fourth.find((c) => c.type === "glow")
    expect(!!glow && glow.type === "glow" && glow.object === "apple" && glow.ring === "bowl").toBe(true)

    expect(probe().state().hinted.join(",")).toBe("o08")
  }
}
