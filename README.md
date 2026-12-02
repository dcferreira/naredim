# Naredim

*Naredim* is Slovene for "I will do it". It is a five-minute spoken-order game for Snap Spectacles, built in Lens Studio 5.25 for the Learn AR with SPECS hackathon. A small orange bean at the edge of your breakfast table speaks an order ("Put the apple on the plate"). You hear it and do it with your hands: grab the apple, drop it on the plate. You never read the order; you act on it.

This is **Total Physical Response** (TPR, after James Asher): learning words by hearing a command and acting it out. It is a classic beginner method. This project makes no claim that it teaches fluency, and nobody has measured it here.

The orders are in English, Slovene, Portuguese and German. English is the default, and the gear on the table switches language.

The closest earlier Specs lens we know of is WordRoom (a Round 1 entry), which, as its project page describes it, quizzes you on the names of kitchen objects: a panel asks where something is, and you look at the object and pinch to pick it. Naredim differs in kind. There is no quiz panel and no picking one thing out of several: you hear a command (a verb, an object and often a place) and act it out, sometimes in two steps. Hear and act, not look and pick. Text appears only as a late hint.

Only the Lens Studio preview was used to build and test this. Nothing here has run on a Spectacles device.

In the preview the table stands in a kitchen: a walnut-stained table (still 120 × 80 cm, with a 7 cm visible edge, a darker recessed apron and four 6 cm legs), a floor, and a kitchen back wall 40 cm behind the table's far edge. The back wall is a photo of a whole kitchen shown at real size. At the start view you see white cabinet fronts above the far edge; the counter, shelves, pendant lamps and window show when you step the preview camera back or look up. This is scenery for the preview only: it is not meant for a device, where the table is your own, and it is deleted before publishing to Spectacles. The room images are derived from CC0 Poly Haven assets (`LICENSES/backdrop-CC0.md`); the tabletop wood is the CC0 Oak Veneer 01 photo, tinted walnut.

## Run it

1. Install Lens Studio 5.25 and open `naredim.esproj`. The project uses InteractionKit, UIKit, Motion, Icons and Leaf, which are in `Packages/`.
2. Open the Preview panel in Interactive Preview. The lens starts by itself: the table and objects pop in, and the first order plays about 1.6 s later. There is no start button.
3. The mouse is the hand. Click and drag to grab an object, release to drop it. A held object slides on the tabletop under the point you aim at, and its ground ring shows where it will land. Clicking a puck presses it.
4. **Start view.** The table is placed relative to the camera when the lens starts, follows it for the first half second, then stays fixed in the world (50 cm ahead along the camera's heading, 45 cm below it). The layout is fitted to this view: the preview camera at the origin, pitched 34.3° down so it looks at the table point 16 cm in from the near edge, centred. In Interactive Preview, look down with right-drag until the front half of the table fills the view; everything must be inside the frame for the first order. Each preview run starts in English. To see the room around the table, move the preview camera back after the lens has started: the table is placed once at start and stays where it is, and the floor and side walls continue behind the start camera.

The level 1 orders in English: take the apple, cup, spoon, plate and bowl; put the apple on the plate, the spoon in the cup, the apple in the bowl, the cup on the plate, the spoon in the bowl; then two two-step orders. They come in tiers (takes, then puts, then two-steps), and within a tier the order is shuffled at each start, so every order is played once but not in the same sequence twice.

## What's in it

This is the release note for the build on `main`.

- **20 spoken orders:** level 1 has 12 (5 take, 5 put on or in a container, 2 two-step) and level 2 has 8 (see Level 2 below). Take orders finish the moment the right object is grabbed; put orders finish when it is released on or in the right container. Two-step orders track each step on its own and give a small chime between them.
- **Reward:** a chime, then (once the chime has ended) one of three praise lines (rotated), a sparkle on the object and a hop of the bean. Then every object glides home and the next order plays. A wrong move changes nothing: the object stays where you dropped it, with no sound, no penalty and no score. While you hold an object it stays on the tabletop, so it cannot go through the table, and every spot on the table can be reached; there is no way to drop an object off the table.
- **Hints**, per order or step, counted by wrong drops: after 2 the order replays slowly; after 3 word tags appear above the objects the order is about, in the current language; after 4 the object itself shines (it brightens and breathes) and its container, or the target spot in level 2, gets a ring. Hints clear when the order is done. Pressing Repeat or Slower yourself never counts.
- **Repeat and Slower** pucks replay the current order, normally or slowly. If nothing is grabbed for 15 s, the order repeats once on its own.
- **4 languages**, through the gear. The language panel opens above the table and has no text: a flag for each language, a divider, and two level pills with a one-bar and a two-bar icon. The current order replays in the new language, and the word tags switch language. 180 spoken clips (45 per language) plus 3 sound effects.
- **Recap:** after the last order of the level, if any order needed a hint, a short intro line and then each hinted order once more with fresh hints, in the order they were played; then the closing line. If none needed a hint, the closing line follows at once.
- **Restart:** at the end Repeat and Slower step aside and a gold Restart puck (a play triangle) takes their place. Press it to play the level again from the first order, freshly shuffled, in the same language. Picking a language after the end also starts again, in the new language; picking a level does too.
- **Look:** chunky toon props built from code in the "Bean Buddies" style (`design/naredim-ds/`): three-band cel shading, no outlines on the props, dark details as holes, the bean with a face that opens its mouth when it speaks. The Naredim wordmark floats over the plate for the first 2.5 s and returns at the end. Word tags are set in Fredoka (OFL, `LICENSES/Fredoka-OFL.txt`). At the fourth wrong drop the object itself shines: it brightens and breathes, with a lit outline. The language panel is text-free and uses the design-system styling: flags on cream plates (the US flag for English, as the voice is American), cream-ringed buttons, a bean-orange ring and a slight grow for the current language and level, and a 220 ms grow out of the gear. The flags are public domain (`LICENSES/flags-public-domain.md`).
- **LEAF tests** for all five done criteria of the brief, plus level 2 and the table drag (see below).

## Level 2

Level 1 is the default. The gear panel has a level row of two pills: pick the two-bar level pill (Level 2) and the session restarts with eight new orders on the same five objects. They teach relations, with minimal pairs such as in front of and behind the bowl:

- put the apple next to the cup; put the cup in front of the bowl; put the cup behind the bowl; put the spoon behind the bowl; put the apple in front of the bowl;
- **Give me the apple**: the bean is the target, so you hand the object to it by releasing it close to the bean;
- two two-step orders that end with "give me" (put the apple behind the bowl, then give me the cup; put the apple next to the plate, then give me the spoon).

The six one-step orders come first, shuffled, then the two two-step orders. The objects have their own home layout in level 2, because level 1 already fills the preview camera's view edge to edge and relations need free lanes. At the fourth wrong drop a ring marks the target spot, drawn through the props so a spot behind the bowl stays visible; for a give the ring is on the bean. Picking the level that is already lit closes the panel and replays the current order; after the end of a session it starts that level again.

Two things in level 2 are unproven on a device, since none was available: reach (the plate sits 46 cm in from the near edge, and the target of "put the spoon behind the bowl" is 55 cm in, the farthest spot in the lens), and the narrow clearances between some rings.

The level 2 texts are all in the single block marked `LEVEL 2 — NEEDS NATIVE-SPEAKER CHECK` in `Assets/Scripts/core/orders.ts`, with the grammar choices noted there. Regeneration is described under Audio.

Not in this build: voice input, scores, saved progress, real table or object recognition, more than five objects or four languages (all out of scope in `devpost/design-brief.md`).

The voices were chosen by ear (30 Nov 2026). The Slovene voice is described as Slovenian by its owner but is not verified for Slovene by ElevenLabs (see Audio).

## License

The MIT licence (`LICENSE`) covers the project's own code and art only. It does not cover:
- `Packages/`: Snap's Lens Studio packages (InteractionKit, UIKit, Leaf, Motion, Icons), which stay under Snap's terms.
- The third-party files listed in `LICENSES/`, which keep their own notices: the kitchen backdrop and walnut wood are CC0 (`backdrop-CC0.md`), the language flags are public domain (`flags-public-domain.md`) and the Fredoka font is SIL OFL (`Fredoka-OFL.txt`).

The voice clips were generated by Daniel Ferreira with ElevenLabs under his paid Starter plan (commercial licence); see Audio and `tools/audio/README.md`.

## How it works

- `Assets/Scripts/core/` is plain TypeScript with no Lens Studio globals. It holds all the rules: the order sequence, take/put/two-step logic, the hint ladder, the recap, the 15 s repeat, language switching, drop resolution and the table frame. It is driven by `tick(dt)` and explicit inputs and answers with a list of plain commands ("play this clip", "glide this object home", "show tags"). Because it is engine-free, whole sessions are tested in node.
- `Assets/Scripts/lens/` is a thin adapter layer: it turns Interaction Kit events into core inputs and runs core commands as scene effects (audio, tweens, tags, glow, panel). It holds no rules. `NaredimDirector.ts` is the entry point.
- `Assets/Scripts/art/` and `lens/art/` build the props. The geometry and cel-band maths (`artMath.ts`) are engine-free and tested; `PropMeshes.ts` turns them into meshes at lens start. No 3D model files are used.
- `Assets/Scripts/core/orders.ts` is the single text source for every spoken line and word tag. `core/layout.ts` is the single source for positions, drop radii and timings.
- `Assets/Scripts/leaf/` holds the LEAF scenarios.
- `devpost/` holds the approved brief, the design (§8 lists the changes made while building) and the submission draft.

## Tests

**Logic (node 24):**

```sh
cd tools/logic
npm ci
npm test
```

On `main` this prints `Test Files  17 passed (17)` and `Tests  316 passed (316)`. `npm run typecheck` checks `core/` and `art/` with no Lens types, and the tests. The tests include a scripted check for each of the brief's five done criteria (`done-criteria.test.ts`; criterion 5 plays the whole session), and a static check of the LEAF scenarios (`leaf-names.test.ts`): the scene objects they name exist in `Scene.scene`, each scenario is registered once with a unique id, and each asserts scene effects.

**LEAF (Lens Studio):** eleven scenarios, registered in `Assets/Scripts/leaf/LeafIndex.ts` and run from the LEAF plugin panel in the preview:

| Scenario | Done criterion |
|---|---|
| `naredim-c1-first-order` | 1: the bean pulses, the first English order plays, the right grab and drop earns chime and praise, the next order follows |
| `naredim-c2-wrong-drop` | 2: a wrong drop changes nothing |
| `naredim-c2b-wrong-object-right-container` | 2: the right container with the wrong object changes nothing |
| `naredim-c3-hint-ladder` | 3: slow replay, then word tags, then glow |
| `naredim-c4-repeat-slower` | 4: Repeat and Slower replay the order |
| `naredim-c5-slovene-session` | 5: gear, then Slovene, then the full session with recap and closing |
| `naredim-c6-level2-relations` | Level 2: pick Level 2 in the gear panel, then an in front of and a behind order, with the target ring |
| `naredim-c7-level2-give` | Level 2: "give me" with the bean as target, then a two-step order ending in a give |
| `naredim-c8-level-switch` | Switching level in the middle of an order, with an object in the hand |
| `naredim-c9-table-drag` | A held object stays on the tabletop and reaches the spot behind the bowl |
| `naredim-c10-restart` | The Restart puck at the end, and a language pick after the end, both start the level again |

Run one scenario at a time, each from a fresh lens; c5 needs a 900 s timeout. After a TypeScript recompile, refresh the preview once before the first run, because the first run after a recompile can hang. A scenario's result is the `DefaultLeafScenarioManager` PASSED or FAILED line in the Lens Studio log.

All eleven pass in the preview. The scenarios find their orders among those the lens presents, so they pass whatever order the shuffle gives.

**Falsified, so a pass means something.** The scenarios assert what the learner sees and hears (object positions in the table frame, tags and glow enabled, the bean's pulse, the speech audio playing, the panel shown and hidden), not only the core's own log. To check that, four breaking changes were applied to the lens code in turn, uncommitted, and each was reverted afterwards:

| Breaking change | Scenarios that failed |
|---|---|
| `place` commands ignored | c2b, c3 |
| a wrong drop glides the object home | c2 |
| the hint tags and glow never enabled | c3, c5 |
| the order's speech never plays | c1, c3, c4, c5 |

After each revert the six scenarios passed again. A first version of the tests asserted only the core's log; one of these changes passed it unnoticed, and that is why the assertions were moved into the scene. The level 2 and table-drag scenarios (c6 to c9) were falsified the same way, each with deliberate breaks that made them fail; those breaks are not tabulated here.

## Audio

The 180 clips (45 per language) are generated ahead of time and committed as mp3s; nothing is generated at run time, and nothing needs a TTS service to run or to submit. Each language has one voice, set in `tools/audio/voices.json`:

| Language | Voice | Engine | Licence |
|---|---|---|---|
| English (US) | "Hope - Professional, Clear and Natural" | ElevenLabs Eleven v4 | ElevenLabs Starter plan, commercial licence |
| Slovene | "Blax - Social media" | ElevenLabs Eleven v4 | ElevenLabs Starter plan, commercial licence |
| Portuguese (Portugal) | "Joana - Natural and gentle" | ElevenLabs Eleven v4 | ElevenLabs Starter plan, commercial licence |
| German | "Lea - Clear and Feminine" | ElevenLabs Eleven v4 | ElevenLabs Starter plan, commercial licence |

**Credit:** all four voices are ElevenLabs Voice Library voices, rendered with ElevenLabs: "Hope - Professional, Clear and Natural", "Blax - Social media", "Joana - Natural and gentle" and "Lea - Clear and Feminine". Hope, Joana and Lea are verified by ElevenLabs for their language. Blax is described as Slovenian by its owner and is not verified for Slovene. Details and terms are in `tools/audio/README.md`.

The Piper tooling (local neural text to speech) stays in `tools/audio` as the fallback engine if a voice ever has to be re-rendered without ElevenLabs.

The three sound effects (`chime`, `step_chime`, `pop`) are synthesised by script with fixed seeds. Slow takes are the normal take stretched to 0.75 speed, since Eleven v4 ignores its speed setting.

To change a line, edit it in `Assets/Scripts/core/orders.ts` and regenerate; only the clips whose text changed are rendered again:

```sh
# an ElevenLabs key in ~/.config/naredim/tts.env (ELEVENLABS_API_KEY=..., chmod 600), never in the repo
python3 tools/audio/gen_tts.py --list          # what would be rendered, with the characters it would send
python3 tools/audio/gen_tts.py
python3 tools/audio/gen_table.py && python3 tools/audio/check_clips.py
```

The order is `gen_tts.py`, then `gen_table.py`, then `check_clips.py`. The level 2 lines live in the block marked `LEVEL 2 — NEEDS NATIVE-SPEAKER CHECK` in `core/orders.ts`; fix a line there and the same three commands re-render only that clip.

`check_clips.py` is the gate (`PASS: 183/183 clips checked, 0 problems` on `main`). The rest is in `tools/audio/README.md`.

## Logic proven, feel unproven

**Logic proven** (node tests, the preview and the LEAF scenarios):

- every order sequence (including the shuffle within tiers, and that a shuffled session solves every order), take/put/two-step completion, the drop radii, the relation zones and give, the hint ladder, the recap, the level and language switches;
- grab and drop with the mouse in the preview, with the held object kept on the tabletop;
- the layout fits the preview camera's view (36.6° vertical), with every object inside the frame at the start view;
- all five done criteria of the brief have a passing LEAF scenario, and so do level 2 and the table drag.

**Feel unproven**, because only glasses can tell:

- comfort over five minutes of reaching down at a table;
- real hand tracking on small objects such as the spoon, and pinching a puck instead of clicking it;
- **reach to the plate:** it sits about 104 cm ahead of the eye at its far edge, beyond seated reach on a device; level 2 has two farther spots: the plate sits 46 cm in from the near edge, and the target of "put the spoon behind the bowl" is at 55 cm, the farthest in the lens;
- **a direct grab on a device:** the table drag follows the eye ray to the tabletop, as the mouse does in the preview. On a device the held object is pinned to the table along that ray, and how that feels with a real hand is untried;
- how the table frames in the real device view.
