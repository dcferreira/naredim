# Naredim style round 2: cartoon variations

Read `SHARED-CONTEXT.md` (same folder) first. Everything there still applies (product, additive display, mockup shell, deliverables, self-check, report format), with these changes:

## What Daniel said after round 1
He picked **direction C, "Pop-up Storybook"** (`design/styles/paper/`: look at its `shots/*.png` and `meta.json`) as closest: "I think I want cartoonish, like C, but maybe not quite like that." He wants inspiration in **art style** from the co-op game **PEAK** (Aggro Crab / Landfall, 2025), and maybe **R.V. There Yet?** (2025), "though I think I'd like more cartoonish than that".

Art-style traits to borrow (style only; never copy any game's characters, assets, logos, UI or names):
- PEAK-like: chunky, rounded, low-detail 3D forms; soft cel/toon shading in 2–3 bands, no realism; bright, saturated, mostly flat colours with a few hand-painted marks; slightly oversized, friendly, a bit goofy proportions; simple dot-eye faces on characters; cosy-goofy, unserious but warm.
- R.V. There Yet?: bright, simple, cartoonish, but closer to real proportions. Daniel wants MORE cartoonish than that.

Keep from round 1 C what worked: a tutor with a tiny, friendly face (the paper sun), word cards for hints, cut-out (hole) details instead of dark ink, light text on empty frames, deep saturated colours authored at mid value so they keep their hue when added to the table (pure pastels wash to white).

These are now **3D toon objects** (not flat paper), as they'd be built in Lens Studio: generated or simple modelled meshes with a toon/cel material. Draw them in SVG as 3D toon renders: clear light-side band, mid band, a "shadow" band that is just a less-bright, more saturated tone (never dark: dark = invisible), and a bright rim.

## Layout change (fixes the round-1 overlap)
The language panel now sits **up and right, clear of the bowl**: centred at (1360, 520), about 280 × 180 px (2 × 2 buttons), with a short tail or thread down to the gear at (1385, 840). All other positions stay as in SHARED-CONTEXT.md.

## Output folder
`design/styles2/<key>/` (ONLY there; backdrop path from there is still `../../shared/backdrop.svg`). Same deliverables: start, hint, reward, language, objects, logo.svg, meta.json, shots/. Put any generator script in your folder's `src/`. Any `.js`/`.css` your pages load must sit in your folder next to the pages.
