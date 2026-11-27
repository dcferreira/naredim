// Done criterion 3: the hint ladder. 2 wrong drops replay slowly, 1 more shows the word,
// 1 more makes the object glow. Mirrors tools/logic/done-criteria.test.ts, "done criterion 3".
// Each wrong drop must add its own placement and exactly one new rung, never an earlier or later one.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CM, NaredimLeafInteractor, activeOrder, cmdTypes, glowParts, optionalObject, probe, requireFreshLens, STEP_MS, sceneHeight, shineBreath, shineOwnMaterial, startAt, startSampler, tagTextOnTop, tagWord, until, untilGone, untilSceneAt, untilShown, untilSpeech} from "./NaredimLeafSupport"
import {NOUNS} from "../core/orders"
import {DROP_RULES} from "../core/layout"

@component
export class Criterion3Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    await startAt(hand, 8) // the 8th order presented is a put ("Put the apple in the bowl." when not shuffled)
    const o = activeOrder()
    expect(o.kind).toBe("put")
    const prop = o.steps[0].object
    const container = o.steps[0].container as "plate" | "bowl" | "cup"

    let heard: Promise<boolean> = Promise.resolve(false)
    const wrongDrop = async () => {
      const before = probe().log().length
      // Watch for speech from before the drop: a replay is short and may end before we look.
      heard = untilSpeech(true, STEP_MS).then(() => true, () => false)
      await hand.dropAt(prop, -50, 70) // on the table, far from every container
      await sleep(800)
      await untilSceneAt(prop, -50, 70, 3000) // the placement was really carried out
      return probe().log().slice(before)
    }

    const first = await wrongDrop()
    expect(cmdTypes(first).join(",")).toBe("place")

    const second = await wrongDrop()
    expect(cmdTypes(second).join(",")).toBe("place,playClip")
    const slow = second.find((c) => c.type === "playClip")
    expect(!!slow && slow.type === "playClip" && slow.clip.lang === "en" && slow.clip.id === `${o.id}_slow`).toBe(true)
    // The slow replay is really heard, and no word is shown yet.
    expect(await heard).toBe(true)
    expect(tagWord(prop)).toBeNull()

    const third = await wrongDrop()
    expect(cmdTypes(third).join(",")).toBe("place,showTags")
    const tags = third.find((c) => c.type === "showTags")
    expect(!!tags && tags.type === "showTags" && tags.objects.join(",") === `${prop},${container}` && tags.lang === "en").toBe(true)
    // The words are really on the objects, in English.
    await untilShown(`Tag_${prop}`)
    await untilShown(`Tag_${container}`)
    expect(tagWord(prop)).toBe(NOUNS.en[prop])
    expect(tagWord(container)).toBe(NOUNS.en[container])
    // The word is drawn over its pill, at full strength, not dimmed by the pill's fill.
    expect(tagTextOnTop(prop)).toBe(true)
    expect(tagTextOnTop(container)).toBe(true)

    const fourth = await wrongDrop()
    expect(cmdTypes(fourth).join(",")).toBe("place,glow")
    const glow = fourth.find((c) => c.type === "glow")
    expect(!!glow && glow.type === "glow" && glow.object === prop && glow.ring === container).toBe(true)
    // The prop really glows and the container is really ringed.
    await untilShown(`Glow_${prop}`)
    await untilShown(`Ring_${container}`)
    // The prop itself shines: a breathing shine layer and its silhouette, no halo or rays.
    expect(!!glowParts(prop).shine && !!glowParts(prop).hull).toBe(true)
    expect(shineOwnMaterial(prop)).toBe(true) // the hull keeps its own, unchanged
    expect(optionalObject(`Glow_${prop}`)!.getChildrenCount()).toBe(0) // no halo, no rays
    expect((await shineBreath(prop, 1000)) > 0.05).toBe(true)

    expect(probe().state().hinted.join(",")).toBe(o.id)

    // The right drop clears every hint from the scene.
    // Drop it inside the container but off its centre: the placement snaps it to the centre and sets
    // it in the container. That is only visible until the reward sends every object home, so the
    // scene is sampled every frame and judged between the `place` and `glideHome` commands.
    const bowl = probe().state().positions[container]
    const restHeight = sceneHeight(prop)
    const before = probe().log().length
    const sampler = startSampler(prop)
    await hand.dropAt(prop, bowl.x + 4, bowl.d)
    await until("the reward glide", () => probe().log().slice(before).some((c) => c.type === "glideHome"))
    const samples = sampler.stop()
    const fresh = probe().log().slice(before)
    const placeAt = before + fresh.findIndex((c) => c.type === "place" && c.object === prop)
    const glideAt = before + fresh.findIndex((c) => c.type === "glideHome")
    const settled = samples.filter((s) => s.logLen > placeAt && s.logLen <= glideAt)
    expect(placeAt >= before && settled.length > 0).toBe(true)
    const last = settled[settled.length - 1]
    // snapped to the centre, not left 4 cm off (unless the container is the plate)
    // An "in" container (bowl, cup) snaps it to the centre; the plate lets it rest where released.
    const snaps = DROP_RULES[container].snap
    const wantX = snaps ? bowl.x : bowl.x + 4
    expect(Math.abs(last.pos.x - wantX) < CM && Math.abs(last.pos.d - bowl.d) < CM).toBe(true)
    expect(last.height - restHeight > 0.5).toBe(true) // and set down in the bowl
    await untilGone(`Tag_${prop}`)
    await untilGone(`Tag_${container}`)
    await untilGone(`Glow_${prop}`)
    await untilGone(`Ring_${container}`)
  }
}
