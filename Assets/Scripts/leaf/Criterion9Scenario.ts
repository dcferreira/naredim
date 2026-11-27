// Table drag: a held object rides the tabletop under the eye ray through it.
// (b) Level 2, o15 (the cup behind the bowl): the ray from the eye is turned to point at the
//     middle of the zone behind the bowl (the far side of the table), the way a mouse points in
//     the preview. Letting go there counts as right.
// (a) A drag with the hand sinking below the table: the object never goes under the tabletop.
// Both parts run and are reported together, so a failure names every broken one.
// Order-agnostic: o15 is reached whenever the lens presents it (shuffle on or off), and the sinking drag
// uses a prop the active order does not ask for.
// Run it alone from a fresh lens.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {GrabbableObject} from "../lens/GrabbableObject"
import {
  NaredimLeafInteractor,
  probe,
  relationPoint,
  requireFreshLens,
  startAtL2,
  startSampler,
  untilOrderAfter,
  activeOrder,
  wrongObjectFor,
} from "./NaredimLeafSupport"

const SINK_CM = 25 // how far the hand sinks in (a): well under the tabletop

@component
export class Criterion9Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    hand.assertHeld = true
    requireFreshLens()
    const failures: string[] = []

    // (b) Level 2 up to o15, then the cup pointed at the middle of the zone behind the bowl.
    await startAtL2(hand, 15)
    const bowl = probe().state().positions.bowl
    const back = relationPoint("behind", bowl, "bowl")
    const root = findSceneObjectByName("Naredim").getTransform()
    const restY = (findSceneObjectByName("cup").getComponent(GrabbableObject.getTypeName()) as unknown as GrabbableObject).getRestY()
    // The spot itself, at the cup's resting height: where the ray points is where it lands.
    const aim = root.getWorldTransform().multiplyPoint(new vec3(back.x, restY, -back.d))
    const mark = probe().log().length
    await hand.pointAt("cup", aim)
    let notRight = ""
    try {
      await untilOrderAfter("o15", mark) // a right drop: praise, then the next order
    } catch (e) {
      notRight = `${e}`
    }
    const s = probe().state()
    const placed = probe()
      .log()
      .slice(mark)
      .find((c) => c.type === "place") as {x: number; d: number} | undefined
    print(
      `[c9] (b) aimed at x ${back.x.toFixed(1)} d ${back.d.toFixed(1)}; cup placed at ${placed ? `x ${placed.x.toFixed(1)} d ${placed.d.toFixed(1)}` : "nowhere"}; order ${s.orderId}, wrong drops ${s.wrongDrops}`,
    )
    if (notRight) failures.push(`(b) the aimed drop behind the bowl was not right (order ${s.orderId}, ${s.wrongDrops} wrong): ${notRight}`)

    // (a) At the order after o15 (or still o15): drag a prop the active order does not use, with the
    //     hand sinking below the table; sample its height every frame.
    const prop = wrongObjectFor(activeOrder())
    const sampler = startSampler(prop)
    await hand.moveHand(prop, new vec3(0, -SINK_CM, 0))
    const heights = sampler.stop().map((x) => x.height)
    const lowest = Math.min(...heights)
    print(`[c9] (a) ${prop} height over ${heights.length} frames: lowest ${lowest.toFixed(2)} cm above the tabletop`)
    if (!(lowest >= 0)) failures.push(`(a) the ${prop} went ${(-lowest).toFixed(1)} cm under the tabletop`)
    await sleep(800)

    if (failures.length > 0) throw new Error(failures.join("; "))
  }
}
