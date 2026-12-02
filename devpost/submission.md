# Naredim: Devpost submission draft

A draft, not yet submitted. Everything below describes the build on `main` and what was checked in the Lens Studio 5.25 preview; no Spectacles device was used. The voices were chosen by ear (30 Nov 2026). Edit freely before pasting into Devpost.

## Tagline
Learn a language by acting it out: a spoken order, your hands, your kitchen table.

## Inspiration
Most vocabulary apps ask you to read a word and tap a picture. A classic beginner method works the other way round: **Total Physical Response**, in which you hear a command and do it ("Put the apple on the plate"), and meaning comes from the doing. It needs real objects and free hands, which a phone does not give you and glasses do. A breakfast table has everything it needs: an apple, a cup, a spoon, a plate, a bowl.

The name is Slovene: *naredim*, "I will do it". The lens teaches in English, Slovene, Portuguese and German.

[Add your own reason for choosing these languages here, if you want one.]

## What it does
Naredim is a five-minute session at a virtual kitchen table at real size. A small orange bean at the table's edge speaks an order and you act on it:

- **Level 1, 12 orders:** five "take" orders (*Take the cup*), five "put" orders (*Put the spoon in the cup*, *Put the apple on the plate*) and two two-step orders (*First put the cup on the plate, then put the apple in the bowl*). They come as a climb, takes then puts then two-steps, shuffled within each tier, so sessions do not play in the same sequence.
- **A right move is rewarded:** a chime, a spoken "Well done!", a sparkle on the object and a hop of the bean, and then everything glides home and the next order plays.
- **A held object rides the tabletop.** It slides under the point you aim at, never through the table, and its ground ring shows where it will land.
- **A wrong move changes nothing.** No buzz, no score, no penalty: the object stays where you dropped it, like in real life. If you are stuck, a hint ladder helps: after two wrong drops the order replays slowly; after three, word tags appear on the objects in the current language; after four, the object itself shines and its container gets a ring.
- **Repeat and Slower** buttons on the table replay the order; a gear opens a four-language panel (flags, no text), and the order you were on replays in the new language.
- **A recap** replays the orders that needed a hint, then the closing line.

**Level 2: the next step.** Pick Level 2 in the gear panel and the same objects get new relations: *Put the cup in front of the bowl* and *Put the cup behind the bowl* are a minimal pair, so only the preposition tells you what to do, and *next to* and *Give me the apple* (hand it to the bean) join them. Eight orders, with two two-step orders at the end; a ring shows the target spot when you are stuck, drawn through the bowl so a spot behind it stays visible. Level 1 is where you start.

**How it differs from WordRoom.** The closest earlier Specs lens we found is WordRoom, a Round 1 entry that, as its project page describes it, quizzes kitchen-object names: a panel asks where something is, and you look at the object and pinch to pick it. Naredim is the other half of language learning: **hear and act, not look and pick**. There is no quiz panel and no choice among several things; the order is audio only, it names a verb and a place ("in the bowl", "on the plate"), and it sometimes takes two steps. Text shows up only as a late hint.

**Why glasses.** The objects are at real size on the table in front of you, and you move them with your hands. That ties the word to the doing, which tapping a screen cannot, and unlike VR you stay in your own kitchen.

## How we built it
- **Lens Studio 5.25** for Spectacles, TypeScript, **Spectacles Interaction Kit** (grab and drop, hover highlight, the mouse as a hand in the preview) and **UI Kit** (the language panel), with the **CLAD** agent skills for Lens Studio.
- **Design.** The lens was planned with the Learn AR with SPECS `plan-lens` skill, which interviewed Daniel and wrote `devpost/design-brief.md`, which he approved. `devpost/design.md` builds on that brief.
- **How the build was run.** A pair of Claude Code sessions, a project manager and a tech lead, ran the build from the brief and dispatched workers for the scene, the audio and the docs. Daniel set the direction and made the design and voice calls; every change landed under his rules. He describes this way of working in [My modes of working with agents](https://dcferreira.com/post/2026-11-my-modes-of-working-with-agents/).
- **Lens Studio MCP.** Through CLAD and the Lens Studio MCP the agents built the scene, ran the preview, took preview screenshots to check placement, and ran the LEAF scenarios.
- **An engine-free core.** All rules (order sequence, take/put/two-step logic, the hint ladder, the recap, the 15 s repeat, drop resolution, language switching) are plain TypeScript in `Assets/Scripts/core/`, driven by `tick(dt)` and answering with plain commands. Thin adapters in `Assets/Scripts/lens/` run those commands in the scene. Because the core has no Lens Studio dependency, 316 node tests (`tools/logic`, `npm test`) run whole sessions in a second.
- **Art from code.** The plate, bowl, cup, apple, spoon, bean and buttons are generated at lens start with MeshBuilder in a chunky "Bean Buddies" toon style: three-band cel shading baked into vertex colours, no outlines, dark details as holes (black renders transparent on the additive display, so a hole is the honest way to draw a dark detail).
- **Voices from code.** All 180 spoken clips (45 lines in 4 languages) are generated ahead of time with **ElevenLabs** (Eleven v4) from one text file, `core/orders.ts`, and committed as mp3s; nothing is generated at run time. Fixing a translation is one edit and one command that re-renders only the changed line. Voices: English Hope, Slovene Blax, Portuguese Joana and German Lea, chosen by ear from the ElevenLabs Voice Library (Starter plan, commercial licence).
- **LEAF tests, falsified.** Eleven LEAF scenarios cover the brief's five done criteria, level 2, the table drag and the Restart puck, and all pass in the preview whatever order the shuffle gives. We broke the lens on purpose (an object not placed, a wrong drop gliding home, hints never shown, speech never played, and more for the later scenarios) and checked that the right scenarios fail each time.

## Challenges we ran into
- **The preview view is narrow.** We designed for a 63.5° view; the Specs preview camera is 36.6° vertical. The first layout clipped the bean, the gear and the bowl, so we re-fitted the objects into two rows, moved the near edge out to 50 cm, tilted the start view 34° down and moved the language panel closer to the middle. Every object now sits at least 2 cm inside the frame.
- **Tests that pass while the feature is broken.** Our first LEAF scenarios checked only the core's own log, and one breaking change went unnoticed. We moved the assertions into the scene: object positions, tags and glow actually enabled, the bean's pulse, the audio playing, the panel shown and hidden.
- **Slow speech.** Eleven v4 ignores a speed setting, so the slow takes are the normal take stretched to 0.75 speed (about 1.3 times longer). Our first engine, Piper, stretched sounds but not pauses, which is why its slow takes needed a different setting; we kept the 1.2× check that any slow take must be longer.
- **No table snap, no physics.** Interaction Kit moves objects but does not know about a table, so drop resolution (on the plate, in the bowl, next to, in front of, behind, to the bean) is our own code, tested in node.
- **Objects went through the table.** Free 3D manipulation let a held object sink under the tabletop and made the far spots, such as behind the bowl, unreachable. A held object now rides the tabletop under the eye ray, with a ring where it will land. How a real hand feels on this is untried on a device.
- **A release the player did not choose.** Opening the panel while holding an object ends the grab; that release must not count as a wrong drop or push the hints along.
- **Four languages, one author.** The Slovene voice is described as Slovenian by its owner but is not verified for Slovene by ElevenLabs; we say so rather than guess.

## What's next
- Try it on Spectacles: reach to the far plate (and the farthest level 2 spot), the table drag with a real hand, comfort over five minutes, hand tracking on small objects like the spoon, how the table frames in the real device view.
- Your real table and your real objects instead of a virtual stand-in.
- Remember the chosen language between sessions (the preview starts fresh each run).

TPR is a classic beginner method, not a proven route to fluency, and we claim no learning results.

## Built with
Lens Studio 5.25, TypeScript, Spectacles Interaction Kit, UI Kit, LEAF, ElevenLabs (Eleven v4), Fredoka (SIL OFL), vitest, Poly Haven CC0 textures for the preview's kitchen, the CLAD agent skills, the Lens Studio MCP, Claude Code.

## Credits
Kitchen backdrop and table wood (preview only): derived from CC0 Poly Haven assets, listed in `LICENSES/backdrop-CC0.md` (CC0 needs no credit; we give it). Language flags (US, Slovenia, Portugal, Germany): public domain, from Wikimedia Commons, listed in `LICENSES/flags-public-domain.md`.

Voices: ElevenLabs Voice Library voices, rendered with Eleven v4 on the ElevenLabs Starter plan (commercial licence): "Hope - Professional, Clear and Natural" (English), "Blax - Social media" (Slovene), "Joana - Natural and gentle" (Portuguese) and "Lea - Clear and Feminine" (German). Blax is described as Slovenian by its owner and is not verified for Slovene. Details: `tools/audio/README.md`.

## Demo video shot list (under 3 min)
Recorded in the Lens Studio Interactive Preview, screen capture at 1080p, the mouse as the hand. Start from the **start view**: the preview camera at the origin, pitched 34.3° down so it looks at the table point 16 cm in from the near edge, centred. Every object and the bean are inside the frame there. Play from a fresh lens, in English.

Timings are targets. After the table pops in (0.6 s), the first order plays about 1.6 s into the lens; a take or a put takes a few seconds with the mouse; after a put order the objects glide home 0.5 s after the reward starts and the next order follows 2.6 s in (0.5 s, a 0.8 s glide, 0.8 s of quiet, and 0.5 s for the praise that follows the chime); after a take order, the object glides home when you let go and the next order follows 1 s after the release, never less than 2.3 s after the grab. A full 12-order session is longer than the video, so record it in pieces (or once, with one order missed on purpose so a recap happens) and cut.

| Time | Shot | Notes |
|---|---|---|
| 0:00–0:10 | Two takes cut together. (a) A separate 2–3 s clip in Interactive Preview: step the camera back from the start view and look up and around at the kitchen room around the table (counter, shelves, pendant lamps, the window); stepping back is what shows the room as a room, since the table stays where it was placed. At the start view itself only white cabinet fronts show above the far edge. (b) A fresh lens, reset to the start view, for the table popping in with the real Naredim wordmark floating over the plate, then the bean speaking order 1 (*Take the apple*). Add the line "Naredim: learn a language by acting it out" as a caption or a short title card. | Record (a) and (b) separately: the pop-in and order 1 begin when the lens starts, so they would be over before a look-up ended. The room is preview scenery, so say it is a stand-in for your own kitchen. Take (b) is the start view; its pop-in is 0.6 s; the wordmark is on screen for 2.5 s (it fades out over 0.5 s); the order starts at 1.6 s, under the wordmark. |
| 0:10–0:25 | Why glasses: real-size objects, your hands, your kitchen. **Name the difference from WordRoom: hear and act, not look and pick.** | Voice-over over the table. Say it: no quiz panel, no text, an audio command you act out. |
| 0:25–1:05 | English, two take orders and two put orders: for example *Take the apple* (chime, "Well done!", sparkle and bean hop the moment you grab it; let go and it glides home), *Take the cup*, cut to *Put the apple on the plate* and *Put the spoon in the cup* (the spoon snaps in, tilted). Drag slowly across the table so the ring under the held object shows. | The takes come first, then the puts, each shuffled, so which ones you get changes each run: start a fresh lens (or play to the end and press the gold Restart puck, which reshuffles) until the orders you want turn up, or use whichever come. Let one reward play out in full. Show the bean's mouth moving while it speaks. |
| 1:05–1:30 | Wrong drops on a put order (for example *Put the apple in the bowl*): drop the object on the table: nothing happens. Drop it on a wrong container: that is the second wrong drop, and the order replays slowly; the third shows word tags; the fourth makes the object shine and breathe and rings the container. Then drop it right: success. | A fresh order, so the ladder starts at zero. Tags and the shine clear on success. This order needs a hint, so it comes back in the recap. |
| 1:30–1:50 | Press the gear: the panel opens above the table. Pick the Slovenian flag; the order replays in Slovene (the tags would switch language too). Do one Slovene order to success. | Switch language before an order starts, or let the current order replay. |
| 1:50–2:10 | **Level 2.** Press the gear and pick the two-bar level pill (Level 2): the order list restarts on the new relations. Do *Put the cup in front of the bowl* (the Slovene is *Daj skodelico pred skledo*) and, in the same minimal pair, *Put the cup behind the bowl*: nothing but the preposition changes. If one of them is hinted, the fourth hint draws a ring behind the bowl, through the bowl. | The six one-step orders come first, shuffled: *in front of* and *behind* may take several orders to appear, so start over (a fresh lens, or the Restart puck at the end of a level) or cut. The language stays as chosen, so say so in the voice-over, or switch back to English first. |
| 2:10–2:35 | A two-step order, then the recap. Level 1 ends with its two two-step orders (*First put the cup on the plate, then put the apple in the bowl*): the small step chime after step 1, the full reward after step 2. Then the recap: the intro line, then the hinted order again with fresh hints, then the closing line and every object hops. | Cut. The two-steps always come last, so this means playing a level 1 session to the end (record it in pieces and cut). The recap exists only because an order needed a hint, and it replays the hinted orders in the order they were played. |
| 2:35–2:55 | How it was built (core tested in node, art and voices from code, LEAF scenarios that fail when the lens is broken) and what's next (your real table and objects, a device test). Say that TPR is a classic beginner method and that no fluency is claimed. | Voice-over over a clean frame of the table. |

## Before submitting
- Make the repository public at https://github.com/dcferreira/naredim (MIT, `LICENSE`), with the Lens Studio project and this `devpost/` folder.
- The preview's kitchen backdrop and walnut table stay in the project and the repository, but they are for the preview only: delete `Assets/Backdrop` (and the `PreviewBackdrop` object) before publishing to Spectacles.
- Publish only the `main` branch (e.g. `jj git push --bookmark main`), never a mirror or all refs. First check that `git log main -- spk_debug_key.pem .gitattributes` prints nothing (Lens Studio writes a private debug key into the project folder).
- Record the video (under 3 minutes) and publish it on YouTube.
- The level 2 lines are all in the one block marked `LEVEL 2 — NEEDS NATIVE-SPEAKER CHECK` in `Assets/Scripts/core/orders.ts`. After any text change run `python3 tools/audio/gen_tts.py`, then `gen_table.py`, then `check_clips.py` (all in `tools/audio/`).
- Paste the sections above into Devpost, and keep the credit.
