# How Naredim plays

This is the detailed description of the build on `main`, moved here from the README. For setup, see the [README](../README.md).

## How it differs from WordRoom

The closest earlier Specs lens we know of is WordRoom (a Round 1 entry), which, as its project page describes it, quizzes you on the names of kitchen objects: a panel asks where something is, and you look at the object and pinch to pick it. Naredim differs in kind. There is no quiz panel and no picking one thing out of several: you hear a command (a verb, an object and often a place) and act it out, sometimes in two steps. Hear and act, not look and pick. Text appears only as a late hint.

## Level 1

The level 1 orders in English: take the apple, cup, spoon, plate and bowl; put the apple on the plate, the spoon in the cup, the apple in the bowl, the cup on the plate, the spoon in the bowl; then two two-step orders. They come in tiers (takes, then puts, then two-steps), and within a tier the order is shuffled at each start, so every order is played once but not in the same sequence twice.

## What's in it

- **20 spoken orders:** level 1 has 12 (5 take, 5 put on or in a container, 2 two-step) and level 2 has 8 (see Level 2 below). Take orders finish the moment the right object is grabbed; put orders finish when it is released on or in the right container. Two-step orders track each step on its own and give a small chime between them.
- **Reward:** a chime, then (once the chime has ended) one of three praise lines (rotated), a sparkle on the object and a hop of the bean. Then every object glides home and the next order plays. A wrong move changes nothing: the object stays where you dropped it, with no sound, no penalty and no score. While you hold an object it stays on the tabletop, so it cannot go through the table, and every spot on the table can be reached; there is no way to drop an object off the table.
- **Hints**, per order or step, counted by wrong drops: after 2 the order replays slowly; after 3 word tags appear above the objects the order is about, in the current language; after 4 the object itself shines (it brightens and breathes) and its container, or the target spot in level 2, gets a ring. Hints clear when the order is done. Pressing Repeat or Slower yourself never counts.
- **Repeat and Slower** pucks replay the current order, normally or slowly. If nothing is grabbed for 15 s, the order repeats once on its own.
- **4 languages**, through the gear. The language panel opens above the table and has no text: a flag for each language, a divider, and two level pills with a one-bar and a two-bar icon. The current order replays in the new language, and the word tags switch language. 180 spoken clips (45 per language) plus 3 sound effects.
- **Recap:** after the last order of the level, if any order needed a hint, a short intro line and then each hinted order once more with fresh hints, in the order they were played; then the closing line. If none needed a hint, the closing line follows at once.
- **Restart:** at the end Repeat and Slower step aside and a gold Restart puck (a play triangle) takes their place. Press it to play the level again from the first order, freshly shuffled, in the same language. Picking a language after the end also starts again, in the new language; picking a level does too.
- **Look:** chunky toon props built from code in the "Bean Buddies" style ([`design/naredim-ds/`](../design/naredim-ds/)): three-band cel shading, no outlines on the props, dark details as holes, the bean with a face that opens its mouth when it speaks. The Naredim wordmark floats over the plate for the first 2.5 s and returns at the end. Word tags are set in Fredoka (OFL, [`LICENSES/Fredoka-OFL.txt`](../LICENSES/Fredoka-OFL.txt)). At the fourth wrong drop the object itself shines: it brightens and breathes, with a lit outline. The language panel is text-free and uses the design-system styling: flags on cream plates (the US flag for English, as the voice is American), cream-ringed buttons, a bean-orange ring and a slight grow for the current language and level, and a 220 ms grow out of the gear. The flags are public domain ([`LICENSES/flags-public-domain.md`](../LICENSES/flags-public-domain.md)).
- **LEAF tests** for all five done criteria of the brief, plus level 2 and the table drag (see [development.md](development.md#tests)).

## Level 2

Level 1 is the default. The gear panel has a level row of two pills: pick the two-bar level pill (Level 2) and the session restarts with eight new orders on the same five objects. They teach relations, with minimal pairs such as in front of and behind the bowl:

- put the apple next to the cup; put the cup in front of the bowl; put the cup behind the bowl; put the spoon behind the bowl; put the apple in front of the bowl;
- **Give me the apple**: the bean is the target, so you hand the object to it by releasing it close to the bean;
- two two-step orders that end with "give me" (put the apple behind the bowl, then give me the cup; put the apple next to the plate, then give me the spoon).

The six one-step orders come first, shuffled, then the two two-step orders. The objects have their own home layout in level 2, because level 1 already fills the preview camera's view edge to edge and relations need free lanes. At the fourth wrong drop a ring marks the target spot, drawn through the props so a spot behind the bowl stays visible; for a give the ring is on the bean. Picking the level that is already lit closes the panel and replays the current order; after the end of a session it starts that level again.

What level 2 leaves unproven on a device is in [known-limits.md](known-limits.md).

The level 2 texts are all in the single block marked `LEVEL 2 — NEEDS NATIVE-SPEAKER CHECK` in `Assets/Scripts/core/orders.ts`, with the grammar choices noted there. Regeneration is described in [audio.md](audio.md).

Not in this build: voice input, scores, saved progress, real table or object recognition, more than five objects or four languages (all out of scope in [`devpost/design-brief.md`](../devpost/design-brief.md)).
