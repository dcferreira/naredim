// Done criterion 3: the hint ladder. 2 wrong drops replay slowly, 1 more shows the word,
// 1 more makes the object glow. Mirrors tools/logic/done-criteria.test.ts, "done criterion 3".
// Each wrong drop must add its own placement and exactly one new rung, never an earlier or later one.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {NaredimLeafInteractor, cmdTypes, probe, requireFreshLens, STEP_MS, sceneHeight, startAt, tagWord, untilGone, untilSceneAt, untilShown, untilSpeech} from "./NaredimLeafSupport"
import {NOUNS} from "../core/orders"

@component
export class Criterion3Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    await startAt(hand, 8) // order 8: "Put the apple in the bowl."

    let heard: Promise<boolean> = Promise.resolve(false)
    const wrongDrop = async () => {
      const before = probe().log().length
      // Watch for speech from before the drop: a replay is short and may end before we look.
      heard = untilSpeech(true, STEP_MS).then(() => true, () => false)
      await hand.dropAt("apple", -50, 70) // on the table, far from every container
      await sleep(800)
      await untilSceneAt("apple", -50, 70, 3000) // the placement was really carried out
      return probe().log().slice(before)
    }

    const first = await wrongDrop()
    expect(cmdTypes(first).join(",")).toBe("place")

    const second = await wrongDrop()
    expect(cmdTypes(second).join(",")).toBe("place,playClip")
    const slow = second.find((c) => c.type === "playClip")
    expect(!!slow && slow.type === "playClip" && slow.clip.lang === "en" && slow.clip.id === "o08_slow").toBe(true)
    // The slow replay is really heard, and no word is shown yet.
    expect(await heard).toBe(true)
    expect(tagWord("apple")).toBeNull()

    const third = await wrongDrop()
    expect(cmdTypes(third).join(",")).toBe("place,showTags")
    const tags = third.find((c) => c.type === "showTags")
    expect(!!tags && tags.type === "showTags" && tags.objects.join(",") === "apple,bowl" && tags.lang === "en").toBe(true)
    // The words are really on the objects, in English.
    await untilShown("Tag_apple")
    await untilShown("Tag_bowl")
    expect(tagWord("apple")).toBe(NOUNS.en.apple)
    expect(tagWord("bowl")).toBe(NOUNS.en.bowl)

    const fourth = await wrongDrop()
    expect(cmdTypes(fourth).join(",")).toBe("place,glow")
    const glow = fourth.find((c) => c.type === "glow")
    expect(!!glow && glow.type === "glow" && glow.object === "apple" && glow.ring === "bowl").toBe(true)
    // The apple really glows and the bowl is really ringed.
    await untilShown("Glow_apple")
    await untilShown("Ring_bowl")

    expect(probe().state().hinted.join(",")).toBe("o08")

    // The right drop clears every hint from the scene.
    // Drop it inside the bowl but off its centre: the placement snaps it to the centre and sets
    // it in the bowl. That is only visible for the half second before the reward sends every
    // object home, so it is checked straight after the drop.
    const bowl = probe().state().positions.bowl
    const restHeight = sceneHeight("apple")
    await hand.dropAt("apple", bowl.x + 4, bowl.d)
    await untilSceneAt("apple", bowl.x, bowl.d, 300) // snapped to the centre, not left 4 cm off
    expect(sceneHeight("apple") - restHeight > 1).toBe(true) // and set down in the bowl
    await untilGone("Tag_apple")
    await untilGone("Tag_bowl")
    await untilGone("Glow_apple")
    await untilGone("Ring_bowl")
  }
}
