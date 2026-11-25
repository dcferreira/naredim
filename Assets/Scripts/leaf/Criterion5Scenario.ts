// Done criterion 5: switch to Slovene through the gear, then 12 orders, the recap and the
// closing line. Mirrors tools/logic/done-criteria.test.ts, "done criterion 5", through the
// real panel: Gear puck -> panel -> the Slovenščina button.
// Needs the M2 scene (LanguagePanel, Lang_sl) and takes real time: run it with
// __leaf__timeout_secs = 900.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CLIP_IDS, CLIP_TEXT, NOUNS, levelOrders} from "../core/orders"
import {
  NaredimLeafInteractor,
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
  untilGone,
  untilOrder,
  untilShown,
  untilSpeech,
} from "./NaredimLeafSupport"

@component
export class Criterion5Scenario extends Scenario {
  async run(): Promise<void> {
    const hand = new NaredimLeafInteractor()
    requireFreshLens()
    const wrongDrop = async () => {
      const before = probe().log().length
      await hand.dropAt("apple", -50, 70)
      await sleep(800)
      return probe().log().slice(before)
    }
    const panelOpen = () => findSceneObjectByName("PanelSurface").enabled
    const panelScale = () => findSceneObjectByName("PanelSurface").getTransform().getLocalScale().x

    const L1 = levelOrders(1)
    for (const o of L1) {
      const n = Number(o.id.slice(1))
      await untilOrder(n)

      if (o.id === "o04") {
        await wrongDrop()
        await wrongDrop() // 2 wrong drops: hinted
      }
      if (o.id === "o06") {
        // gear -> panel -> Slovenščina: the current order replays in Slovene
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
        await until("order 6 replayed in Slovene", () => clipIds(probe().log().slice(before)).length > 0)
        const fresh = probe().log().slice(before)
        expect(cmdTypes(fresh).slice(0, 2).join(",")).toBe("closePanel,playClip")
        const c = fresh[1]
        expect(c.type === "playClip" && c.clip.lang === "sl" && c.clip.id === "o06").toBe(true)
      }
      if (o.id === "o09") {
        await wrongDrop()
        await wrongDrop()
        const third = await wrongDrop()
        const tags = third.find((c) => c.type === "showTags")
        expect(!!tags && tags.type === "showTags" && tags.objects.join(",") === "cup,plate" && tags.lang === "sl").toBe(true)
        // The words are really on the objects, in Slovene.
        await untilShown("Tag_cup")
        await untilShown("Tag_plate")
        expect(tagWord("cup")).toBe(NOUNS.sl.cup)
        expect(tagWord("plate")).toBe(NOUNS.sl.plate)
        const fourth = await wrongDrop()
        const glow = fourth.find((c) => c.type === "glow")
        expect(!!glow && glow.type === "glow" && glow.object === "cup" && glow.ring === "plate").toBe(true)
        await untilShown("Glow_cup")
        await untilShown("Ring_plate")
      }
      await solveOrder(hand, o)
      if (o.id === "o09") {
        // The right action clears every hint from the scene.
        await untilGone("Tag_cup")
        await untilGone("Tag_plate")
        await untilGone("Glow_cup")
        await untilGone("Ring_plate")
      }
    }

    // After order 12 the recap intro plays, then the recap replays the hinted orders.
    await until("recap intro", () => clipIds(probe().log()).slice(-1)[0] === "recap_intro")
    expect(probe().state().hinted.join(",")).toBe("o04,o09")
    await until("recap on o04", () => probe().state().recap && probe().state().orderId === "o04", 15000)
    expect(probe().state().wrongDrops).toBe(0) // fresh ladder
    await solveOrder(hand, L1[3])
    await until("recap on o09", () => probe().state().orderId === "o09")
    await solveOrder(hand, L1[8])
    await until("the session ended", () => probe().state().phase === "ended", 30000)
    // The wordmark comes back over the table at the end, and stays.
    await untilShown("Wordmark")

    const log = probe().log()
    const spoken = log.flatMap((c) => (c.type === "playClip" && c.clip.id.indexOf("praise") !== 0 ? [c.clip] : []))
    expect(spoken.slice(-4).map((c) => c.id).join(",")).toBe("recap_intro,o04,o09,closing")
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
    expect(clips[firstSl].id).toBe("o06")
  }
}
