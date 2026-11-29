Naredim (Slovene for "I'll do it") teaches a language by acting it out. At breakfast, on your own kitchen table, a little bean says an order ("Put the apple on the plate") and you do it with your hands. This system is the look of that lens on Snap Spectacles: **Bean Buddies**, chunky toon toys and one small talking bean, made only of light.

## Principles

1. **Chunky bean toon.** Every piece is a fat, rounded toy with soft facets, a size friendlier than life but at real scale. Shade in three flat bands (`*-light`, `*-mid`, `*-shadow`) and a `*-rim` edge. No outlines, no realism, one or two painted `mark` swipes.
2. **Holes instead of dark ink.** The glasses can only add light. Anything that would be dark (eyes, a mouth, icons, the inside of a cup) is a hole in `clear`, where the real table shows through. Never draw a dark line, a dark fill or a shadow.
3. **Light text on empty frames.** All text is `cream`, weight 600 or more, on an outline frame or a fill no stronger than `opacity-tag-fill`. Never dark text, never text on a solid bright fill.
4. **Calm and kind.** No score, no streak, no timer, no red. A wrong action gets nothing at all; a right one gets a chime, a sparkle and a happy bean.
5. **Heard, not read.** Orders are audio only. Text appears only as a hint (the word tag) and in the language panel.

## The additive display (rules with numbers)

The lens adds light to the room; it cannot darken anything. Design for that, and check every piece over `table-wood` with plus-lighter, as the previews do.

- **Black is transparent.** `clear` (#000000) adds 0 light. Use it for holes only.
- **Author colours at mid value.** Colour fills keep their largest channel between about #B0 and #FF and their smallest near 0 (`apple-mid` #B8180E, `cup-mid` #124ED0). On a wooden table around #9C7C58 they land 50% to 100% lighter and wash toward pastel (table below). Never author a pastel: it lands as white.
- **The shadow band is a hue, not a darkness.** `*-shadow` is more saturated and a bit deeper than `*-mid`, about 20% less bright at most. Anything darker than about #30 per channel simply disappears.
- **Text:** `cream`, at least 3 cm em in the lens (about 2.5° at 70 cm viewing distance; 24px in the old mockups), weight 600+. Cream lands as white; on #9C7C58 that is about 3.9:1, enough for this size, but on a pale or sunlit table it falls, so text always sits inside a frame.
- **Lines:** 0.5 cm (3 px) is the thinnest stroke that holds on a lit table. Dotted rings and ground rings (`opacity-ring`, 0.22) are the first things to vanish; never carry meaning with them alone.
- **Glow:** halos at 35% to 80% centre opacity, radial falloff to 0. Above 80% a halo flattens into a white disc.
- **Grounding:** no contact shadows (they would need darkening). Use a faint `cream` ring under each piece.

| Token | Authored | Lands as on wood |
|---|---|---|
| `cream` | #FFF4DC | #FFFFFF |
| `bean-mid` | #FF8418 | #FFFF70 |
| `bean-light` | #FFBE3A | #FFFF92 |
| `bean-shadow` | #EE4A2C | #FFC684 |
| `bean-rim` | #FFE6A0 | #FFFFF8 |
| `apple-mid` | #B8180E | #FF9466 |
| `leaf-mid` | #36B03A | #D2FF92 |
| `stem-mid` | #C66E24 | #FFEA7C |
| `cup-mid` | #124ED0 | #AECAFF |
| `spoon-mid` | #7026CE | #FFA2FF |
| `plate-mid` | #C87406 | #FFF05E |
| `bowl-mid` | #028E68 | #9EFFC0 |
| `repeat-mid` | #1662D8 | #B2DEFF |
| `slower-mid` | #18962E | #B4FF86 |
| `gear-mid` | #7A3CDC | #FFB8FF |
| `star` | #FFD23A | #FFFF92 |
| `pink` | #FF4E98 | #FFCAF0 |
| `plate-well` | #F6B820 | #FFFF78 |
| `plate-dot` | #FFF6D0 | #FFFFFF |
| `bowl-dot` | #C8FFE6 | #FFFFFF |
| `glow-bean` | #FFB040 | #FFFF98 |
| `glow-praise` | #FFC040 | #FFFF98 |
| `glow-hint` | #FFE27A | #FFFFD2 |
| `glow-sparkle` | #FFD060 | #FFFFB8 |
| `cocoa` (lens only, not in tokens.json) | #3B2414 | #D7A06C |

The `*-light`, `*-shadow` and `*-rim` steps of each object follow the same pattern; their token notes give each one's landed value.

## Real sizes

The lens uses a virtual stand-in for the kitchen table: 120 x 80 cm, long side facing you, near edge about 40 cm away. Everything sits in its near half.

| Piece | Size | Where |
|---|---|---|
| Apple | 8 cm across | left of centre |
| Cup | 9 cm tall | behind the apple |
| Spoon | 18 cm long | front centre, lying diagonally |
| Plate | 26 cm across | centre |
| Bowl | 15 cm across | right of the plate |
| Tutor bean | about 5 x 4 cm | near edge, left |
| Repeat, Slower | 8 cm discs | near edge, right |
| Gear | 5 cm | end of the control row |
| Word tag | 5 cm tall, text about 3 cm em | `space-s` above its object (8 cm covered the neighbours at real scale) |
| Language panel | 24 x 17 cm, four 11 x 7 cm buttons | 18 cm above the button row, centred x +18 cm, tilted 30° to face you |

Mockups are drawn at about 6 px per cm in the object band; the spacing and radius tokens are in those px with the centimetres in their notes.

## Type

One family: **Fredoka** (Google Fonts, OFL), 600 and 700. It is round, fat at the terminals and friendly, which suits the toys. Use `word-tag` for hint words and `lang-label` for language names; nothing in the lens is smaller than 24px. The wordmark (`assets/Logos/naredim-wordmark.svg`) is Fredoka Bold turned into outlines with a `logo-body` and `logo-extrude` chunky edge, a painted `star` underline and the praise bean at its end.

## The tutor bean and faces

- The bean has three states: **idle** (soft glow, small smile), **speaking** (mouth opens and closes with the voice, a 1 cm bounce per syllable, voice blips), **praise** (hops, happy eyes, a star pops). See the Tutor bean component.
- **Only the bean has a face.** The objects, buttons and panel never do.
- The face is always calm or happy. There is no sad, cross, puzzled or waiting face. The mouth is open only while audio plays. The praise face shows for 1.2 s after a right drop, then returns to idle.

## Voice and copy

- **Orders** are short spoken imperatives, one action each: "Put the apple on the plate." "Take the spoon." Spoken only, never shown.
- **Praise** is one short spoken line, rotated: "Well done!", "Nice!", "That's it!" (in the chosen language). No praise inflation, no names.
- **Silence on a wrong action.** No "Try again", no "Wrong", no buzz.
- **Hint ladder** on the current order: 2 wrong drops: the order is replayed slower. 1 more: the word tag. 1 more: the glow.
- **Word tags** carry the bare noun as the order said it, no article, no punctuation: `jabolko`, `maçã`, `Apfel`, `apple`. Lowercase, except German nouns.
- **Language names** always in their own language: English, Slovenščina, Português, Deutsch.

## Motion

All motion is gentle and a little goofy; nothing flashes or shakes.

| Moment | Value |
|---|---|
| Bean talking | lift 1.5 cm, squash 4%, bounce 1 cm, 0.35 s per syllable (0.7 s loop); mouth open/close in step |
| Bean praise | hop 2.5 cm in 0.4 s, ease-out-back; star pops at 0.15 s, scale 0 to 1.1 to 1 over 0.5 s |
| Bean idle | halo breathes 35% to 45% over 2.4 s |
| Button aimed | lift 1 cm in 120 ms, ease-out; dotted ring fades in over 150 ms |
| Button pressed | squash to 40% thickness in 80 ms, spring back in 200 ms; beads pop out 2 cm over 300 ms |
| Word tag in | scale 0.6 to 1.05 to 1 in 250 ms |
| Glow | halo 55% to 80% over 1.6 s; rays one turn per 12 s |
| Sparkle | burst in 0.25 s ease-out, drift up 3 cm, gone by 0.9 s |
| Objects home | glide 0.8 s ease-in-out with a 5% overshoot |
| Language panel | grows from the gear in 220 ms, ease-out-back; closes in 150 ms |

## Iconography

Three icons on the control pucks, all cut as holes (`clear`): a circular arrow (Repeat), a snail (Slower) and the gear's centre hole. Strokes are fat (about 1.2 cm), round-capped. No icon font, no emoji.

The language panel has no text. Each language button shows its flag (public domain; English shows the US flag), on a `cream` plate. Each level pill shows two ascending bars in `cocoa` on a `cream` plate: Level 1 fills the first bar and leaves the second as an outline, Level 2 fills both. Against the bright plate, the dark cocoa lets the room through, so the bars read even on a lit table.

## Lens Studio recipe

How this look is meant to be built. Untested means not yet tried in Lens Studio.

- **Toon ramp material (untested).** One Shader Graph material, unlit, so the authored colours reach the display as authored. Inputs: `light`, `mid`, `shadow`, `rim` colours (from the tokens) and a fixed virtual light direction from the upper left. Take N·L and step it at about 0.55 and 0.15 to pick light, mid or shadow (hard steps, no smooth gradient). Add a fresnel rim: (1 − N·V)^3, smoothstep 0.6 to 0.75, mixed toward `rim`, masked to the side away from the light.
- **Painted marks (untested).** A small RGBA decal texture per object (white swipes and dots), UV mapped, mixed toward `mark` by its alpha on top of the ramp.
- **Holes (untested).** Eyes, mouth, icons and openings are geometry with a plain black unlit material (adds no light), or alpha cut-outs in the decal.
- **Meshes (untested).** Generated or simply modelled low-poly props with soft bevels, at the real sizes above.
- **UI Kit theming (untested).** Theme the UI Kit buttons for Repeat, Slower and gear as pucks: base `repeat-mid` / `slower-mid` / `gear-mid`, hover `*-light`, pressed `*-rim`, icon as a hole. The language panel is a UI Kit frame with a `cream` border, a `gear-mid` tint at 16% and four buttons in `lang-label`; current uses `bean-*`, hover uses `repeat-*`.
- **Talking bean (untested).** Give the bean mesh a `mouthOpen` blend shape. Drive its weight from the voice clip's loudness if available, else from a 0.35 s syllable pulse while the clip plays. Add a squash-and-bounce tween on the bean's transform in step with it.
- **Glow (untested).** An additive camera-facing quad with a radial falloff texture in `glow-bean` / `glow-hint`, plus a slightly larger copy of the object's silhouette in `glow-hint` for the outline. Animate opacity with a tween.
- **Sparkle (untested).** A VFX Graph burst: about 14 particles, a small sprite sheet of puffy stars and dots in `star`, `cream`, `pink`, additive blend, 0.9 s life, an outward burst with slight upward drift.
- **Font (untested).** Download Fredoka from Google Fonts (OFL), import the TTF into `Assets/`, and set it on the Text components for the word tag and the language labels: `cream`, weight 600, no outline, no drop shadow.
