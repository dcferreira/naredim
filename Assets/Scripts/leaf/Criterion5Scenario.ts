// Done criterion 5: switch to Slovene through the gear, then 12 orders, the recap and the
// closing line. Mirrors tools/logic/done-criteria.test.ts, "done criterion 5", through the
// real panel: Gear puck -> panel -> the Slovenščina button.
// Order-agnostic: orders are read from the probe as they come (a fixed sequence with the shuffle
// off, shuffled within tiers when on). The wrong drops go on the 4th and 9th orders PRESENTED, and
// the recap is asserted in play order.
// Needs the M2 scene (LanguagePanel, Lang_sl) and takes real time: run it with
// __leaf__timeout_secs = 900.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CLIP_IDS, CLIP_TEXT, NOUNS, levelOrders} from "../core/orders"
import type {OrderId} from "../core/orders"
import {
  NaredimLeafInteractor,
  activeOrder,
  clipIds,
  langButtonLookIssues,
  langLabelOneLine,
  langLabelSize,
  langLabelWidthShare,
  startScaleSampler,
  cmdTypes,
  probe,
  requireFreshLens,
  solveOrder,
  tagWord,
  until,
  wrongObjectFor,
  untilGone,
  untilFirstOrder,
  untilOrderAfter,
  untilShown,
  untilSpeech,
} from "./NaredimLeafSupport"

@component
export class Criterion5Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    // A wrong drop on the active order: a take is wronged by another prop; a put by its own prop
    // dropped far from the container.
    const wrongDrop = async () => {
      const o = activeOrder()
      const wrong = o.kind === "take" ? wrongObjectFor(o) : o.steps[0].object
      const before = probe().log().length
      await hand.dropAt(wrong, -50, 70)
      await sleep(800)
      return probe().log().slice(before)
    }
    const panelOpen = () => findSceneObjectByName("PanelSurface").enabled
    const panelScale = () => findSceneObjectByName("PanelSurface").getTransform().getLocalScale().x

    const played: OrderId[] = [] // the orders in the order they were presented
    await untilFirstOrder()
    for (let n = 1; n <= levelOrders(1).length; n++) {
      const o = activeOrder()
      played.push(o.id)
      const markNext = probe().log().length

      if (n === 4) {
        expect(o.kind).toBe("take")
        await wrongDrop()
        await wrongDrop() // 2 wrong drops: hinted
      }
      if (n === 6) {
        // gear -> panel -> Slovenščina: the current (6th) order replays in Slovene
        let before = probe().log().length
        const opening = startScaleSampler("PanelSurface")
        let grew: {shown: boolean; scale: number}[] = []
        try {
          await hand.press("Gear")
          await until("the panel open", panelOpen)
          // It grows from the gear (220 ms) rather than popping in at full size, and settles at full size.
          await until("the panel at full size", () => Math.abs(panelScale() - 1) < 0.001, 1000)
        } finally {
          grew = opening.stop().filter((s) => s.shown)
        }
        expect(grew.length > 0 && grew[0].scale < 0.99).toBe(true)
        // The design system's panel look: English is current here.
        for (const b of ["Lang_en", "Lang_sl", "Lang_pt", "Lang_de"]) expect(langButtonLookIssues(b, b === "Lang_en").join("; ")).toBe("")
        // Big labels, read at arm's length, all in one type size (mixed sizes in a 2 x 2 grid read
        // as a bug): the longest name spans about 80% of its button, the others less.
        const langs = ["Lang_en", "Lang_sl", "Lang_pt", "Lang_de"]
        const sizes = langs.map(langLabelSize)
        const sizeSpread = Math.max(...sizes) / Math.min(...sizes)
        expect(`one size: ${sizeSpread <= 1.01 ? "yes" : sizes.map((s) => s.toFixed(1)).join(",")}`).toBe("one size: yes")
        const widest = Math.max(...langs.map(langLabelWidthShare))
        expect(`widest ${widest >= 0.7 && widest <= 0.85 ? "ok" : widest.toFixed(2)}`).toBe("widest ok")
        // ...and no name wraps (the width alone can't show it: wrapping caps the width).
        expect(langs.filter((b) => !langLabelOneLine(b)).join(",")).toBe("")
        expect(cmdTypes(probe().log().slice(before)).join(",")).toBe("stopSpeech")
        before = probe().log().length
        const slovene = untilSpeech(true, 5000) // watch from before the pinch
        const closing = startScaleSampler("PanelSurface")
        let shrank: {shown: boolean; scale: number}[] = []
        try {
          await hand.pinch("Lang_sl")
          await until("the panel closed", () => !panelOpen())
        } finally {
          shrank = closing.stop().filter((s) => s.shown && s.scale < 0.99)
        }
        // It shrinks away (150 ms) rather than vanishing on the pick.
        expect(shrank.length >= 1).toBe(true)
        await slovene // the order really plays again, audibly
        await until("the 6th order replayed in Slovene", () => clipIds(probe().log().slice(before)).length > 0)
        const fresh = probe().log().slice(before)
        expect(cmdTypes(fresh).slice(0, 2).join(",")).toBe("closePanel,playClip")
        const c = fresh[1]
        expect(c.type === "playClip" && c.clip.lang === "sl" && c.clip.id === o.id).toBe(true)
      }
      if (n === 9) {
        expect(o.kind).toBe("put")
        const prop = o.steps[0].object
        const container = o.steps[0].container as "plate" | "bowl" | "cup"
        await wrongDrop()
        await wrongDrop()
        const third = await wrongDrop()
        const tags = third.find((c) => c.type === "showTags")
        expect(!!tags && tags.type === "showTags" && tags.objects.join(",") === `${prop},${container}` && tags.lang === "sl").toBe(true)
        // The words are really on the objects, in Slovene.
        await untilShown(`Tag_${prop}`)
        await untilShown(`Tag_${container}`)
        expect(tagWord(prop)).toBe(NOUNS.sl[prop])
        expect(tagWord(container)).toBe(NOUNS.sl[container])
        const fourth = await wrongDrop()
        const glow = fourth.find((c) => c.type === "glow")
        expect(!!glow && glow.type === "glow" && glow.object === prop && glow.ring === container).toBe(true)
        await untilShown(`Glow_${prop}`)
        await untilShown(`Ring_${container}`)
      }
      await solveOrder(hand, o)
      if (n === 9) {
        // The right action clears every hint from the scene.
        const prop = o.steps[0].object
        const container = o.steps[0].container as "plate" | "bowl" | "cup"
        await untilGone(`Tag_${prop}`)
        await untilGone(`Tag_${container}`)
        await untilGone(`Glow_${prop}`)
        await untilGone(`Ring_${container}`)
      }
      if (n < levelOrders(1).length) await untilOrderAfter(o.id, markNext)
    }

    // After order 12 the recap intro plays, then the recap replays the hinted orders.
    await until("recap intro", () => clipIds(probe().log()).slice(-1)[0] === "recap_intro")
    // state().hinted is sorted by order id, not by play: compare as a set, then check the play order below.
    const hintedIds = [played[3], played[8]]
    expect(probe().state().hinted.join(",")).toBe(hintedIds.slice().sort().join(","))
    await until("the recap on the 4th order played", () => probe().state().recap && probe().state().orderId === hintedIds[0], 15000)
    expect(probe().state().wrongDrops).toBe(0) // fresh ladder
    await solveOrder(hand, activeOrder())
    await until("the recap on the 9th order played", () => probe().state().orderId === hintedIds[1])
    await solveOrder(hand, activeOrder())
    await until("the session ended", () => probe().state().phase === "ended", 30000)
    // The wordmark comes back over the table at the end, and stays.
    await untilShown("Wordmark")

    const log = probe().log()
    const spoken = log.flatMap((c) => (c.type === "playClip" && c.clip.id.indexOf("praise") !== 0 ? [c.clip] : []))
    expect(spoken.slice(-4).map((c) => c.id).join(",")).toBe(["recap_intro", ...hintedIds, "closing"].join(","))
    expect(spoken.slice(-4).every((c) => c.lang === "sl")).toBe(true)
    expect(clipIds(log).slice(-1)[0]).toBe("closing")
    const types: string[] = cmdTypes(log)
    for (const t of ["beanHop", "hopAll", "showWordmark", "end"]) expect(types.indexOf(t) >= 0).toBe(true)
    expect(types.filter((t) => t === "end").length).toBe(1)

    // 12 orders + 2 recapped orders, rewards and step chimes counted exactly.
    const sfx = log.flatMap((c) => (c.type === "playSfx" ? [c.sfx] : []))
    expect(sfx.filter((s) => s === "chime").length).toBe(14)
    expect(sfx.filter((s) => s === "step_chime").length).toBe(2)

    // English until the switch, Slovene after; every clip exists with text.
    const clips = log.flatMap((c) => (c.type === "playClip" ? [c.clip] : []))
    for (const clip of clips) {
      expect(CLIP_IDS.indexOf(clip.id) >= 0).toBe(true)
      expect(CLIP_TEXT[clip.lang][clip.id].length).toBeGreaterThan(0)
    }
    const firstSl = clips.findIndex((c) => c.lang === "sl")
    expect(firstSl).toBeGreaterThan(0)
    expect(clips.slice(0, firstSl).every((c) => c.lang === "en")).toBe(true)
    expect(clips.slice(firstSl).every((c) => c.lang === "sl")).toBe(true)
    expect(clips[firstSl].id).toBe(played[5])
  }
}
