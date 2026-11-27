// Level 2, relations: pick Level 2 in the gear panel, then "in front of" and "behind" orders.
// Mirrors tools/logic/level2.test.ts ("setLevel", "hint ladder on level 2") through the real panel.
// Drop points come from the design numbers (zone middle = R + 8 cm from the reference), not from
// the resolver. Asserts the scene as well as the probe: props really at homeFor(2), the wrong-side
// cup really left where it was dropped, the zone ring really drawn, then really gone.
// Order-agnostic: o14 and o15 are found among the first orders presented (shuffle on or off).
// Run it alone from a fresh lens.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {FOOTPRINT_R} from "../core/layout"
import {levelOrders} from "../core/orders"
import {
  L2_NAMES,
  NaredimLeafInteractor,
  enterLevel2,
  clipIds,
  cmdTypes,
  expectSceneAt,
  homePos,
  probe,
  relationPoint,
  requireFreshLens,
  untilAllHome,
  untilGone,
  untilFirstOrder,
  untilOrderAfter,
  solveL2Until,
  untilSceneAt,
  untilShown,
  untilSpeech,
  wrongSidePoint,
} from "./NaredimLeafSupport"

@component
export class Criterion6Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    hand.assertHeld = true // every grab must really pick up the named prop (the cup hides the apple at HOME_L2)
    requireFreshLens()
    await untilFirstOrder()

    // 1. Gear -> Level 2: the order restarts at the level's first order (an o13-o18 put, o13 when the
    //    shuffle is off), level 2, props at the level-2 home.
    await enterLevel2(hand)
    expect(probe().state().level).toBe(2)
    expect(levelOrders(2).some((x) => x.id === probe().state().orderId && x.kind === "put")).toBe(true)
    await untilAllHome(2) // scene positions within 1 cm of homeFor(2)
    for (const id of ["apple", "cup", "spoon", "plate", "bowl"] as const) {
      const h = homePos(2, id)
      expect(Math.abs(probe().state().positions[id].x - h.x) < 1 && Math.abs(probe().state().positions[id].d - h.d) < 1).toBe(true)
    }

    // 2. o14 and o15 are both among the first six orders (puts), in any order when shuffled. Solve
    //    what comes by hand until one of them is active, run its block, and then the other's.
    const done = {o14: false, o15: false}
    for (let guard = 0; guard < 6 && !(done.o14 && done.o15); guard++) {
      const id = await solveL2Until(hand, (x) => (x === "o14" && !done.o14) || (x === "o15" && !done.o15))
      if (id === "o14") {
        await relationBlockFront(hand)
        done.o14 = true
      } else {
        await relationBlockBehind(hand)
        done.o15 = true
      }
    }
    expect(done.o14 && done.o15).toBe(true)
  }
}

// o14: the cup in front of the bowl. One drop BEHIND the bowl is wrong: only a placement, no reward,
// the cup stays where it was dropped. A right drop (in front): chime + praise + sparkle + hop, the cup is
// placed and then, with everything else, glides home; the next order follows.
async function relationBlockFront(hand: NaredimLeafInteractor): Promise<void> {
  expect(probe().state().orderId).toBe("o14")
  const bowl = probe().state().positions.bowl
  const behind = wrongSidePoint("inFrontOf", bowl, "bowl") // behind the bowl
  let mark = probe().log().length
  await hand.dropAt("cup", behind.x, behind.d)
  await sleep(1500)
  const wrong = probe().log().slice(mark)
  expect(cmdTypes(wrong).join(",")).toBe("place")
  expect(probe().state().orderId).toBe("o14")
  expect(probe().state().wrongDrops).toBe(1)
  await untilSceneAt("cup", behind.x, behind.d, 3000)
  expectSceneAt("cup", behind.x, behind.d)

  const front = relationPoint("inFrontOf", bowl, "bowl")
  mark = probe().log().length
  await hand.dropAt("cup", front.x, front.d)
  await untilSpeech(true) // the praise is playing
  const reward = probe().log().slice(mark)
  expect(cmdTypes(reward).slice(0, 5).join(",")).toBe("place,playSfx,playClip,sparkle,beanHop")
  expect(clipIds(reward)[0].startsWith("praise_")).toBe(true)
  await untilOrderAfter("o14", mark)
  expect(cmdTypes(probe().log().slice(mark)).indexOf("glideHome") >= 0).toBe(true)
  await untilAllHome(2)
}

// o15: the cup behind the bowl. Four wrong drops (the front of the bowl is the wrong side); the
// fourth reaches the glow tier, whose command carries a zone. Then the right drop ends the order
// and the ring is gone.
async function relationBlockBehind(hand: NaredimLeafInteractor): Promise<void> {
  expect(probe().state().orderId).toBe("o15")
  const bowl = probe().state().positions.bowl
  const front = relationPoint("inFrontOf", bowl, "bowl")
  let mark = probe().log().length
  for (let i = 0; i < 4; i++) {
    await hand.dropAt("cup", front.x, front.d)
    await sleep(800)
  }
  expect(probe().state().wrongDrops).toBe(4)
  const glow = probe().log().slice(mark).filter((c) => c.type === "glow")
  expect(glow.length).toBe(1)
  const g = glow[0] as {object: string; zone?: {x: number; d: number; r: number}}
  expect(g.object).toBe("cup")
  expect(g.zone !== undefined).toBe(true)
  // The zone ring sits where the rings of cup and bowl just touch: R_bowl + R_cup + 3 behind.
  const zx = bowl.x
  const zd = bowl.d + FOOTPRINT_R.bowl + FOOTPRINT_R.cup + 3
  expect(Math.abs((g.zone as {x: number}).x - zx) < 1 && Math.abs((g.zone as {d: number}).d - zd) < 1).toBe(true)
  // ...and it is really drawn in the scene.
  await untilShown(L2_NAMES.zoneRing)

  const back = relationPoint("behind", bowl, "bowl")
  mark = probe().log().length
  await hand.dropAt("cup", back.x, back.d)
  await untilOrderAfter("o15", mark)
  await untilGone(L2_NAMES.zoneRing)
  await untilAllHome(2)
}
