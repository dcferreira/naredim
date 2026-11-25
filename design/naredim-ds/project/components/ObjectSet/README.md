# Object set

The five breakfast props the learner grabs and drops: apple, cup, spoon, plate, bowl. Chunky toon toys at real size, so a hand closes on them naturally.

## What the consumer provides
- Placement on the near half of the table (layout below) and the grab and drop interaction (Interaction Kit).
- Which object is the current target, for the hint states (Word tag, Glow).

## Real sizes and layout (near half of a 120 x 80 cm table)
| Object | Size | Colour tokens | Detail |
|---|---|---|---|
| Apple | 8 cm across | `apple-*`, leaf `leaf-*`, stem `stem-*` | two `mark` shines |
| Cup | 9 cm tall | `cup-*` | fat handle; opening is a `clear` hole |
| Spoon | 18 cm long, lying diagonally | `spoon-*` | thick handle, deep bowl |
| Plate | 26 cm across | `plate-*`, `plate-well` | thick disc, ring of `cream` dots |
| Bowl | 15 cm across | `bowl-*`, `bowl-dot` | painted dots and one swoosh; opening is a `clear` hole |

Plate, bowl and cup are containers: they accept a drop. Keep `space-m` (4 cm) clear between objects.

## Look
- Chunky, rounded, slightly soft-faceted forms: toys, not photos. Real size, but bevels and handles a little fatter than life.
- Three flat bands per surface: `*-light` on the upper-left facet, `*-mid`, `*-shadow` lower-right. Then a `*-rim` edge on the far side. No outlines, no gradients inside a band.
- One or two `mark` painted swipes or dots per object, never more.
- A `cream` ground ring at `opacity-ring` under each object instead of a shadow (a shadow would need darkening the table, which the glasses cannot do).

## Don't
- No faces on objects. Only the tutor bean has a face.
- No pastel colours: author at the mid values in the tokens, which already wash toward pastel on wood (the apple lands as a peach).
- No black or dark-brown parts drawn as colour: a dark part is a hole.
