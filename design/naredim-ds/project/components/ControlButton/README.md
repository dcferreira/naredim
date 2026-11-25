# Control button

Chunky toon pucks lying on the near-right table edge: Repeat, Slower and a smaller gear. The only controls in the lens.

## What the consumer provides
- Which button (`repeat`, `slower`, `gear`) and its state from the Interaction Kit: `idle`, `aimed` (a hand ray or finger is on it), `pressed`.
- The action: Repeat replays the order, Slower replays it slowly, gear opens the Language panel.

## Sizes and placement
- Repeat and Slower: 8 cm discs (`radius-puck`), about 1.5 cm thick. Gear: 5 cm, toothed.
- One row along the near edge, right: Repeat, Slower, gear, left to right, about 18 cm apart centre to centre.

## Look and states
| State | Body | Light | Extras |
|---|---|---|---|
| idle | resting, full thickness | `*-light`, `*-mid`, `*-shadow` bands, `*-rim` edge | faint `cream` ground ring |
| aimed | lifts 1 cm in 120 ms | bands shift one step brighter (light becomes rim, mid becomes light) | halo in `*-light`; dotted `cream` ring of light `space-xs` outside the puck |
| pressed | squashes to 40% thickness in 80 ms | as aimed, brighter halo | 5 to 6 beads in `star` and `cream` pop outward |

- Icons are holes (`clear`): a circular arrow for Repeat, a snail for Slower, a round hole in the gear. No text on buttons.
- Colours: Repeat `repeat-*` (blue), Slower `slower-*` (green), gear `gear-*` (purple). They differ in lightness too, not hue alone.

## Don't
- No labels or tooltips in the lens.
- No red or "disabled" grey states. If a button can't act (for example Repeat while the order is still playing), it simply stays idle.
