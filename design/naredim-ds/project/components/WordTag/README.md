# Word tag

Hint step 2: the object's name appears as a word above it, in the language being learned. Cream text on an almost-empty pill frame.

## What the consumer provides
- The word, in the target language, exactly as the order says it (`jabolko`, `maçã`, `Apfel`, `apple`).
- The object it belongs to, for the tint and placement. The tag floats `space-s` (2 cm) above the object's top and follows it.

## When it shows
The hint ladder runs on the current order only: 2 wrong drops give a slower replay; one more shows the word tag on the target object (and on the container, if the order names one); one more adds the Glow. Tags leave when the right drop lands.

## Look
- Text: `word-tag` style, `cream`, weight 600.
- Frame: a pill (`radius-tag`) 5 cm tall, text about 3 cm em, `cream` stroke about 0.8 cm, filled with the object's `*-mid` at `opacity-tag-fill`, with a thin highlight strip across the top.
- Tail: two `cream` beads under the tag (`space-xs` step) pointing at the object.

## Wording
- The bare noun, no article, no punctuation: `jabolko`, not `the apple` or `Jabolko!`.
- Case as the language writes it: lowercase, except German nouns (`Apfel`, `Teller`).
- One word per tag. Never a sentence, never "Try again".
