# Tutor bean

The tutor: a small orange bean with two dot eyes that sits at the near-left table edge and speaks every order. It is the only thing in Naredim with a face.

## What the consumer provides
- Its state: `idle`, `speaking` or `praise`. Nothing else: it carries no text, ever.
- The voice: the order audio plays from the bean's position (spatial audio), so the sound and the bounce come from one place.

## Anatomy
- Body: a pebble about 5 cm wide and 4 cm tall, toon shaded in `bean-light`, `bean-mid`, `bean-shadow` with a `bean-rim` edge, plus one `mark` swipe.
- Face: two `clear` oval eyes (holes), two `pink` cheeks, a `clear` mouth.
- Halo: `glow-bean` radial glow, 35% idle, 60% speaking; `glow-praise` 65% in praise.
- Ground: a `cream` ring at `opacity-ring`; while speaking a second, brighter ring is the squash puff.

## States
| State | Face | Body | Extras |
|---|---|---|---|
| idle | dot eyes, small smile | resting | faint halo |
| speaking | dot eyes, mouth opens and closes with the voice | lifted 1.5 cm, 4% squash, bounces 1 cm per syllable | 3 rounded voice blips each side, first in `star`, then `cream` |
| praise | happy arcs for eyes, big open grin | hops 2.5 cm, tilts 6 degrees | a `star` puffy star pops 10 cm above, two small ones beside |

## Do
- Speak, then go quiet: the mouth closes the moment the audio ends.
- Keep it at 4 to 5 cm. It is a companion, not a host.

## Don't
- No sad, cross or "thinking" face. A wrong action changes nothing, the bean included.
- No speech bubble or caption. Orders are heard, not read.
- No dark outline or dark eyes drawn as ink: eyes are holes (`clear`).
