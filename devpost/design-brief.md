---
status: approved
---

# Design brief: Naredim

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
"Act it out" (Total Physical Response, after Asher): five minutes at breakfast, at your own kitchen table. A small tutor dot at the table edge speaks an order ("Put the apple on the plate"), and you do it with your hands: you grab the apple and drop it on the plate. You hear the order and act on it; you don't read it.

## Why it belongs on glasses
- Uses: draws in the world, leaves your body free.
- Why it's better than the phone or laptop version: the objects sit at real size on the table in front of you and you act with your hands, so the words get tied to doing, not to tapping a screen. You stay in your own kitchen (unlike VR).

## Product or overlay
- Type: product. The virtual objects and the table are the experience.
- What the real version would sense: nothing in this version (a later version might use your real table and real objects).
- Stand-in for the preview: a virtual kitchen table at real size stands in for your table. None needed for objects; they are virtual on purpose.

## Where things live
- Where the user is looking during the main task: down at the near half of the table, at the objects and their hands.
- User: sitting or standing at the near long edge of the table (default).
- Table: a normal kitchen table, 120 × 80 cm, top at 75 cm high (default), near edge about 40 cm in front of the user at start (default), long side facing the user.
- Objects (5, common breakfast things, at real size), grouped in the near half of the table, about 15–35 cm from the near edge, spread across about 70 cm so they fit in view (default):
  - apple — ~8 cm across
  - cup — ~9 cm tall
  - spoon — ~18 cm long
  - plate — ~26 cm across
  - bowl — ~15 cm across
  The plate, bowl and cup are the containers ("on the plate", "in the bowl", "in the cup").
- Tutor dot: a small glowing dot, ~4 cm (default), sitting on the table at the near edge, left side (default). The order's voice comes from it (spatial sound).
- Controls: one row on the table, at the near edge, right side (default):
  - Repeat — big button (~8 cm, default)
  - Slower — big button (~8 cm, default)
  - Settings (gear) — smaller than the other two (~5 cm, default), at the end of the row
- Language panel: opens just above the gear when pinched; four big buttons: English, Slovenščina, Português, Deutsch. Closes when you pick one.

## Hands and input
- Grab an object: it stays in your hand while you hold it.
- Drop it: it lands on the table where you let go (if dropped off the table, it goes back to its start spot (default)).
- Repeat: pinch to replay the current order.
- Slower: pinch to replay the current order slowly.
- Gear: pinch to open the language panel; pinch a language to choose it.
- Targets are big and highlight when aimed at.
- Voice: none. No voice input.

## When things show
- Orders: audio only. No text unless a hint step shows it.
- Tutor dot: always on the table; pulses while it speaks.
- Right action: a "reward": a chime and a short spoken praise in the chosen language ("Well done!") (default), plus a brief sparkle on the object (default). Then all objects glide back to their start spots (default) and the next order plays.
- Wrong action: nothing happens. The object stays where you dropped it, like in real life. No buzz, no penalty, no score.
- Hint steps (count wrong drops on the current order):
  1. After 2 wrong drops: the order replays slower.
  2. After 1 more: the word appears as text on the object(s) the order is about.
  3. After 1 more: the object(s) glow.
  Hints clear when the order is done.
- Language panel: shows only when the gear is pinched; hides when a language is picked.
- Score: none.
- If something needs attention out of view: none expected; everything sits in the near half of the table.

## Session
- Default language: English, so it's understandable to anyone. The other languages are one choice away through the gear. The choice is saved (but see Risks: the preview starts fresh each run). Switching language replays the current order in the new language (default).
- About 12 orders (~5 minutes), in three steps, then a recap:
  1. Take (5): "Take the apple." / "Take the cup." / "Take the spoon." / "Take the plate." / "Take the bowl." (done when the right object is grabbed)
  2. Put + place (5): "Put the apple on the plate." / "Put the spoon in the cup." / "Put the apple in the bowl." / "Put the cup on the plate." / "Put the spoon in the bowl." (done when the object rests on/in the target) (default order list)
  3. Two-step (2): "Take the apple and put it in the bowl, then put the spoon in the cup." / "First put the cup on the plate, then put the apple in the bowl." (default)
  4. Recap: the orders you needed a hint on play once more; then a closing line ("Great, we're done.").
- Audio: every order, its slow version, praise and closing line are pre-generated with TTS by Daniel for all four languages and bundled into the Lens as audio files. No live TTS. Until the real clips exist, use placeholder clips with the same names (default).

## Done criteria
Each one can be checked in Lens Studio's preview.
1. On start, the tutor dot pulses and I hear an English order. I grab the right object, drop it in the right place, and hear the chime and praise. The next order follows.
2. If I drop the wrong object or drop it in the wrong place, nothing happens: the object stays where I dropped it and the order stays active.
3. After 2 wrong drops the order replays slower; after 1 more the word shows on the object; after 1 more the object glows.
4. Pinching Repeat replays the order, and pinching Slower plays it slowly.
5. Through the gear I switch to Slovene, and the order plays in Slovene. After 12 orders, a recap replays the ones I needed hints on, then the closing line.

## Out of scope
- Recognizing your real table or real objects.
- Voice input.
- Score, streaks, or any penalty for wrong moves.
- Live TTS or AI-generated orders.
- Spaced repetition or progress across sessions.
- More than 5 objects; more than 4 languages.

## Risks and open questions
- Wrong moves give no signal (Daniel's choice: "like in real life: if you succeed you get a reward, and otherwise nothing happens"). A learner may not tell "wrong" from "still waiting"; the hint steps are the only nudge.
- Remembering the language between sessions can't be shown in the preview: each preview run starts in English.
- Four languages: every order exists four times. Translations, especially Slovene, need a native-speaker check before the video.
- The whole 120 × 80 cm table doesn't fit in the glasses' narrow view; the objects are grouped near the user to compensate.
- Hint text on small objects (apple, spoon) must stay readable from where the user stands.
- Feel unproven: comfort over five minutes, real hand tracking on grabs of small objects like the spoon.
- Evidence framing for the pitch: TPR is a classic beginner method, not "proven"; don't claim fluency.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
