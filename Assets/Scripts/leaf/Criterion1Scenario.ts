// Done criterion 1: hear an order, act, get the reward, the next order follows.
// Order-agnostic: the first order is whichever take order the lens presents (o01 when the shuffle is off).
// Mirrors tools/logic/done-criteria.test.ts, "done criterion 1".
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {HOME} from "../core/layout"
import {NaredimLeafInteractor, activeOrder, clipIds, probe, requireFreshLens, until, untilBeanPulses, untilFirstOrder, untilHidden, untilOrderAfter, untilSceneAt, untilShown} from "./NaredimLeafSupport"

@component
export class Criterion1Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    // The Naredim wordmark floats over the table at the start...
    await untilShown("Wordmark")

    // On start, the first order (a take order) is spoken in English.
    await untilFirstOrder()
    const first = activeOrder()
    expect(first.kind).toBe("take")
    expect(probe().log().some((c) => c.type === "playClip" && c.clip.lang === "en" && c.clip.id === first.id)).toBe(true)
    const target = first.steps[0].object
    // ...and then fades away (shown for 2.5 s, then a 0.5 s fade).
    await untilHidden("Wordmark", 4000)

    // Pick the ordered prop up and let go: the chime, praise, and then the next order.
    const before = probe().log().length
    await hand.dropAt(target, 0, 40)
    await until("the chime and the first praise", () => {
      const fresh = probe().log().slice(before)
      return fresh.some((c) => c.type === "playSfx" && c.sfx === "chime") && clipIds(fresh).indexOf("praise_1") >= 0
    })
    // The bean pulses while it speaks: the next spoken line (the praise is over by now), and
    // only while the speech audio plays.
    await untilBeanPulses()
    await untilOrderAfter(first.id, before)
    expect(probe().state().orderId).not.toBe(first.id)
    // The reward glides every object home: the prop is really back where it started.
    await untilSceneAt(target, HOME[target].x, HOME[target].d)
  }
}
