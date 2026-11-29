// Level 2, "give me": the bean is the target. o16 (give me the apple): the wrong object at the
// bean is wrong; the apple at the bean is a reward and glides home. Then o19, the two-step order
// (apple behind the bowl, then give me the cup): a step chime after step 1, a reward after step 2.
// Order-agnostic: o16 and o19 are reached by playing whatever order comes by hand (shuffled or not).
// Reaches o16 and o19 by playing the orders before them by hand (a jump would be a write path into the session,
// which the read-only probe rule forbids). Takes real time: run it with a longer timeout than the default is NOT needed (the LEAF default is 600 s; the run takes about 2 min).
// Asserts the scene: the apple really sits at the bean, then really is home; the chimes really
// sound. Run it alone from a fresh lens.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {FIXTURES, GIVE_RADIUS} from "../core/layout"
import {
  NaredimLeafInteractor,
  beanSpot,
  clipIds,
  cmdTypes,
  expectSceneAt,
  homePos,
  probe,
  relationPoint,
  requireFreshLens,
  sfxAudio,
  enterLevel2,
  solveL2Until,
  startSampler,
  untilAllHome,
  until,
  untilOrderAfter,
  untilSceneAt,
  untilSceneNear,
  untilSpeech,
  watchAudio,
} from "./NaredimLeafSupport"

@component
export class Criterion7Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    hand.assertHeld = true // every grab must really pick up the named prop (the cup hides the apple at HOME_L2)
    requireFreshLens()
    await enterLevel2(hand)
    // o16 "Give me the apple." is among the first six orders presented: solve what comes before it.
    await solveL2Until(hand, (id) => id === "o16")
    expect(probe().state().orderId).toBe("o16")
    const bean = beanSpot()

    // 1. The cup at the bean is the wrong object: one placement, no reward, it stays there.
    let mark = probe().log().length
    await hand.dropAt("cup", bean.x, bean.d)
    await sleep(1500)
    expect(cmdTypes(probe().log().slice(mark)).join(",")).toBe("place")
    expect(probe().state().orderId).toBe("o16")
    expect(probe().state().wrongDrops).toBe(1)
    await untilSceneAt("cup", bean.x, bean.d, 3000)
    expectSceneAt("cup", bean.x, bean.d)

    // 2. The apple at the bean: reward, and the apple glides home. Sampled every frame, so the
    //    apple is seen AT the bean before it is seen home.
    const sampler = startSampler("apple")
    mark = probe().log().length
    await hand.dropAt("apple", bean.x, bean.d)
    await untilSpeech(true) // the praise
    const reward = probe().log().slice(mark)
    expect(cmdTypes(reward).slice(0, 5).join(",")).toBe("place,playSfx,sparkle,beanHop,playClip")
    expect(clipIds(reward)[0].startsWith("praise_")).toBe(true)
    await untilOrderAfter("o16", mark)
    const h = homePos(2, "apple")
    await untilSceneNear("apple", h.x, h.d, 1)
    const seen = sampler.stop()
    const nearBean = seen.some((s) => s.logLen > mark &&  Math.hypot(s.pos.x - FIXTURES.bean.x, s.pos.d - FIXTURES.bean.d) <= GIVE_RADIUS)
    expect(nearBean).toBe(true)
    expect(cmdTypes(probe().log().slice(mark)).indexOf("glideHome") >= 0).toBe(true)
    await untilAllHome(2) // the cup too

    // 3. Solve whatever comes by hand until o19: apple behind the bowl, then give me the cup.
    //    (The two-step orders come last, o19 and o20 in either order; o20 is solved like any other.)
    await solveL2Until(hand, (id) => id === "o19")
    expect(probe().state().orderId).toBe("o19")

    // 4. Step 1 (apple behind the bowl): a step chime, no reward, still o19, now on step 2.
    const bowl = probe().state().positions.bowl
    const behind = relationPoint("behind", bowl, "bowl")
    const chime = watchAudio(sfxAudio)
    mark = probe().log().length
    await hand.dropAt("apple", behind.x, behind.d)
    await sleep(800)
    chime.stop()
    const step1 = probe().log().slice(mark)
    expect(cmdTypes(step1).join(",")).toBe("place,playSfx")
    expect((step1[1] as {sfx: string}).sfx).toBe("step_chime")
    expect(clipIds(step1).length).toBe(0) // no praise yet
    expect(probe().state().orderId).toBe("o19")
    expect(probe().state().stepIndex).toBe(1)
    expect(chime.heard()).toBe(true) // the step chime really sounded
    expectSceneAt("apple", behind.x, behind.d) // and the apple stays where it was put

    // 5. Step 2 (give me the cup): the reward, then everything glides home. o19 may be the last order of
    //    the level: then the session ends instead of speaking another order.
    const reward2 = watchAudio(sfxAudio)
    mark = probe().log().length
    await hand.dropAt("cup", bean.x, bean.d)
    await untilSpeech(true)
    reward2.stop()
    const end = probe().log().slice(mark)
    expect(cmdTypes(end).slice(0, 5).join(",")).toBe("place,playSfx,sparkle,beanHop,playClip")
    expect((end[1] as {sfx: string}).sfx).toBe("chime")
    expect(clipIds(end)[0].startsWith("praise_")).toBe(true)
    expect(reward2.heard()).toBe(true)
    await until("the next order spoken, or the level ended", () => {
      const st = probe().state()
      return st.phase === "ended" || st.phase === "recapIntro" || (st.orderId !== null && st.orderId !== "o19" && st.phase === "order" && clipIds(probe().log().slice(mark)).indexOf(st.orderId) >= 0)
    })
    await untilAllHome(2)
  }
}
