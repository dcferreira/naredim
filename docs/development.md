# Development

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
