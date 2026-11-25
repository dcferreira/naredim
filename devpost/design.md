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
4. **Right action.** A chime, a praise clip (one of 3, rotated), a sparkle on the object and the bean's praise hop (1.2 s). After 0.5 s every object glides home (0.8 s), then 0.8 s of quiet, then the next order.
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
10. **End.** The closing line ("Great, we're done."), the bean's praise hop, every object does a small hop, and the wordmark floats above the plate. The table stays. To start again, restart the lens (no restart button in v1).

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

## 7. Build plan (D)
Sizes are agent time: S is under half a day, M about a day, L about 2 days. There is one Lens Studio scene and it must have one writer at a time, so the CLAD chats run one after another. Each chat runs its work in parallel internally where the packages don't depend on each other.

| WP | What | Size | Needs | Done when (LEAF / check) |
|---|---|---|---|---|
| B1 | Scene skeleton: the table stand-in, placed head-relative at start; primitive placeholders at the §2 positions | S | none | LEAF: every object, the bean and the buttons exist within 1 cm of their §2 position in preview |
| B2 | Session engine, pure TS: `orders.ts`; a state machine for orders, steps, wrong counts, the hint ladder, the recap list, language and the idle repeat | M | none | LEAF drives the engine with fake events: the ladder at 2/3/4 wrong; take/put/two-step completion; the recap holds exactly the hinted orders |
| B3 | Grab and drop: SIK interactables, the §4 on/in/off-table rules, home glide; events to B2 | M | B1 | LEAF: dropping the apple 10 cm from the plate centre counts, 12 cm doesn't; off-table returns home |
| B4 | Audio: placeholder clips via `say`, the clip manifest, the player (spatial on the bean, normal or slow, language), SFX | S | none | Every clip id resolves for all 4 languages; LEAF: Repeat or Slower plays the right clip id |
| B5 | Controls and language panel: UI Kit buttons themed as pucks, the panel, wiring to B2 and B4 | M | B1, B2, B4 | LEAF: gear → Slovenščina → the current order plays as `sl/oNN` |
| B6 | Hint and reward visuals: word tags (Fredoka), glow, container ring, sparkle VFX, bean states, wordmark intro and outro | M | B1, B2 | LEAF: after 3 wrong drops the tag text equals the noun in the current language; glow on at 4 |
| B7 | Toon look: Shader Graph toon ramp material, chunky object meshes, the bean mesh with face holes | L | B1 | Preview screenshots match the canvas boards (Daniel's eye) |
| B8 | LEAF scenarios for done criteria 1–5, plus one full-session run; report pass/fail | M | B2–B6 | All 5 criteria pass in preview; criteria without a test are listed |
| B9 | Polish, video camera setup, README and Devpost text | S | all | Daniel walks through "After the build: judge it" in the brief |

**CLAD chats** (one at a time, a fresh chat each, Lens Studio open):
1. **Chat 1, basic flow:** B1, B2, B4, then B3 and B5, then B8 (criteria 1–5 on primitives). This follows the brief's "get the basic flow working first".
2. **Chat 2, look:** B7, then B6, using the Naredim design system as the visual source; LEAF re-run.
3. **Chat 3, polish:** B9, fixes from Daniel's walkthrough, LEAF re-run.

**Daniel, in parallel:** real TTS clips (116, same names), a native-speaker check of sl, pt and de, and the choice of repo remote.

**Time plan:**

| When | What |
|---|---|
| Tue 25 – Thu 27 Nov | Chat 1; LEAF green on criteria 1–5 with placeholders |
| Fri 28 – Sun 30 Nov | Chat 2, the look |
| Mon 1 – Tue 2 Dec | Chat 3, polish; TTS clips in; Daniel's judge-it walkthrough |
| Wed 3 Dec, 12:00 ET (18:00 CET) | Live review |
| Thu 4 – Sat 6 Dec | Fixes from the review; record and edit the video; repo public; Devpost text. Aim to submit Sat 6 Dec evening. |
| Sun 7 Dec, 23:00 CET | Hard deadline |
