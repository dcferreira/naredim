# Naredim

*Naredim* is Slovene for "I will do it". It is a five-minute spoken-order game for Snap Spectacles, built in Lens Studio 5.25 for the Learn AR with SPECS hackathon. A small orange bean at the edge of your breakfast table speaks an order ("Put the apple on the plate"). You hear it and do it with your hands: grab the apple, drop it on the plate. You never read the order; you act on it.

This is **Total Physical Response** (TPR, after James Asher): learning words by hearing a command and acting it out. It is a classic beginner method. This project makes no claim that it teaches fluency, and nobody has measured it here.

The orders are in English, Slovene, Portuguese and German. English is the default, and the gear on the table switches language.

The closest earlier Specs lens we know of is WordRoom (a Round 1 entry), which, as its project page describes it, quizzes you on the names of kitchen objects: a panel asks where something is, and you look at the object and pinch to pick it. Naredim differs in kind. There is no quiz panel and no picking one thing out of several: you hear a command (a verb, an object and often a place) and act it out, sometimes in two steps. Hear and act, not look and pick. Text appears only as a late hint.

Only the Lens Studio preview was used to build and test this. Nothing here has run on a Spectacles device.

## Run it

1. Install Lens Studio 5.25 and open `naredim.esproj`. The project uses InteractionKit, UIKit, Motion, Icons and Leaf, which are in `Packages/`.
2. Open the Preview panel in Interactive Preview. The lens starts by itself: the table and objects pop in, and the first order plays about 1.6 s later. There is no start button.
3. The mouse is the hand. Click and drag to grab an object, release to drop it. Clicking a puck presses it.
4. **Start view.** The table is placed relative to the camera when the lens starts, follows it for the first half second, then stays fixed in the world (50 cm ahead along the camera's heading, 45 cm below it). The layout is fitted to this view: the preview camera at the origin, pitched 34.3° down so it looks at the table point 16 cm in from the near edge, centred. In Interactive Preview, look down with right-drag until the front half of the table fills the view; everything must be inside the frame for the first order. Each preview run starts in English.

The English orders, in order: take the apple, cup, spoon, plate and bowl; put the apple on the plate, the spoon in the cup, the apple in the bowl, the cup on the plate, the spoon in the bowl; then two two-step orders.

## What's in it

This is the release note for the build on `main`.

- **12 spoken orders:** 5 take, 5 put (on or in a container), 2 two-step. Take orders finish the moment the right object is grabbed; put orders finish when it is released on or in the right container. Two-step orders track each step on its own and give a small chime between them.
- **Reward:** a chime, one of three praise lines (rotated), a sparkle on the object and a hop of the bean. Then every object glides home and the next order plays. A wrong move changes nothing: the object stays where you dropped it, with no sound, no penalty and no score. A drop off the table glides back home.
- **Hints**, per order or step, counted by wrong drops: after 2 the order replays slowly; after 3 word tags appear above the objects the order is about, in the current language; after 4 the object glows and its container gets a ring. Hints clear when the order is done. Pressing Repeat or Slower yourself never counts.
- **Repeat and Slower** pucks replay the current order, normally or slowly. If nothing is grabbed for 15 s, the order repeats once on its own.
- **4 languages**, through the gear. The language panel opens above the table, the current order replays in the new language, and the word tags switch language. 116 spoken clips (29 per language) plus 3 sound effects.
- **Recap:** after order 12, if any order needed a hint, a short intro line and then each hinted order once more with fresh hints; then the closing line. If none needed a hint, the closing line follows at once.
- **Look:** chunky toon props built from code in the "Bean Buddies" style (`design/naredim-ds/`): three-band cel shading, no outlines on the props, dark details as holes, the bean with a face that opens its mouth when it speaks. The Naredim wordmark floats over the plate for the first 2.5 s and returns at the end. Word tags are set in Fredoka (OFL, `LICENSES/Fredoka-OFL.txt`). At the fourth wrong drop the object itself shines: it brightens and breathes, with a lit outline. The language panel uses the design-system styling (cream-ringed buttons, bean-orange for the current language, a 220 ms grow out of the gear); its labels keep the UI Kit font because the project's Fredoka copy has no č.
- **LEAF tests** for all five done criteria of the brief (see below).

Not in this build: voice input, scores, saved progress, real table or object recognition, more than five objects or four languages (all out of scope in `devpost/design-brief.md`), and a restart button (restart the lens).

**Texts pending native-speaker check:** the Slovene, Portuguese (European) and German order texts, and a listening check of the voices, are not signed off yet.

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

On `main` this prints `Test Files  9 passed (9)` and `Tests  116 passed (116)`. `npm run typecheck` checks `core/` and `art/` with no Lens types, and the tests. The tests include a scripted check for each of the brief's five done criteria (`done-criteria.test.ts`; criterion 5 plays the whole session), and a static check of the LEAF scenarios (`leaf-names.test.ts`): the scene objects they name exist in `Scene.scene`, each scenario is registered once with a unique id, and each asserts scene effects.

**LEAF (Lens Studio):** six scenarios, registered in `Assets/Scripts/leaf/LeafIndex.ts` and run from the LEAF plugin panel in the preview:

| Scenario | Done criterion |
|---|---|
| `naredim-c1-first-order` | 1: the bean pulses, the first English order plays, the right grab and drop earns chime and praise, the next order follows |
| `naredim-c2-wrong-drop` | 2: a wrong drop changes nothing |
| `naredim-c2b-wrong-object-right-container` | 2: the right container with the wrong object changes nothing |
| `naredim-c3-hint-ladder` | 3: slow replay, then word tags, then glow |
| `naredim-c4-repeat-slower` | 4: Repeat and Slower replay the order |
| `naredim-c5-slovene-session` | 5: gear, then Slovene, then the full session with recap and closing |

Run one scenario at a time, each from a fresh lens; c5 needs a 900 s timeout. After a TypeScript recompile, refresh the preview once before the first run, because the first run after a recompile can hang. A scenario's result is the `DefaultLeafScenarioManager` PASSED or FAILED line in the Lens Studio log.

All six pass in the preview (c1 5.7 s, c2 25.9 s, c2b 23.9 s, c3 46.5 s, c4 11.4 s, c5 93.0 s on the run that followed the last falsification below).

**Falsified, so a pass means something.** The scenarios assert what the learner sees and hears (object positions in the table frame, tags and glow enabled, the bean's pulse, the speech audio playing, the panel shown and hidden), not only the core's own log. To check that, four breaking changes were applied to the lens code in turn, uncommitted, and each was reverted afterwards:

| Breaking change | Scenarios that failed |
|---|---|
| `place` commands ignored | c2b, c3 |
| a wrong drop glides the object home | c2 |
| the hint tags and glow never enabled | c3, c5 |
| the order's speech never plays | c1, c3, c4, c5 |

After each revert all six scenarios passed again. A first version of the tests asserted only the core's log; one of these changes passed it unnoticed, and that is why the assertions were moved into the scene.

## Audio

The 116 clips are rendered locally with Piper (`piper-tts` 1.8.0) (neural text to speech on the CPU); nothing is generated at run time. The engine is GPL-3.0-or-later; the project ships only the audio it produced, not the engine. Voices come from `rhasspy/piper-voices` at a pinned revision, checked by sha256 (`tools/audio/voices.json`):

| Language | Voice | Licence |
|---|---|---|
| English | `en_US-kathleen-medium` | CC0 |
| Slovene | `sl_SI-artur-medium` | CC-BY-4.0 |
| Portuguese (Portugal) | `pt_PT-tugão-medium` | CC0 |
| German | `de_DE-thorsten-medium` (Thorsten-Voice) | CC0 |

**Credit:** Slovene voice `sl_SI-artur-medium`: Artur Slovenian TTS studio dataset (ppisljar/artur_studio_tts), voice trained by @ppisljar, licensed CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/).

The three sound effects (`chime`, `step_chime`, `pop`) are synthesised by script with fixed seeds. Slow takes are separate syntheses at length scale 1.6, not time-stretched.

To change a line, edit it in `Assets/Scripts/core/orders.ts` and regenerate; only the clips whose text changed are rendered again:

```sh
uv tool install piper-tts==1.8.0
python3 tools/audio/gen_tts.py --list          # what would be rendered
python3 tools/audio/gen_tts.py
python3 tools/audio/gen_table.py && python3 tools/audio/check_clips.py
```

`check_clips.py` is the gate (`PASS: 119/119 clips checked, 0 problems` on `main`). The rest is in `tools/audio/README.md`. Known limit: loudness is levelled per clip in one pass and varies between about −22 and −17 LUFS across the clips.

## Logic proven, feel unproven

**Logic proven** (node tests, the preview and the LEAF scenarios):

- every order sequence, take/put/two-step completion, the drop radii, the hint ladder, the recap and the language switch;
- grab and drop with the mouse in the preview;
- the layout fits the preview camera's view (36.6° vertical), with every object inside the frame at the start view;
- all five done criteria of the brief have a passing LEAF scenario.

**Feel unproven**, because only glasses can tell:

- comfort over five minutes of reaching down at a table;
- real hand tracking on small objects such as the spoon, and pinching a puck instead of clicking it;
- **reach to the plate:** it sits about 104 cm ahead of the eye at its far edge, beyond seated reach on a device;
- how the table frames in the real device view;
- how the clips sound (they were measured for duration, format and silence, not listened to), and whether the Slovene, Portuguese and German texts read naturally.
