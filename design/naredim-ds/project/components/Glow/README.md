# Glow

Hint step 3: the target object lights up so the learner can find it without reading anything.

## What the consumer provides
- The target object. The glow sits on it and moves with it.

## Look
- A soft round halo in `glow-bean` behind the object (about 75% at its centre, fading out at 2.5x the object's radius).
- A thick `glow-hint` outline traced around the object's silhouette, with a thin `mark` line on top of it.
- Eight short, chunky rays in `star` and `cream`, alternating long and short.
- Motion: the halo breathes between 55% and 80% over 1.6 s; the rays turn slowly (one turn in 12 s).

## Do / don't
- Glow only the target object, and only after the word tag has shown.
- Never use the glow for reward or decoration: it means "this one".
- No flashing and no colour change: the glow adds light, it never turns the object red or grey.
