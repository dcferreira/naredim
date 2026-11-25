# Naredim style round 1: shared context for every designer

You are one of seven designers, each exploring ONE visual direction for Naredim. You can't see the others; make your direction as strong and distinct as possible within its brief.

## The product (from the approved design brief, `devpost/design-brief.md`; these decisions are settled)
Naredim (Slovene for "do it / I'll do it") is a lens for Snap Spectacles (SPECS AR glasses) that teaches a language by "act it out" (Total Physical Response). Five minutes at breakfast, at your own kitchen table: a small **tutor dot** at the table edge speaks an order ("Put the apple on the plate"), and you do it with your hands: grab the apple, drop it on the plate. You hear the order; you don't read it.

- Table: virtual stand-in for your kitchen table, 120 × 80 cm, long side facing you, near edge ~40 cm in front. (In the mockups the backdrop already shows a real table; draw the lens content on it.)
- 5 virtual objects at real size, near half of the table: **apple** (~8 cm), **cup** (~9 cm tall), **spoon** (~18 cm long), **plate** (~26 cm across), **bowl** (~15 cm across). Plate, bowl and cup are containers.
- **Tutor dot**: ~4 cm glowing dot sitting on the table at the near edge, left. Pulses while it speaks; the voice comes from it.
- **Control row** on the table at the near edge, right: **Repeat** (big, ~8 cm), **Slower** (big, ~8 cm), **gear** (smaller, ~5 cm) at the end.
- **Language panel**: opens just above the gear when pinched; four big buttons: English, Slovenščina, Português, Deutsch. Closes on pick.
- Right action → a chime, short spoken praise ("Well done!"), a brief **sparkle** on the object, then objects glide back.
- Wrong action → nothing happens (no buzz, no red, no score).
- Hint ladder on the current order: 2 wrong drops → slower replay; +1 → **the word appears as text on the object** ("apple"/"jabolko"); +1 → **the object glows**.
- Orders are audio only. No score, no streaks, no timers. Calm, kind, adult-friendly (beginners of any age, at breakfast).

## The medium: this is what makes it different from a screen
- **Additive see-through display.** The lens can only ADD light to the real room. Black = fully transparent. Dark colours are faint; nothing can be darker than the room behind it. There are no opaque dark panels: a "dark panel" just isn't there. Light, saturated or pale colours read best. Text must be light and large.
- The view is narrow; everything sits in the near half of the table, where you look down at your hands.
- Real hands do the grabbing (no cursor). Targets are big and highlight when your hand aims at them.
- It will be built in Lens Studio with Snap's UI Kit (buttons, panels; themeable colours, materials, fonts) and Interaction Kit, plus 3D objects (generated or modelled) with materials and simple shaders. So your style must be buildable as: 3D object look (material/shader style), a few 3D/flat UI pieces, one font family, particle sparkle, glow. No photographs.

## How to draw the mockups (mandatory, so all directions compare fairly)
Each screen is the wearer's view: 1600 × 900, the shared backdrop `../../shared/backdrop.svg` (the real kitchen, morning light) as the bottom layer, and ALL lens content in one layer on top with `mix-blend-mode: plus-lighter` (true additive light). Do not draw dark plates, shadows-as-dark, or black outlines in the lens layer: they would be invisible on the glasses, and plus-lighter makes them vanish here too. That is the honest test. Contact shadows under objects are not possible either (you can't darken the table); if you want grounding, use a faint light ring or reflection.

Shared layout (pixel centres in the 1600 × 900 frame; keep these so screens line up across directions; ~6 px per cm in the object band):
- apple (520, 690) ~50 px across · cup (670, 640) ~55 px tall · spoon (800, 735) ~110 px long, lying diagonally · plate (980, 670) ellipse ~165 × 60 px · bowl (1160, 640) ~95 px across
- tutor dot (300, 815) ~28 px (plus its glow)
- control row along the near edge, right: Repeat (1180, 835) ~70 px, Slower (1290, 835) ~70 px, gear (1385, 840) ~45 px
- language panel: above the gear, centred ~(1300, 610), 4 big buttons stacked or 2×2, ~360 × 220 px overall

Use a page shell like:
```html
<!doctype html><html><head><meta charset="utf-8"><title>…</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=…&display=swap">
<style>html,body{margin:0;background:#000}
.frame{position:relative;width:1600px;height:900px;overflow:hidden;transform-origin:0 0}
.frame>img.room{position:absolute;inset:0;width:100%;height:100%}
.lens{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}
</style></head><body><div class="frame"><img class="room" src="../../shared/backdrop.svg" alt=""><div class="lens">…your SVG/HTML…</div></div>
<script>/* scale .frame to fit window width */ const f=document.querySelector('.frame');const fit=()=>{const s=Math.min(innerWidth/1600,innerHeight/900);f.style.transform=`scale(${s})`};addEventListener('resize',fit);fit();</script></body></html>
```
Draw objects as inline SVG (gradients, filters fine) or CSS. They should suggest the 3D look your direction would have in the lens. Fonts: Google Fonts only (they'll be shown in a page that only allows fonts.googleapis.com). No external images except the backdrop.

## Deliverables (in your own folder `design/styles/<key>/`, and ONLY there)
1. `start.html`: the table at the start of a session. All 5 objects, the tutor dot **pulsing/speaking** (show the speaking state: rings, waves, whatever your style does), the control row. A small caption is NOT allowed in the lens (orders are audio only).
2. `hint.html`: hint steps 2 + 3 on order "Put the apple on the plate": the word label on the apple ("apple") and the apple glowing; the plate can carry its label too ("plate"). Repeat/Slower visible.
3. `reward.html`: the right drop: apple resting on the plate, sparkle on it, the dot doing its praise state. If your direction shows the praise as a tiny visual (not text), do that; no score.
4. `language.html`: the language panel open above the gear, with the 4 languages (English highlighted as current, one hovered by the hand-aim state), objects still on the table.
5. `objects.html`: a style sheet page (not over the backdrop; any background you like, but show each object ALSO once over a mid-grey with plus-lighter so the additive look is visible): the 5 objects, the dot (idle / speaking / praise), the 3 buttons (idle / aimed / pressed), the hint label, the glow, the sparkle, type specimen.
6. `logo.svg`: a "Naredim" wordmark in your style, light-on-transparent (it may appear in the lens and in the demo video title).
7. `meta.json`:
```json
{"key":"<key>","name":"<direction name>","pitch":"<one sentence>",
 "swatches":[{"hex":"#…","use":"…"}],
 "fonts":"<display · body · (mono)>",
 "build":"<2–3 sentences: how this is made in Lens Studio: object materials/shaders, UI Kit theming, sparkle/glow>",
 "notes":{"Shape":"…","Objects":"…","Motion":"…","On the glasses":"<how it stays visible on an additive display; any contrast or readability concern>"}}
```
Write in plain, short sentences. British or American English is fine; no em-dashes as asides.

## Self-check
Render your screens with headless Brave and look at them:
`"/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" --headless=new --disable-gpu --hide-scrollbars --window-size=1600,900 --screenshot=<your folder>/shots/<name>.png file://<abs path to html>`
Put screenshots only in `design/styles/<key>/shots/`. Use only your own folder for scratch files. Fix what looks wrong (one or two passes), then stop.

## Report back
Tag each claim `[verified: <path or command>]` or `[inferred]`. List the files you wrote and anything you couldn't do.
