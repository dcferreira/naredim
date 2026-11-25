#!/usr/bin/env python3
"""Build the Naredim design system (Bean Buddies) as files for a Design System artifact.
Run: python3 src/ds_build.py   (from design/styles2/chunky). Writes ONLY under design/naredim-ds/project/.
Reuses the drawing code in gen.py.
"""
import json, os, re, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen
from gen import PAL, CREAM, PINK, STAR

ROOT = "/Users/dcferreira/projects/naredim/design/naredim-ds/project"
NOW = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
WOOD = "#9C7C58"   # mid tone of the shared backdrop table

def w(path, text):
    p = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w") as fh:
        fh.write(text)
    print("wrote", path, len(text))

def rgb(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c*2 for c in h)
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def lands(h, ground=WOOD):
    a, b = rgb(h), rgb(ground)
    return "#%02X%02X%02X" % tuple(min(255, x+y) for x, y in zip(a, b))

# ---------------------------------------------------------------- colour tokens
ROLE = {"mid": "mid band (the body colour)", "light": "light band (upper-left facet)",
        "shadow": "shadow band (a deeper, more saturated hue; never dark)", "rim": "rim light on the far edge"}
OBJ = [("bean", "Tutor bean"), ("apple", "Apple"), ("leaf", "Apple leaf"), ("stem", "Apple stem"), ("cup", "Cup"),
       ("spoon", "Spoon"), ("plate", "Plate"), ("bowl", "Bowl"),
       ("rep", "Repeat button"), ("slow", "Slower button"), ("gear", "Gear button")]
NAME = {"rep": "repeat", "slow": "slower"}
COL = []   # (name, hex, usage)
COL.append(("clear", "#000000", "Holes: eyes, mouth, button icons, cup and bowl openings. Black adds no light, so on the glasses it is the room showing through, the darkest mark available. Lands as the table itself (" + WOOD + ")."))
COL.append(("cream", CREAM, "All lens text, word-tag and panel frames, ground rings, voice blips. Lands as #FFFFFF on wood. Text in cream on the bare table measures about 3.9:1 against " + WOOD + " (fine for the 24px+ lens sizes, which need 3:1); on a pale table it drops, so keep weight 600+ and never set it on a solid fill brighter than 40% opacity."))
for key, label in OBJ:
    for role in ("mid", "light", "shadow", "rim"):
        hx = PAL[key][role]
        extra = ""
        if key == "bean" and role == "mid":
            extra = " Also the current-language button ring."
        if key == "rep" and role == "mid":
            extra = " Also the aimed-language button."
        if key == "gear" and role == "mid":
            extra = " Also the language panel tint (16% opacity)."
        COL.append((f"{NAME.get(key, key)}-{role}", hx, f"{label}: {ROLE[role]}. Lands as {lands(hx)} on wood.{extra}"))
COL += [
    ("star", STAR, "Puffy stars, sparkle, the first voice blip, button-press beads, the painted underline of the wordmark. Lands as " + lands(STAR) + "."),
    ("pink", PINK, "Bean cheeks, sparkle confetti. Lands as " + lands(PINK) + "."),
    ("mark", "#FFFFFF", "Painted marks: the one or two white swipes and dots on each object (a decal texture in Lens Studio). Use at 50-90% opacity."),
    ("plate-well", "#F6B820", "Plate: the bright floor of the well. Lands as " + lands("#F6B820") + "."),
    ("plate-dot", "#FFF6D0", "Plate: the ring of painted dots on its rim, at 90% opacity."),
    ("bowl-dot", "#C8FFE6", "Bowl: the painted dots on its side, at 80% opacity."),
    ("glow-bean", "#FFB040", "Tutor bean halo (idle 35%, speaking 60%, centre opacity). Lands as " + lands("#FFB040") + "."),
    ("glow-praise", "#FFC040", "Tutor bean halo during praise (65%)."),
    ("glow-hint", "#FFE27A", "Hint 3 glow: the thick bright outline traced around the object."),
    ("glow-sparkle", "#FFD060", "Soft halo under the reward sparkle (45%)."),
    ("logo-extrude", "#E05A12", "Wordmark only: the deep orange extrusion under the letters."),
    ("logo-body", "#FF9A1E", "Wordmark only: the orange outline around the cream letters."),
    ("table-wood", WOOD, "NOT lens content. The stand-in for a real wooden table in previews: every preview adds the lens layer onto it with plus-lighter so the additive look is honest."),
    ("doc-ground", "#1A1510", "NOT lens content. Background of documentation and preview pages around the wood tiles."),
    ("doc-ink", "#F2E9D8", "NOT lens content. Captions and notes on doc-ground (about 15:1)."),
    ("doc-muted", "#BFAE92", "NOT lens content. Secondary captions on doc-ground (about 8:1)."),
]
HEX2NAME = {}
for n, hx, _ in COL:
    HEX2NAME.setdefault(hx.lower(), n)
HEX2NAME["#000"] = "clear"; HEX2NAME["#fff"] = "mark"

def tokenize(svg):
    """swap literal hex fills/strokes for token vars (with the hex as fallback) so a token edit reaches the preview"""
    missing = set()
    def fix_tag(m):
        tag, attrs = m.group(1), m.group(2)
        styles = []
        def rep(a):
            prop, hx = a.group(1), a.group(2)
            n = HEX2NAME.get(hx.lower())
            if not n:
                missing.add(hx); return a.group(0)
            styles.append(f"{prop}:var(--{n},{hx})")
            return ""
        attrs2 = re.sub(r'\s(fill|stroke|stop-color)="(#[0-9A-Fa-f]{3,8})"', lambda a: rep(a), attrs)
        if styles:
            selfclose = attrs2.endswith("/")
            if selfclose:
                attrs2 = attrs2[:-1]
            attrs2 += f' style="{";".join(styles)}"' + ("/" if selfclose else "")
        return f"<{tag}{attrs2}>"
    out = re.sub(r"<([a-zA-Z]+)((?:\s[^<>]*?)?/?)>", fix_tag, svg)
    if missing:
        raise SystemExit(f"hex without token: {missing}")
    return out

# ---------------------------------------------------------------- tokens.json
tokens = {
    "name": "Naredim", "version": 1,
    "color": {"themes": [{"id": "glasses", "name": "Glasses (additive)"}],
              "tokens": [{"name": n, "value": hx.lower(), "usage": u} for n, hx, u in COL]},
    "type": {
        "fonts": [],
        "families": {"display": "Fredoka, \"Nunito\", system-ui, sans-serif"},
        "groups": [
            {"name": "Lens", "family": "display",
             "note": "Fredoka from Google Fonts (OFL), weights 600 and 700. Sizes are mockup px in the object band, where 6 px is about 1 cm on the table. Lens text is always cream and never below 24px (about 4 cm em, 2.8 cm cap height).",
             "styles": [
                 {"name": "wordmark", "fontSize": "104px", "lineHeight": 0.92, "fontWeight": 700, "sample": "Naredim",
                  "usage": "The name only, as the outlined logo.svg in the lens or the demo title; live text only in documentation."},
                 {"name": "word-tag", "fontSize": "30px", "lineHeight": "36px", "fontWeight": 600, "letterSpacing": "0.5px", "sample": "jabolko",
                  "usage": "Hint 2 word on an object. About 5 cm em on the table. Cream on an empty word-tag frame."},
                 {"name": "lang-label", "fontSize": "24px", "lineHeight": "28px", "fontWeight": 600, "sample": "Português",
                  "usage": "Language names in the language panel. About 4 cm em. Buttons are sized so the longest name, Slovenščina, fits at 24px; widen a button rather than shrink the text."},
             ]},
            {"name": "Docs", "family": "display", "note": "Documentation and previews only, never in the lens.",
             "styles": [
                 {"name": "doc-heading", "fontSize": "22px", "lineHeight": "28px", "fontWeight": 600, "sample": "Tutor bean", "usage": "Section heads on doc pages."},
                 {"name": "doc-caption", "fontSize": "13px", "lineHeight": "18px", "fontWeight": 500, "sample": "Speaking: mouth opens, little bounce", "usage": "Captions under preview tiles, doc-muted on doc-ground."},
             ]},
        ]},
    "spacing": {"tokens": [
        {"name": "space-xs", "value": "6px", "usage": "1 cm. Word-tag tail bead step; gap between an aimed control and its dotted ring of light."},
        {"name": "space-s", "value": "12px", "usage": "2 cm. Gap between language buttons; the word tag floats this far above an object's top."},
        {"name": "space-m", "value": "24px", "usage": "4 cm. Least clear space between any two lens pieces (objects, tags, controls)."},
        {"name": "space-l", "value": "48px", "usage": "8 cm. Clear space around the tutor bean, and between the language panel and the nearest object (the bowl)."},
        {"name": "space-xl", "value": "96px", "usage": "16 cm. Lift of the language panel above the table, measured at the gear."},
    ]},
    "radius": {"tokens": [
        {"name": "radius-button", "value": "22px", "usage": "3.7 cm. Language buttons (about 24 x 12 cm)."},
        {"name": "radius-tag", "value": "24px", "usage": "4 cm. Word tag: a full pill on its 8 cm height."},
        {"name": "radius-panel", "value": "30px", "usage": "5 cm. Language panel frame."},
        {"name": "radius-puck", "value": "50%", "usage": "Round pucks (Repeat, Slower) and the bean's footprint: always a full disc."},
    ]},
    "opacity": {"tokens": [
        {"name": "opacity-ring", "value": "0.22", "usage": "Faint ground rings under objects: the only grounding an additive display allows. Below 0.15 they vanish on a lit table."},
        {"name": "opacity-panel-fill", "value": "0.16", "usage": "Language panel tint behind its buttons."},
        {"name": "opacity-tag-fill", "value": "0.38", "usage": "Word tag and active button fill: the most a fill may carry under cream text and stay readable."},
    ]},
}

# ---------------------------------------------------------------- preview helpers
FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap">'
PCSS = """html,body{margin:0}
body{background:var(--doc-ground,#1A1510);color:var(--doc-ink,#F2E9D8);font-family:var(--font-display,Fredoka,system-ui,sans-serif);padding:12px}
.row{display:flex;flex-wrap:wrap;gap:12px}
figure{margin:0}
.ground{background:var(--table-wood,#9C7C58);border-radius:10px;isolation:isolate;display:flex;align-items:center;justify-content:center;overflow:hidden}
.ground.black{background:var(--clear,#000000)}
.ground svg{mix-blend-mode:plus-lighter;display:block}
figcaption{font-size:13px;line-height:18px;font-weight:500;color:var(--doc-muted,#BFAE92);margin-top:5px;max-width:260px}"""

def tile(svg, vb, w, h, cap, black=False):
    return (f'<figure><div class="ground{" black" if black else ""}" style="width:{w}px;height:{h}px">'
            f'<svg viewBox="{vb}" width="{w}" height="{h}" xmlns="http://www.w3.org/2000/svg">{tokenize(svg)}</svg></div>'
            f'<figcaption>{cap}</figcaption></figure>')

def preview(group, height, subtitle, title, body):
    return (f'<!-- @dsCard group="{group}" height={height} subtitle="{subtitle}" -->\n<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>{title}</title>\n'
            f'{FONT}\n<style>{PCSS}</style></head>\n<body>\n<div class="row">{body}</div>\n</body>\n</html>\n')

# ---------------------------------------------------------------- components
COMP = {}

COMP["TutorBean"] = (
    preview("Tutor", 250, "idle, speaking, praise", "Tutor bean",
            tile(gen.bean("idle", 1.6), "-60 -70 120 120", 200, 200, "Idle: soft glow, smile, sits on the table edge")
            + tile(gen.bean("speaking", 1.4, anim=True), "-80 -110 160 160", 200, 200, "Speaking: mouth opens and closes, bounces 1 cm, voice blips")
            + tile(gen.bean("praise", 1.3), "-80 -130 160 160", 200, 200, "Praise: hops, happy eyes, a puffy star pops")),
    """# Tutor bean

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
""")

def objtile(fn, s, vb, w, h, cap):
    return tile(fn(s), vb, w, h, cap)
COMP["ObjectSet"] = (
    preview("Objects", 230, "apple, cup, spoon, plate, bowl", "Object set",
            objtile(gen.apple, 1.3, "-55 -60 110 100", 150, 140, "Apple, 8 cm")
            + objtile(gen.cup, 1.2, "-50 -50 110 100", 150, 140, "Cup, 9 cm tall (container)")
            + objtile(gen.spoon, 1.0, "-75 -50 150 100", 190, 140, "Spoon, 18 cm")
            + objtile(gen.plate, .9, "-100 -55 200 110", 220, 140, "Plate, 26 cm (container)")
            + objtile(gen.bowl, 1.1, "-70 -50 140 110", 170, 140, "Bowl, 15 cm (container)")),
    """# Object set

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
""")

def ctl(fn, st, cap):
    return tile(fn(st), "-60 -55 120 110", 120, 110, cap)
COMP["ControlButton"] = (
    preview("Controls", 450, "Repeat, Slower, gear x idle, aimed, pressed", "Control button",
            "".join(ctl(gen.repeat_btn, s, f"Repeat · {s}") for s in ("idle", "aimed", "pressed"))
            + '<div style="flex-basis:100%;height:0"></div>'
            + "".join(ctl(gen.slow_btn, s, f"Slower · {s}") for s in ("idle", "aimed", "pressed"))
            + '<div style="flex-basis:100%;height:0"></div>'
            + "".join(tile(gen.gear_btn(s), "-45 -45 90 90", 120, 110, f"Gear · {s}") for s in ("idle", "aimed", "pressed"))),
    """# Control button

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
""")

COMP["WordTag"] = (
    preview("Hints", 150, "hint 2: the word appears on the object", "Word tag",
            tile(f'<g transform="translate(0,20)">{gen.word_tag("jabolko", PAL["apple"]["mid"])}</g>', "-95 -45 190 90", 200, 95, "Apple, Slovene")
            + tile(f'<g transform="translate(0,20)">{gen.word_tag("Apfel", PAL["apple"]["mid"])}</g>', "-95 -45 190 90", 200, 95, "Apple, German (noun capitalised)")
            + tile(f'<g transform="translate(0,20)">{gen.word_tag("krožnik", PAL["plate"]["mid"])}</g>', "-95 -45 190 90", 200, 95, "Plate, Slovene")),
    """# Word tag

Hint step 2: the object's name appears as a word above it, in the language being learned. Cream text on an almost-empty pill frame.

## What the consumer provides
- The word, in the target language, exactly as the order says it (`jabolko`, `maçã`, `Apfel`, `apple`).
- The object it belongs to, for the tint and placement. The tag floats `space-s` (2 cm) above the object's top and follows it.

## When it shows
The hint ladder runs on the current order only: 2 wrong drops give a slower replay; one more shows the word tag on the target object (and on the container, if the order names one); one more adds the Glow. Tags leave when the right drop lands.

## Look
- Text: `word-tag` style, `cream`, weight 600.
- Frame: a pill (`radius-tag`) 8 cm tall, `cream` stroke about 0.8 cm, filled with the object's `*-mid` at `opacity-tag-fill`, with a thin highlight strip across the top.
- Tail: two `cream` beads under the tag (`space-xs` step) pointing at the object.

## Wording
- The bare noun, no article, no punctuation: `jabolko`, not `the apple` or `Jabolko!`.
- Case as the language writes it: lowercase, except German nouns (`Apfel`, `Teller`).
- One word per tag. Never a sentence, never "Try again".
""")

COMP["Glow"] = (
    preview("Hints", 210, "hint 3: the target object glows", "Glow",
            tile(gen.apple_glowing(), "-80 -75 160 150", 180, 170, "Apple glowing (on wood)")
            + tile(gen.apple_glowing(), "-80 -75 160 150", 180, 170, "Same, on black: what the glasses add", black=True)),
    """# Glow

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
""")

COMP["Sparkle"] = (
    preview("Reward", 210, "the right drop", "Sparkle",
            tile(f'<g transform="translate(0,30)">{gen.plate(.8)}<g transform="translate(0,-18)">{gen.apple(.9)}</g><g transform="translate(0,-20)">{gen.sparkle(.9)}</g></g>',
                 "-110 -100 220 170", 240, 180, "Apple dropped on the plate: sparkle burst")
            + tile(gen.sparkle(), "-100 -110 200 150", 200, 150, "Sparkle alone, on black", black=True)),
    """# Sparkle

The reward: a short burst of puffy stars and round confetti over the object that was dropped right. With it, a chime and the bean's praise line.

## What the consumer provides
- Where the right drop landed (the object's new position). The burst plays there once.

## Look
- 8 puffy four-point stars (rounded, fat) in `star`, `cream` and `pink`, and 6 round confetti dots.
- A soft `glow-sparkle` halo under the burst (45%).
- A dotted `cream` ring that pops outward, once.
- At most three colours: `star`, `cream`, `pink`. No rainbow.

## Motion
Burst outward in 0.25 s with an ease-out, drift up 3 cm, fade by 0.9 s. Then the objects glide home in 0.8 s.

## Don't
- No score, points, coins, streak or "+1". The sparkle is the whole reward.
- Never on a wrong drop: a wrong drop gets nothing at all.
""")

lp_svg = gen.lang_panel() + gen.at("gear", gen.gear_btn("pressed"))
COMP["LanguagePanel"] = (
    preview("Settings", 460, "opened from the gear", "Language panel",
            tile(lp_svg, "1170 405 380 470", 340, 420, "English is current; the hand aims at Português")),
    """# Language panel

The only settings in Naredim: pick the language the bean speaks. Four big buttons in a 2 x 2 grid, floating above the gear.

## What the consumer provides
- The current language and the aimed button (Interaction Kit hover).
- The pick: choosing a language closes the panel and the bean says the next order in it.

## Placement and size
- Opens when the gear is pinched. It floats up and to the right of the objects, clear of the bowl by at least `space-l`, about `space-xl` (16 cm) above the table, joined to the gear by a thread of `cream` beads.
- Frame: `radius-panel`, a `cream` stroke and a `gear-mid` tint at `opacity-panel-fill`.
- Buttons: `radius-button`, about 24 x 12 cm each, `space-s` apart.

## Buttons
| Button | Look |
|---|---|
| idle | `cream` outline, a faint `cream` fill, `lang-label` text in `cream` |
| current | `bean-light` ring, `bean-mid` fill at `opacity-tag-fill`, `bean-shadow` thickness below, a `cream` check badge with a `clear` tick |
| aimed | lifts 1 cm; `repeat-light` ring and `repeat-mid` fill; `repeat-light` halo; dotted `cream` ring of light around it |

Labels, always in their own language: **English**, **Slovenščina**, **Português**, **Deutsch**.

## Don't
- No flags. No title or "Choose a language" line: the four names say it.
- Never set a label on a solid bright fill: cream on a bright fill washes to white on the glasses.
""")

# ---------------------------------------------------------------- cover
COVER = """<!-- @dsCard height=288 -->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Naredim</title>
""" + FONT + """
<style>
  html, body { margin:0; height:100%; }
  body { background:var(--doc-ground,#1a1510); color:var(--doc-ink,#f2e9d8); font-family:var(--font-display,Fredoka,system-ui,sans-serif); overflow:hidden; }
  .cover { position:relative; width:960px; height:288px; overflow:hidden; }
  .art { position:absolute; top:0; left:480px; width:480px; height:288px; overflow:hidden; }
  .art svg { display:block; width:480px; height:288px; }
  .bean { fill:var(--bean-mid,#ff8418); }
  .cup { fill:var(--cup-mid,#124ed0); }
  .apple { fill:var(--apple-mid,#b8180e); }
  .bowl { fill:var(--bowl-mid,#028e68); }
  .cream { fill:var(--cream,#fff4dc); }
  .hole { fill:var(--doc-ground,#1a1510); }
  .panel { rx:var(--radius-panel,30px); }
  .tag { rx:var(--radius-tag,24px); }
  .words { position:absolute; left:24px; bottom:24px; max-width:440px; }
  .name { margin:0; font-size:104px; line-height:.92; font-weight:700; letter-spacing:-.01em; color:var(--doc-ink,#f2e9d8); }
  .tagline { margin:12px 0 0 4px; font-size:14px; line-height:20px; color:var(--doc-muted,#bfae92); }
</style>
</head>
<body>
<div class="cover">
<div class="art" aria-hidden="true">
<svg viewBox="0 0 480 288" width="480" height="288">
<!--
  blocks      bean-mid 152x294 slab bled off the top (the tutor's orange, the identity colour, largest) · cup-mid 136x152 · bowl-mid 160x48 pill bleeding off the right edge · apple-mid disc r48 (a puck) · cream 72x48 tag pill (the light text frame), about 40% of 960x288
  arrangement chunky toys standing on one table line: every bottom sits space-m (24) above the edge, space-s (12) to space-m gutters, one slab with satellites
  pattern     round holes cut from the blocks in the ground colour, from the README's "holes instead of dark ink": 12 discs of r9 at a space-l (48) pitch
  scales      sides in space-s/space-m multiples; corners radius-panel (slab, cup block), radius-tag (cream pill), pills and the disc at half their short side (radius-puck)
-->
<rect class="bean panel" x="16" y="-30" width="152" height="294" rx="30"/>
<rect class="cup panel" x="184" y="112" width="136" height="152" rx="30"/>
<rect class="cream tag" x="196" y="52" width="72" height="48" rx="24"/>
<circle class="apple" cx="392" cy="128" r="48"/>
<rect class="bowl" x="336" y="216" width="160" height="48" rx="24"/>
<circle class="hole" cx="92" cy="48" r="9"/>
<circle class="hole" cx="92" cy="96" r="9"/>
<circle class="hole" cx="92" cy="144" r="9"/>
<circle class="hole" cx="92" cy="192" r="9"/>
<circle class="hole" cx="92" cy="240" r="9"/>
<circle class="hole" cx="228" cy="160" r="9"/>
<circle class="hole" cx="276" cy="160" r="9"/>
<circle class="hole" cx="228" cy="208" r="9"/>
<circle class="hole" cx="276" cy="208" r="9"/>
<circle class="hole" cx="392" cy="128" r="9"/>
<circle class="hole" cx="384" cy="240" r="9"/>
<circle class="hole" cx="432" cy="240" r="9"/>
</svg>
</div>
<div class="words">
<h1 class="name">Naredim</h1>
<p class="tagline">Act it out at breakfast: chunky toys, one little bean, nothing but light.</p>
</div>
</div>
</body>
</html>
"""

# ---------------------------------------------------------------- README (brand book)
def ctable():
    rows = ["| Token | Authored | Lands as on wood |", "|---|---|---|"]
    for n, hx, _ in COL:
        if n.startswith(("doc-", "table-", "logo-")) or n in ("clear", "mark"):
            continue
        if n.endswith(("-light", "-shadow", "-rim")) and not n.startswith("bean"):
            continue
        rows.append(f"| `{n}` | {hx.upper()} | {lands(hx)} |")
    return "\n".join(rows)

README = f"""Naredim (Slovene for "I'll do it") teaches a language by acting it out. At breakfast, on your own kitchen table, a little bean says an order ("Put the apple on the plate") and you do it with your hands. This system is the look of that lens on Snap Spectacles: **Bean Buddies**, chunky toon toys and one small talking bean, made only of light.

## Principles

1. **Chunky bean toon.** Every piece is a fat, rounded toy with soft facets, a size friendlier than life but at real scale. Shade in three flat bands (`*-light`, `*-mid`, `*-shadow`) and a `*-rim` edge. No outlines, no realism, one or two painted `mark` swipes.
2. **Holes instead of dark ink.** The glasses can only add light. Anything that would be dark (eyes, a mouth, icons, the inside of a cup) is a hole in `clear`, where the real table shows through. Never draw a dark line, a dark fill or a shadow.
3. **Light text on empty frames.** All text is `cream`, weight 600 or more, on an outline frame or a fill no stronger than `opacity-tag-fill`. Never dark text, never text on a solid bright fill.
4. **Calm and kind.** No score, no streak, no timer, no red. A wrong action gets nothing at all; a right one gets a chime, a sparkle and a happy bean.
5. **Heard, not read.** Orders are audio only. Text appears only as a hint (the word tag) and in the language panel.

## The additive display (rules with numbers)

The lens adds light to the room; it cannot darken anything. Design for that, and check every piece over `table-wood` with plus-lighter, as the previews do.

- **Black is transparent.** `clear` (#000000) adds 0 light. Use it for holes only.
- **Author colours at mid value.** Colour fills keep their largest channel between about #B0 and #FF and their smallest near 0 (`apple-mid` #B8180E, `cup-mid` #124ED0). On a wooden table around {WOOD} they land 50% to 100% lighter and wash toward pastel (table below). Never author a pastel: it lands as white.
- **The shadow band is a hue, not a darkness.** `*-shadow` is more saturated and a bit deeper than `*-mid`, about 20% less bright at most. Anything darker than about #30 per channel simply disappears.
- **Text:** `cream`, 24px mockup size or more (4 cm em, 2.8 cm caps at 60 to 80 cm viewing distance), weight 600+. Cream lands as white; on {WOOD} that is about 3.9:1, enough for this size, but on a pale or sunlit table it falls, so text always sits inside a frame.
- **Lines:** 0.5 cm (3 px) is the thinnest stroke that holds on a lit table. Dotted rings and ground rings (`opacity-ring`, 0.22) are the first things to vanish; never carry meaning with them alone.
- **Glow:** halos at 35% to 80% centre opacity, radial falloff to 0. Above 80% a halo flattens into a white disc.
- **Grounding:** no contact shadows (they would need darkening). Use a faint `cream` ring under each piece.

{ctable()}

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
| Word tag | 8 cm tall, text 5 cm em | `space-s` above its object |
| Language panel | about 54 x 31 cm, buttons 24 x 12 cm | above the gear, up and right, clear of the bowl |

Mockups are drawn at about 6 px per cm in the object band; the spacing and radius tokens are in those px with the centimetres in their notes.

## Type

One family: **Fredoka** (Google Fonts, OFL), 600 and 700. It is round, fat at the terminals and friendly, which suits the toys. Use `word-tag` for hint words and `lang-label` for language names; nothing in the lens is smaller than 24px. The wordmark (`assets/Logos/naredim-wordmark.svg`) is Fredoka Bold turned into outlines with a `logo-body` and `logo-extrude` chunky edge, a painted `star` underline and the praise bean at its end.

## The tutor bean and faces

- The bean has three states: **idle** (soft glow, small smile), **speaking** (mouth opens and closes with the voice, a 1 cm bounce per syllable, voice blips), **praise** (hops, happy eyes, a star pops). See the Tutor bean component.
- **Only the bean has a face.** The objects, buttons and panel never do.
- The face is always calm or happy. There is no sad, cross, puzzled or waiting face. The mouth is open only while audio plays. The praise face shows for 1.2 s after a right drop, then returns to idle.

## Voice and copy

- **Orders** are short spoken imperatives, one action each: "Put the apple on the plate." "Give me the spoon." Spoken only, never shown.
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

Three icons only, all cut as holes (`clear`) into the control pucks: a circular arrow (Repeat), a snail (Slower) and the gear's centre hole. Strokes are fat (about 1.2 cm), round-capped. No icon font, no emoji, no flags.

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
"""

# ---------------------------------------------------------------- assets
def standalone(svg, vb, w, h, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w}" height="{h}">'
            f'<title>{title}</title>{svg}</svg>\n')

ASSETS = {
    "assets/Logos/naredim-wordmark.svg": gen.logo_svg() + "\n",
    "assets/Objects/apple.svg": standalone(gen.apple(2), "-110 -120 220 200", 220, 200, "Apple"),
    "assets/Objects/cup.svg": standalone(gen.cup(2), "-100 -100 220 200", 220, 200, "Cup"),
    "assets/Objects/spoon.svg": standalone(gen.spoon(2), "-150 -100 300 200", 300, 200, "Spoon"),
    "assets/Objects/plate.svg": standalone(gen.plate(1.6), "-160 -80 320 160", 320, 160, "Plate"),
    "assets/Objects/bowl.svg": standalone(gen.bowl(2), "-120 -80 240 180", 240, 180, "Bowl"),
}
GROUP_READMES = {
    "assets/Logos/README.md": """# Logos

- `naredim-wordmark.svg`: the Naredim wordmark. Fredoka Bold as outlines: `cream` letters with a `logo-body` orange edge and a `logo-extrude` extrusion, a `star` painted underline and the praise bean at the end. Full colour, light on transparent: made for the lens and for dark video titles. Do not set it on a light background; there it loses its letters.
""",
    "assets/Objects/README.md": """# Objects

Flat toon renders of the five props, for documentation, decks and as reference for modelling. Full colour, light on transparent, drawn in the object tokens (`apple-*`, `cup-*`, `spoon-*`, `plate-*`, `bowl-*`); holes are black. Show them over black or `table-wood`, ideally with plus-lighter, never on white.

- `apple.svg`: apple, 8 cm, with leaf and stem.
- `cup.svg`: mug, 9 cm tall, with handle and opening.
- `spoon.svg`: spoon, 18 cm, lying diagonally.
- `plate.svg`: plate, 26 cm, thick disc with dotted rim.
- `bowl.svg`: bowl, 15 cm, with painted dots.
""",
}

INDEX = {
    "v": 3, "layout": "files", "createdOnFiles": {"v": 1, "at": NOW},
    "title": "Naredim", "namespace": "Naredim", "libraries": [],
    "sections": {}, "groups": ["Logos", "Objects"],
    "assetGroups": {
        "Logos": {"name": "Logos", "tile": "l", "order": ["naredim-wordmark.svg"], "files": {}},
        "Objects": {"name": "Objects", "tile": "m", "order": ["apple.svg", "cup.svg", "spoon.svg", "plate.svg", "bowl.svg"], "files": {}},
    },
    "blobs": {}, "docs": {"readme": "project/README.md", "sections": []},
    "lastChange": {"by": "Daniel", "at": NOW, "via": "Claude Code", "note": "First version of the Naredim design system (Bean Buddies)."},
}

if __name__ == "__main__":
    w("tokens.json", json.dumps(tokens, indent=2, ensure_ascii=False) + "\n")
    w("README.md", README)
    for comp, (prev, readme) in COMP.items():
        w(f"components/{comp}/preview.html", prev)
        w(f"components/{comp}/README.md", readme)
    w("components/Cover/preview.html", COVER)
    for p, t in {**ASSETS, **GROUP_READMES}.items():
        w(p, t)
    w("design-system.json", json.dumps(INDEX, indent=2) + "\n")
