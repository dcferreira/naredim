# Naredim design

The interaction and screen design for the build. It builds on the approved brief (`devpost/design-brief.md`); the brief's decisions stand unless this note changes them, and every change is flagged **(changes the brief)**.

- Look and components: the Naredim design system, https://claude.ai/artifact/3t3Y8Mg6veSRBzi4FjWB6k (Bean Buddies). Source files: `design/naredim-ds/`.
- Screens: the Naredim design canvas, https://claude.ai/artifact/Tx55m7xuLYFuGCvTVbmPhc.
- How we got the style: `design/lineup.html` (https://claude.ai/artifact/QJ7TBSoRdfamYD1PaSi6Uu).

Decisions marked (D) were made by Claude at Daniel's request ("I'm fine with having you take the decisions, just show them to me"). Daniel reviews them on the canvas.

## 1. Look (Daniel's pick)
Bean Buddies, from round 2 of the style lineup. Chunky, rounded toon objects with 3-band cel shading and no outlines. Colours are authored at mid value so they keep their hue on the additive display. Every dark detail is a hole. Text is light, on empty frames. The tutor dot becomes **a small orange bean with dot eyes** that bounces when it talks **(changes the brief: "tutor dot" → "tutor bean", same size and place)**. The objects have no faces.

## 2. Scene layout (D)
Units are cm. Lens Studio axes: +X right, +Y up, −Z forward. The origin is the camera at lens start.

- **Placement:** the table is placed once, when the lens starts, relative to the head. The near edge is 40 cm ahead along the head's yaw, and the tabletop is 45 cm below eye level (seated). After that it is world-locked: it doesn't follow the head and needs no placement step. In the preview the camera starts at the origin, so the table always appears framed the same way.
- **Table:** 120 × 80 × 3 cm, top at y = −45. Near edge at z = −40, far edge at z = −120. A plain warm-wood toon slab with a cream edge line, clearly a stand-in.
- **The object band is pulled in (changes the brief):** it spans about 57 cm instead of about 70 cm, so everything fits in the preview's 63.5° view. `d` is the distance from the near edge; the world position is x, top + half height, z = −(40 + d).

| Object | Size | x | d |
|---|---|---|---|
| plate (container) | 26 cm across | 0 | 33 |
| apple | 8 cm | −21 | 27 |
| cup (container) | 9 cm tall | −19 | 39 |
| bowl (container) | 15 cm across | +24.5 | 29 |
| spoon | 18 cm, lying 30° diagonal | +2 | 13 |
| tutor bean | about 5 × 4 cm | −32 | 5 |
| Repeat | 8 cm puck | +14 | 6 |
| Slower | 8 cm puck | +24 | 6 |
| gear | 5 cm | +32 | 6 |

Every object is at least 4 cm clear of the next. The tutor and the button row sit within −32 and +32 cm, which fits the 63.5° preview view when looking at the plate (checked by projection; at +36 the gear touched the frame edge). On real Specs, whose view is narrower, you glance down to reach them **[inferred: device FOV not measured]**.
- **Language panel:** 24 × 17 cm, four 11 × 7 cm buttons in a 2 × 2 grid. It floats 18 cm above the table over the button row, centred x = +18, d = 10, tilted 30° back to face the eye. (At x = +30, about 7 cm of it fell outside the preview view.) A dotted cream thread runs down to the gear. While it's open, the objects can't be grabbed and the bean is quiet.

## 3. A session, screen by screen (D)
Brief: about 12 orders (5 take, 5 put + place, 2 two-step), then a recap.

1. **Start.** On start, the table and objects pop in (0.6 s, staggered). The Naredim wordmark floats above the plate for 2.5 s, then fades. The bean is idle for 1 s, then speaks order 1. There's no start button or title screen.
2. **Order playing.** The bean is speaking and the audio comes from the bean (spatial). Grabbing is allowed during playback. Repeat or Slower restarts the clip.
3. **Waiting.** The bean is idle, with no timer and no score. If nothing is grabbed for 15 s, the bean repeats the order once per order (D, a small addition; it doesn't count as a hint).
4. **Right action.** A chime (≤ 0.5 s), a sparkle on the object and the bean's praise hop (1.2 s); the praise clip (one of 3, rotated) starts when the chime has ended, 0.5 s in, so the two never sound together. After 0.5 s every object glides home (0.8 s), then 0.8 s of quiet, then 0.5 s more for the delayed praise, then the next order (2.6 s after the drop). After a take, the next order starts 1 s after the release, and never less than 2.3 s after the grab (the chime, the longest praise and a 0.3 s gap).
   - **Take orders:** done the moment the right object is grabbed. The reward plays while you hold it. When you let go it glides home, and the next order starts 1 s after the release.
   - **Put orders:** done when the right object is released on or in the right container (see §4).
5. **Wrong action.** Nothing happens. Every release that doesn't finish the order counts as one wrong drop, for the hint ladder only. The object stays where it was dropped. A drop off the table glides back home.
6. **Hint ladder** (on the current order or step):
   - 2 wrong drops: the order replays slowly (the Slower clip).
   - 3: word tags on the order's objects (the object to move, plus the container if there is one), in the current language. A tag is 5 cm tall, 2 cm above its object (8 cm covered the neighbouring objects at real scale).
   - 4: the object to move glows, and its container gets a soft ring.

   Hints clear when the order is done. An order counts as "hinted" once step 1 is reached. Pressing Repeat or Slower yourself never counts.
7. **Two-step orders.** Each step is tracked on its own. Finishing step 1 plays a small step chime with no praise and leaves the objects in place; step 2 gets the full reward. Hints work per step.
8. **Language switch.** Gear → panel → pick a language. The panel closes and the current order replays in the new language. Hint state is kept, and word tags switch language. English is the default at every start (the preview can't keep a saved choice).
9. **Recap.** After order 12, if any order was hinted: a short intro clip ("Let's do the tricky ones again."), then each hinted order once more, with the hint ladder fresh. If none were hinted, skip straight to the end.
10. **End.** The closing line ("Great, we're done."), the bean's praise hop, every object does a small hop, and the wordmark floats above the plate. The table stays. Repeat and Slower hide and a gold Restart puck (a play triangle) pops up in their place; pressing it starts the level again from its first order, freshly shuffled, in the same language. A language pick after the end starts again too, in the new language.

## 4. Hands: grab and drop (D)
- **Grab:** Interaction Kit `Interactable` + `InteractableManipulation` on each object, with a box collider 1 cm larger than the mesh (more for the apple and spoon). The mouse works the same in Interactive Preview. Containers can be grabbed too ("Take the plate").
- **Drop:** on release the object lands on the table straight below the release point (ignoring height, no physics), keeping its home rotation.
- **On / in rules,** measured in x, z from the released object's centre to the container's current centre:

| Order | Counts if within | Then |
|---|---|---|
| on the plate | 11 cm (plate radius minus 2) | rests on the plate at that offset |
| in the bowl | 6.5 cm | snaps into the bowl, centred |
| in the cup (spoon) | 6 cm from the spoon's centre | snaps into the cup, standing at 20° |
| cup on the plate | 11 cm | rests on the plate |

- **Off the table** (centre outside the 120 × 80 rectangle): glides home in 0.8 s.
- **Overlaps** with a non-container are allowed, with no pushing (D: no physics in v1).

## 5. Audio (D)
- **Clip names:** `Assets/Audio/<lang>/<id>.mp3`, where `lang` is `en|sl|pt|de` and `id` is one of:
  - `o01`…`o12` and `o01_slow`…`o12_slow`
  - `praise_1`…`praise_3`
  - `recap_intro`, `closing`

  That is 29 clips per language, 116 in all. Language-free clips: `Assets/Audio/sfx/chime.mp3`, `step_chime.mp3`, `pop.mp3`.
- **Slow clips** are separate TTS takes at about 0.75× rate, not time-stretched.
- **Placeholders** carry the same names. They are generated with macOS `say` where a voice exists (en, pt, de; the slow ones at `-r 120`). Slovene falls back to the English text with a different voice, so it's audibly a placeholder. Daniel's TTS clips drop in later with no code change.
- **Order text** lives in one data file, `Assets/Scripts/orders.ts`: per order, its id, kind (`take|put|two`), the steps (object, container) and the text in each language. Word tags read their nouns from the same file (dictionary form). The Slovene, Portuguese (European) and German texts need a native-speaker check.

| | en | sl | pt | de |
|---|---|---|---|---|
| apple | apple | jabolko | maçã | Apfel |
| cup | cup | skodelica | chávena | Tasse |
| spoon | spoon | žlica | colher | Löffel |
| plate | plate | krožnik | prato | Teller |
| bowl | bowl | skleda | taça | Schüssel |

## 6. Demo video (under 3 min; recorded in Lens Studio Interactive Preview, screen capture at 1080p, camera parked at the seat, the mouse as the hand)
| Time | Shot |
|---|---|
| 0:00–0:10 | Wordmark over the table. Title card: "Naredim: learn a language by acting it out." |
| 0:10–0:25 | Why glasses: real-size objects, your hands, your kitchen. Name the difference from WordRoom (hear and act, not look and pick). |
| 0:25–1:10 | English: 2 take orders, 2 put orders. The rewards. |
| 1:10–1:40 | Wrong drops: nothing happens, then the hint ladder (slower, word tags, glow), then success. |
| 1:40–2:05 | Gear → Slovenščina; a Slovene order; success. |
| 2:05–2:30 | A two-step order, the recap, the closing line. |
| 2:30–2:55 | How it was built (CLAD, SIK, UI Kit, LEAF tests passing), what's next (your real table and objects). The TPR caveat: a classic beginner method, no fluency claims. |

## 7. Build plan
The build plan was made separately during the build; §8 lists what changed. Only one Lens Studio window edits the scene at a time, so scene work was done one piece at a time, while the TypeScript logic, audio and LEAF scenario files were built in parallel without the editor.

## 8. Changes during the build
Where building and previewing proved a number or a choice in §1–6 wrong or incomplete, it was changed. Each change is flagged **(changes the design)**. The single source for positions, radii and timings is now `Assets/Scripts/core/layout.ts`; where this section and §1–6 disagree, this section wins.

1. **The preview camera's view is narrow, so the layout was re-fitted (changes the design).** §2 assumed a 63.5° view. The Specs preview camera measures 36.6° vertical (about 32° horizontal, aspect 0.8755), and §2's single band clipped the bean, the gear, the bowl, the Slower puck and the apple. Compressing x alone could not fit it, so the objects sit in two rows (d about 20 and d about 40), behind the row of the bean and buttons (d 5–6):
   - **Near edge 50 cm** from the eye (was 40; `NEAR_EDGE_AHEAD_CM` in `core/tableFrame.ts`). The tabletop stays 45 cm below eye level.
   - **Start view:** the camera at the origin, pitched −34.3° so it looks at the table point x 0, d 16.
   - **Positions** (x, d in cm; `HOME` and `FIXTURES` in `core/layout.ts`):

     | Object | x | d |
     |---|---|---|
     | plate | −9 | 41 |
     | bowl | +14.5 | 39 |
     | apple | −16 | 21 |
     | cup | +15.5 | 21 |
     | spoon (30° diagonal) | 0 | 19 |
     | tutor bean | −14.75 | 5 |
     | Repeat | −5.25 | 6 |
     | Slower | +5.75 | 6 |
     | gear | +15.25 | 6 |

   - Object sizes are unchanged. §2's 4 cm clearance between objects is relaxed to 3 cm. Measured in the preview at the start view, every object sits at least 2 cm inside the view edge.
   - **Feel unproven:** the plate's far edge is now about 104 cm ahead of the eye, which is beyond seated reach on glasses **[inferred: not tried on a device]**. In the preview the mouse reaches it.
2. **The language panel moved (changes the design).** §2 put it at x +18, d 10, 18 cm up; at the device view about half of it fell outside the frame. It now sits at **x +6, d 16, 14 cm up**, with the same 24 × 17 cm size and 30° backward tilt (measured in normalised view coordinates, the panel stays 0.13 inside the view edge). The four buttons are 10 × 6.5 cm (was 11 × 7) to keep 1 cm of margin to the panel edge. While the panel is open, the objects cannot be grabbed. The panel grows out of the gear in 220 ms (ease-out-back) and shrinks back into it in 150 ms. **The panel was later made text-free (item 14), which replaced the buttons described here.**
3. **Word tags clamp inward.** With the longest words (skodelica, Schüssel, jabolko) the tags over the outer objects ran past the side of the view by up to about 3 cm. A tag now shifts toward the table's centre line, at most 4 cm, until it is in view, and a short tail of three cream beads joins it to its object. Tags stay 5 cm tall, 2 cm above their object.
4. **Slovene placeholder voice (changes §5).** §5 gave Slovene the English text in a different voice. The placeholders instead used the macOS Slovene voice reading the Slovene text, so the audio carried the real words from the first run. The 116 placeholders have since been replaced by the real clips (item 5). The Slovene, Portuguese and German texts are pending a native-speaker check, and the voices are pending a listening check.
5. **Real clips, and slow takes at length scale 1.6 (changes §5; superseded by item 17).** The first real clips were rendered with Piper 1.8.0 (see `tools/audio/README.md`). A slow take is still a separate synthesis, not a time-stretch, but at length scale 1.6, not the nominal 1.33 for 0.75× speed: Piper stretches the sounds and not the pauses, so 1.33 gave takes only 1.06–1.31× longer than the normal ones, and 24 clips failed the 1.2× gate. At 1.6 every slow take is 1.27–1.68× longer. Clip format is mp3, mono, 22.05 kHz, 128 kbit/s.
6. **Forced releases do not count.** §3.5 counts every release that doesn't finish the order. A release the player never chose does not count: opening the panel while holding an object ends the grab, and that release settles where the object is (or glides home if it is off the table) when the panel closes. It adds no wrong drop, never advances the hint ladder, and is replaced by any later release of the same object.
7. **Code-built art instead of AI meshes (changes the design).** The props are built from code at lens start (Lens Studio's MeshBuilder), not generated as 3D models, so the build needs no sign-in and re-runs the same way:
   - **Shapes:** lathed solids for the plate, bowl, cup and apple, a beveled disc for each puck, an extruded handle and a shallow bowl for the spoon, and a squashed pebble for the bean with a black face.
   - **Cel look:** each face takes the light, mid or shadow tone from its angle to a fixed light in the table frame (steps at 0.55 and 0.15), baked into vertex colours and drawn with one unlit vertex-colour material. The table does not rotate and the light is fixed, so the bands do not shimmer. The cup's 20° snap tilt gives a small, accepted shading error. The round apple and bean show faint steps between bands.
   - **Holes:** dark details (cup and bowl openings, bean eyes and mouth, puck icons) are black geometry on an unlit material, which the additive display renders as a hole.
   - **Feedback:** the bean's mouth opens while it speaks and its eyes squint happily for the 1.2 s praise hop; praise bursts a sparkle of stars and dots (0.9 s); every object and puck stands on a faint cream ground ring.
   - **Hint glow (fourth wrong drop):** the object itself shines. Its own mesh is drawn again over it, adding warm bean-coloured light that breathes over 1.6 s (from 6% to 22% added), so the whole object brightens while its colour bands still read. A lit outline (a slightly larger inside-out copy of the object) traces its silhouette. The outline is a hint effect only; the props themselves have no outlines.
   - **Word tags** are set in Fredoka (SIL Open Font Licence; text in `LICENSES/Fredoka-OFL.txt`) in full-strength cream. The project has the 400 weight, with a thin cream outline to give the 600 look.
8. **The wordmark floats over the plate at the start and the end, as designed.** It is the design system's logo (`Assets/Art/naredim-wordmark.svg`) rendered to a texture on a 24 cm card that faces you. At the start it fades in over 0.4 s, floats for 2.5 s with a gentle 0.4 cm bob and fades out over 0.5 s; at the end it returns and stays. Known edge: if the language panel opens during the first 2.5 s, the wordmark waits until the panel closes before it fades.
9. **Text source and timings.** All order texts, praise lines and noun tags are in `Assets/Scripts/core/orders.ts` (not `Assets/Scripts/orders.ts`), so engine-free code can import them. The first order starts 1.6 s after the pop-in begins (0.6 s pop-in plus 1 s idle). The recap intro is a fixed 3.0 s gap before the first recap order, so a missing "clip finished" signal cannot stall the session.
10. **Level 2: eight more orders, picked from the gear panel (adds to §3, §4 and §5).** Level 1 stays the default. The gear panel has a level column; a choice restarts the order list at that level. Level 2 has orders 13 to 20: relations (next to, in front of, behind), "Give me the X" with the bean as the target, and two two-step orders. That makes 20 orders and 45 clips per language (180 clips plus 3 sound effects). All level 2 texts are pending a native-speaker check; they are in one marked block of `Assets/Scripts/core/orders.ts`.
    - **Its own home layout (changes §2).** The level 1 layout packs the table edge to edge in the 36.6° view, and relations need free lanes, so level 2 has its own home positions (`HOME_L2` in `core/layout.ts`): plate (14.8, 46), bowl (−15.6, 35.6), cup (−3.1, 17.3), apple (−0.2, 29.1), spoon (13.2, 21.9, still at its 30° yaw). Level 1 is unchanged.
    - **The plate is at d 46 in level 2**, 1 cm past the 45 cm limit used for level 1. Accepted, with the same reach caveat as the level 1 plate.
    - **Order 17's target is at d 55, the farthest in the lens** (the spoon, behind the bowl, is a large footprint and fits no zone nearer). Reach on a device is unproven for the 46 cm plate and this 55 cm spot, and no device was available **[inferred: not tried on a device]**.
    - **The "behind" rings draw through the bowl.** A target ring behind the bowl would otherwise be hidden by the bowl, so the zone rings are drawn without a depth test and above the props. A ring seen through the bowl reads as "behind". Level 1 rings are unchanged. For a "give" the ring is on the bean.
    - **Picking the level that is already lit replays the current order** and nothing restarts, as a language pick does. After the end of a session it starts that level again.
11. **The orders are shuffled within tiers (changes §3's fixed order).** Level 1 plays takes, then puts, then two-steps, and each tier is shuffled at every start; level 2 plays its six one-step orders, shuffled, then its two two-step orders. *Why:* the sequence now varies between runs, while the tiers keep the climb from take to two-step (§3) that a fully random order would lose. Every order is still played once, and the recap replays the hinted orders in the order they were played.
12. **Held objects ride the tabletop (changes §4).** §4 let the object land straight below the release point of free 3D manipulation. In use, objects went through the table and the far spots, such as behind the bowl, could not be reached. Now a held object slides on the tabletop under the point you aim at: the eye ray is intersected with the tabletop, the object is lifted 2.5 cm, and the position is clamped to the table. The ground ring shows where it will land. Dropping happens where the object is.
    - **Off-table drops are now unreachable** from the lens (§3.5's glide home for an off-table drop and a give released below the near edge). The core still handles those cases.
    - **A direct grab on a device pins the object to the table along the eye ray.** The mouse in the preview aims exactly; how this feels with a real hand is unproven **[inferred: not tried on a device]**.
13. **The shine replaces the halo (changes §3.6 and item 7).** An earlier version drew a halo and rays behind the object at the fourth wrong drop; the table cut them in half. The object itself now shines and breathes instead, with its lit outline, and the container, or the target spot in level 2, gets a ring.
14. **The language panel is text-free (changes §2 and item 2).** The text buttons are gone. A row of four language buttons (each 8 × 6.5 cm) shows a flag on a cream plate: the United States for English (the voice is American), Slovenia, Portugal and Germany. A thin cream divider follows, then two level pills (7.5 × 4.5 cm, a different shape from the languages) with a bar icon each: one filled bar and an outline for Level 1, two filled bars for Level 2. The panel is at most 38 cm wide (the grid is 37.6 cm, 17 cm tall) to stay inside the device view, and every button has a 0.5 cm cream ring; the current language and level get a bean-orange ring and grow by a tenth. This also removes the UI Kit font question: nothing on the panel is text, so the missing č no longer matters. The flags are public domain (`LICENSES/flags-public-domain.md`); flags are national symbols, whose use may be restricted by law in some places, and here they only name a language.
15. **The preview scene is a kitchen with a walnut table (adds to §2).** For the preview only, the table is a walnut-stained 120 × 80 cm table (a 7 cm visible edge, a recessed darker apron and four 6 cm legs) standing on a floor, with a kitchen back wall 40 cm behind its far edge and side walls. The preview shows a room around the table. The images are CC0 (`LICENSES/backdrop-CC0.md`); the tabletop is the Oak Veneer 01 photo, tinted. The objects, their sizes and the layout are unchanged. None of this belongs on a device: it is a stand-in for your own kitchen. The project keeps it in the repository, and it is deleted before publishing to Spectacles (see the submission checklist).
16. **The reward chime and the praise are sequenced.** The chime (0.5 s) plays alone and the praise starts when it ends, so they never sound together. After a put, the next order is 2.6 s after the drop (§3.4 has the breakdown); after a take it is 1 s after the release and never less than 2.3 s after the grab. The wait is derived from the longest praise clip (`PRAISE_SECONDS` in `core/commands.ts`, 1.5 s) plus a 0.3 s gap, so a long praise is never cut off.
17. **The voices are ElevenLabs Voice Library voices (changes §5 and item 5).** All four languages use Eleven v4, picked by ear (30 Nov 2026): English "Hope - Professional, Clear and Natural" (US, to match the US flag), Slovene "Blax - Social media", Portuguese (European) "Joana - Natural and gentle" and German "Lea - Clear and Feminine". Rendered on the ElevenLabs Starter plan, which includes a commercial licence. Hope, Joana and Lea are verified by ElevenLabs for their language; **Blax is described as Slovenian by its owner and is not verified for Slovene**, so the Slovene voice in particular needs a native speaker's ear. Eleven v4 ignores a speed setting, so a slow take is the normal take stretched to 0.75 speed (about 1.3 times longer), not a separate synthesis. The one-second limit on praise clips was dropped: the next order now waits for the longest praise (item 16). No clip uses a Piper voice any more; the Piper tooling stays in `tools/audio` as the fallback if a voice has to be re-rendered. Details, terms and the fallback are in `tools/audio/README.md`.
