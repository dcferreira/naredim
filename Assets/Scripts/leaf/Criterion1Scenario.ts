// Done criterion 1: hear an order, act, get the reward, the next order follows.
// Mirrors tools/logic/done-criteria.test.ts, "done criterion 1".
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {HOME} from "../core/layout"
import {NaredimLeafInteractor, clipIds, probe, requireFreshLens, until, untilBeanPulses, untilHidden, untilSceneAt, untilShown} from "./NaredimLeafSupport"

@component
export class Criterion1Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    // The Naredim wordmark floats over the table at the start...
    await untilShown("Wordmark")

    // On start, order 1 ("Take the apple.") is spoken in English.
    await until("order 1 spoken in English", () =>
      probe().log().some((c) => c.type === "playClip" && c.clip.lang === "en" && c.clip.id === "o01"),
    )
    expect(probe().state().orderId).toBe("o01")
    // ...and then fades away (shown for 2.5 s, then a 0.5 s fade).
    await untilHidden("Wordmark", 4000)

    // Pick the apple up and let go: the chime, praise, and then order 2.
    const before = probe().log().length
    await hand.dropAt("apple", 0, 40)
    await until("the chime and the first praise", () => {
      const fresh = probe().log().slice(before)
      return fresh.some((c) => c.type === "playSfx" && c.sfx === "chime") && clipIds(fresh).indexOf("praise_1") >= 0
    })
    // The bean pulses while it speaks: the next spoken line (the praise is over by now), and
    // only while the speech audio plays.
    await untilBeanPulses()
    await until("order 2 spoken", () => clipIds(probe().log().slice(before)).indexOf("o02") >= 0)
    expect(probe().state().orderId).toBe("o02")
    // The reward glides every object home: the apple is really back where it started.
    await untilSceneAt("apple", HOME.apple.x, HOME.apple.d)
  }
}
