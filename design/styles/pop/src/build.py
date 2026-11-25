#!/usr/bin/env python3
"""Generates the Sticker Pop (key: pop) mockups. Run: python3 src/build.py"""
import math, os

OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PINK = "#FF2E93"
RED = "#FF2440"
CYAN = "#19D3FF"
YELLOW = "#FFD21F"
LIME = "#6BFF3B"
VIOLET = "#A15CFF"
ORANGE = "#FF8A1F"
CREAM = "#FFF4DC"
WHITE = "#FFFFFF"

FONT_LINK = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap">'

CSS = """html,body{margin:0;background:#000}
.frame{position:relative;width:1600px;height:900px;overflow:hidden;transform-origin:0 0}
.frame>img.room{position:absolute;inset:0;width:100%;height:100%}
.lens{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}
.lens svg{position:absolute;inset:0;width:1600px;height:900px;overflow:visible}
text{font-family:'Fredoka',system-ui,sans-serif}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 1.2s ease-out infinite}
.pulse.d2{animation-delay:.4s}.pulse.d3{animation-delay:.8s}
@keyframes pulse{0%{transform:scale(.9);opacity:1}100%{transform:scale(1.12);opacity:.55}}
.bob{transform-box:fill-box;transform-origin:center bottom;animation:bob 1.6s ease-in-out infinite}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.twinkle{transform-box:fill-box;transform-origin:center;animation:tw 0.9s ease-in-out infinite alternate}
@keyframes tw{from{transform:scale(1) rotate(0)}to{transform:scale(1.15) rotate(12deg)}}
"""

FIT = "<script>const f=document.querySelector('.frame');const fit=()=>{const s=Math.min(innerWidth/1600,innerHeight/900);f.style.transform=`scale(${s})`};addEventListener('resize',fit);fit();</script>"


def defs():
    return f"""<defs>
<filter id="soft" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="softBig" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="16"/></filter>
<radialGradient id="glowY"><stop offset="0" stop-color="{YELLOW}" stop-opacity=".75"/><stop offset=".55" stop-color="{YELLOW}" stop-opacity=".25"/><stop offset="1" stop-color="{YELLOW}" stop-opacity="0"/></radialGradient>
<radialGradient id="glowP"><stop offset="0" stop-color="{PINK}" stop-opacity=".8"/><stop offset="1" stop-color="{PINK}" stop-opacity="0"/></radialGradient>
</defs>"""


# ---------- helpers ----------
def sticker(d, fill, margin=15, outline=4.5, fill_op=1.0, extra=""):
    """die-cut sticker: pale cream margin, flat fill, crisp white cut line"""
    return (f'<path d="{d}" fill="{CREAM}" fill-opacity=".12" stroke="{CREAM}" stroke-opacity=".26" stroke-width="{margin}" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="{fill}" fill-opacity="{fill_op}" stroke="{WHITE}" stroke-width="{outline}" stroke-linejoin="round" {extra}/>')


def ground(rx, ry, color, y=0):
    return (f'<ellipse cx="0" cy="{y}" rx="{rx}" ry="{ry}" fill="none" stroke="{color}" stroke-opacity=".55" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>'
            f'<ellipse cx="0" cy="{y}" rx="{rx*0.8}" ry="{ry*0.7}" fill="{color}" fill-opacity=".10"/>')


def star4(x, y, r, color, rot=0, outline=3):
    k = r * 0.32
    d = f"M0,{-r} Q{k*0.4},{-k*0.4} {r},0 Q{k*0.4},{k*0.4} 0,{r} Q{-k*0.4},{k*0.4} {-r},0 Q{-k*0.4},{-k*0.4} 0,{-r}Z"
    return f'<g transform="translate({x},{y}) rotate({rot})"><path d="{d}" fill="{color}" stroke="{WHITE}" stroke-width="{outline}" stroke-linejoin="round"/></g>'


def burst(n, r1, r2, color, op=1, outline=4):
    pts = []
    for i in range(n * 2):
        r = r1 if i % 2 == 0 else r2
        a = math.pi * i / n - math.pi / 2
        pts.append(f"{r*math.cos(a):.1f},{r*math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{color}" fill-opacity="{op}" stroke="{WHITE}" stroke-width="{outline}" stroke-linejoin="round"/>'


def gear_path(r_out, r_in, teeth=8):
    pts = []
    for i in range(teeth * 4):
        a = 2 * math.pi * i / (teeth * 4) - math.pi / 2
        r = r_out if (i % 4) in (1, 2) else r_in
        pts.append(f"{r*math.cos(a):.1f},{r*math.sin(a):.1f}")
    return "M" + " L".join(pts) + "Z"


# ---------- objects (each drawn centred on 0,0) ----------
APPLE_D = "M0,-15 C-9,-24 -27,-22 -27,-2 C-27,16 -13,27 0,23 C13,27 27,16 27,-2 C27,-22 9,-24 0,-15Z"


def apple(x, y, glow=False, scale=1.0):
    g = []
    if glow:
        g.append(f'<ellipse cx="0" cy="0" rx="60" ry="56" fill="url(#glowY)" opacity=".45"/>')
        g.append(f'<circle cx="0" cy="0" r="36" fill="{YELLOW}" opacity=".3" filter="url(#softBig)"/>')
        for i, (r, c, w) in enumerate([(40, YELLOW, 6), (52, WHITE, 3), (63, YELLOW, 3)]):
            g.append(f'<circle class="pulse d{i+1}" cx="0" cy="0" r="{r}" fill="none" stroke="{c}" stroke-width="{w}" stroke-opacity="{.95 - i*.25}"/>')
        for a in (-150, -110, -70, -30, 30, 150):
            rad = math.radians(a)
            x1, y1 = 72 * math.cos(rad), 72 * math.sin(rad)
            x2, y2 = 88 * math.cos(rad), 88 * math.sin(rad)
            g.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{YELLOW}" stroke-width="6" stroke-linecap="round"/>')
    else:
        g.append(ground(30, 8, RED, 24))
    g.append('<clipPath id="appleClip%d"><path d="%s"/></clipPath>' % (x, APPLE_D))
    g.append(sticker(APPLE_D, RED))
    # cel-shade band, brighter magenta so it still reads
    g.append(f'<g clip-path="url(#appleClip{x})"><ellipse cx="14" cy="16" rx="24" ry="16" fill="{PINK}" opacity=".9"/></g>')
    g.append(f'<path d="{APPLE_D}" fill="none" stroke="{WHITE}" stroke-width="4.5" stroke-linejoin="round"/>')
    # stem + leaf
    g.append(f'<path d="M0,-15 Q1,-25 6,-31" fill="none" stroke="{WHITE}" stroke-width="8" stroke-linecap="round"/>')
    g.append(f'<path d="M0,-15 Q1,-25 6,-31" fill="none" stroke="{YELLOW}" stroke-width="4" stroke-linecap="round"/>')
    g.append(f'<path d="M5,-24 Q16,-36 26,-28 Q16,-18 5,-24Z" fill="{LIME}" stroke="{WHITE}" stroke-width="3" stroke-linejoin="round"/>')
    # shine
    g.append(f'<path d="M-18,-8 Q-18,-16 -10,-17" fill="none" stroke="{WHITE}" stroke-width="5" stroke-linecap="round"/>')
    g.append(f'<circle cx="-19" cy="0" r="2.6" fill="{WHITE}"/>')
    if glow:
        pass
    return f'<g transform="translate({x},{y}) scale({scale})">{"".join(g)}</g>'


def cup(x, y):
    body = "M-22,-20 L22,-20 L18,22 Q17,27 12,27 L-12,27 Q-17,27 -18,22Z"
    g = [ground(30, 8, CYAN, 27)]
    # handle (behind body)
    g.append(f'<path d="M18,-10 C36,-12 36,14 15,13" fill="none" stroke="{WHITE}" stroke-opacity=".35" stroke-width="20" stroke-linecap="round"/>')
    g.append(f'<path d="M18,-10 C36,-12 36,14 15,13" fill="none" stroke="{WHITE}" stroke-width="12" stroke-linecap="round"/>')
    g.append(f'<path d="M18,-10 C36,-12 36,14 15,13" fill="none" stroke="{CYAN}" stroke-width="5" stroke-linecap="round"/>')
    g.append(sticker(body, CYAN))
    g.append(f'<clipPath id="cupClip"><path d="{body}"/></clipPath>')
    g.append(f'<g clip-path="url(#cupClip)"><rect x="-30" y="2" width="60" height="9" fill="{YELLOW}"/><rect x="6" y="-25" width="20" height="60" fill="{VIOLET}" opacity=".35"/></g>')
    g.append(f'<path d="{body}" fill="none" stroke="{WHITE}" stroke-width="4.5" stroke-linejoin="round"/>')
    # mouth
    g.append(f'<ellipse cx="0" cy="-20" rx="22" ry="7" fill="#CFF6FF" fill-opacity=".85" stroke="{WHITE}" stroke-width="4.5"/>')
    g.append(f'<ellipse cx="0" cy="-19" rx="14" ry="3.5" fill="{CYAN}" fill-opacity=".7"/>')
    g.append(f'<path d="M-13,-8 L-11,14" stroke="{WHITE}" stroke-width="5" stroke-linecap="round"/>')
    return f'<g transform="translate({x},{y})">{"".join(g)}</g>'


def spoon(x, y):
    shape = "M-55,0 C-55,-12 -38,-14 -30,-8 L48,-4 Q55,0 48,4 L-30,8 C-38,14 -55,12 -55,0Z"
    g = [f'<g transform="rotate(-22)">', ground(52, 9, YELLOW, 10)]
    g.append(sticker(shape, YELLOW))
    g.append(f'<ellipse cx="-42" cy="0" rx="8" ry="5" fill="{ORANGE}" opacity=".9"/>')
    g.append(f'<path d="M-48,-3 Q-46,-8 -40,-8" fill="none" stroke="{WHITE}" stroke-width="3.5" stroke-linecap="round"/>')
    g.append(f'<circle cx="40" cy="0" r="3" fill="{WHITE}"/>')
    g.append('</g>')
    return f'<g transform="translate({x},{y})">{"".join(g)}</g>'


def plate(x, y):
    g = [f'<ellipse cx="0" cy="6" rx="86" ry="33" fill="none" stroke="{VIOLET}" stroke-opacity=".45" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>']
    rim = "M-82,0 A82,30 0 1,0 82,0 A82,30 0 1,0 -82,0Z"
    g.append(sticker(rim, VIOLET, fill_op=.85))
    g.append(f'<ellipse cx="0" cy="1" rx="56" ry="19" fill="#E7D8FF" fill-opacity=".16" stroke="{WHITE}" stroke-width="3.5"/>')
    # polka dots on the rim
    for i in range(14):
        a = 2 * math.pi * i / 14
        px, py = 69 * math.cos(a), 24.5 * math.sin(a)
        c = [YELLOW, CYAN][i % 2]
        g.append(f'<ellipse cx="{px:.1f}" cy="{py:.1f}" rx="4.2" ry="2.6" fill="{c}"/>')
    g.append(f'<path d="M-40,-10 Q-20,-17 6,-17" fill="none" stroke="{WHITE}" stroke-width="4" stroke-linecap="round" opacity=".9"/>')
    return f'<g transform="translate({x},{y})">{"".join(g)}</g>'


def bowl(x, y):
    body = "M-47,-10 C-47,18 -26,30 0,30 C26,30 47,18 47,-10Z"
    g = [ground(42, 9, LIME, 30)]
    g.append(sticker(body, LIME))
    g.append(f'<clipPath id="bowlClip"><path d="{body}"/></clipPath>')
    # zigzag band
    zz = "M-50,6 " + " ".join(f"L{-50+i*8},{6 + (6 if i%2 else 0)}" for i in range(1, 14)) + " L54,30 L-50,30Z"
    g.append(f'<g clip-path="url(#bowlClip)"><path d="M-50,4 ' + " ".join(f"L{-50+i*8},{4 + (7 if i%2 else 0)}" for i in range(1, 14)) + f'" fill="none" stroke="{PINK}" stroke-width="6" stroke-linejoin="round"/></g>')
    g.append(f'<path d="{body}" fill="none" stroke="{WHITE}" stroke-width="4.5" stroke-linejoin="round"/>')
    g.append(f'<ellipse cx="0" cy="-10" rx="47" ry="14" fill="#E5FFD9" fill-opacity=".75" stroke="{WHITE}" stroke-width="4.5"/>')
    g.append(f'<ellipse cx="0" cy="-7" rx="35" ry="8" fill="{LIME}" fill-opacity=".55"/>')
    g.append(f'<path d="M-36,4 Q-34,16 -22,22" fill="none" stroke="{WHITE}" stroke-width="4.5" stroke-linecap="round"/>')
    return f'<g transform="translate({x},{y})">{"".join(g)}</g>'


# ---------- tutor dot ----------
def dot(x, y, state="idle"):
    g = []
    if state == "speaking":
        for i, (rx, c, w) in enumerate([(30, YELLOW, 6), (44, CYAN, 5), (58, PINK, 4)]):
            g.append(f'<ellipse class="pulse d{i+1}" cx="0" cy="6" rx="{rx}" ry="{rx*0.42:.1f}" fill="none" stroke="{c}" stroke-width="{w}" stroke-opacity="{1 - i*.2}"/>')
        # comic sound ticks
        for a, l in ((-62, 12), (-40, 14), (-18, 12)):
            rad = math.radians(a)
            g.append(f'<line x1="{26*math.cos(rad):.1f}" y1="{26*math.sin(rad):.1f}" x2="{(26+l)*math.cos(rad):.1f}" y2="{(26+l)*math.sin(rad):.1f}" stroke="{WHITE}" stroke-width="5" stroke-linecap="round"/>')
    elif state == "praise":
        g.append(f'<g class="twinkle">{burst(10, 40, 26, YELLOW, op=.95, outline=4)}</g>')
        g.append(star4(-34, -34, 9, CYAN, 10))
        g.append(star4(38, -30, 11, LIME, -8))
        g.append(star4(44, 12, 7, PINK, 20))
        # little heart above
        g.append(f'<g transform="translate(0,-58)" class="bob"><path d="M0,8 C-14,-2 -12,-14 -5,-14 C-2,-14 0,-11 0,-9 C0,-11 2,-14 5,-14 C12,-14 14,-2 0,8Z" fill="{PINK}" stroke="{WHITE}" stroke-width="3.5" stroke-linejoin="round"/></g>')
    else:
        g.append(f'<ellipse cx="0" cy="6" rx="26" ry="11" fill="none" stroke="{PINK}" stroke-opacity=".5" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>')
    g.append(f'<circle cx="0" cy="0" r="{22 if state!="idle" else 17}" fill="{PINK}" filter="url(#soft)" opacity=".9"/>')
    g.append(f'<circle cx="0" cy="0" r="14" fill="{PINK}" stroke="{WHITE}" stroke-width="4.5"/>')
    g.append(f'<path d="M-7,-5 Q-5,-9 0,-9" fill="none" stroke="{WHITE}" stroke-width="3.5" stroke-linecap="round"/>')
    return f'<g transform="translate({x},{y})">{"".join(g)}</g>'


# ---------- buttons ----------
def icon_repeat():
    return (f'<path d="M-12,-6 A14,14 0 1,1 -13,6" fill="none" stroke="{WHITE}" stroke-width="6" stroke-linecap="round"/>'
            f'<path d="M-20,-15 L-11,-4 L-1,-12Z" fill="{WHITE}" stroke="{WHITE}" stroke-width="3" stroke-linejoin="round"/>')


def icon_slower():
    # chunky turtle
    return (f'<path d="M-15,6 Q-15,-12 0,-12 Q15,-12 15,6Z" fill="{WHITE}"/>'
            f'<circle cx="20" cy="1" r="5.5" fill="{WHITE}"/>'
            f'<rect x="-14" y="5" width="7" height="8" rx="3" fill="{WHITE}"/><rect x="6" y="5" width="7" height="8" rx="3" fill="{WHITE}"/>'
            f'<path d="M-15,4 L-21,7" stroke="{WHITE}" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M-6,-2 L0,-8 L6,-2 L0,4Z" fill="{YELLOW}" opacity=".9"/>')


def icon_gear(r=1.0):
    return (f'<g transform="scale({r})"><path d="{gear_path(14, 10.5, 8)}" fill="{WHITE}" stroke="{WHITE}" stroke-width="2" stroke-linejoin="round"/>'
            f'<circle r="4.5" fill="{VIOLET}"/></g>')


def button(x, y, r, color, side, icon, state="idle"):
    """chunky vinyl puck: face disc + visible thickness edge below"""
    lift = {"idle": 7, "aimed": 11, "pressed": 2}[state]
    s = {"idle": 1.0, "aimed": 1.08, "pressed": 0.94}[state]
    g = []
    # faint table ring
    g.append(f'<ellipse cx="0" cy="{r+lift-2}" rx="{r*0.95:.1f}" ry="{r*0.28:.1f}" fill="{color}" fill-opacity=".14"/>')
    if state == "aimed":
        g.append(f'<circle cx="0" cy="0" r="{r+14}" fill="{YELLOW}" opacity=".35" filter="url(#soft)"/>')
        g.append(f'<circle cx="0" cy="0" r="{r+11}" fill="none" stroke="{YELLOW}" stroke-width="6"/>')
        g.append(f'<circle cx="0" cy="0" r="{r+19}" fill="none" stroke="{WHITE}" stroke-width="2.5" stroke-dasharray="3 9" stroke-linecap="round"/>')
    # edge
    g.append(f'<circle cx="0" cy="{lift}" r="{r}" fill="{side}" stroke="{WHITE}" stroke-width="4.5"/>')
    g.append(f'<rect x="{-r}" y="0" width="{2*r}" height="{lift}" fill="{side}"/>')
    g.append(f'<line x1="{-r}" y1="0" x2="{-r}" y2="{lift}" stroke="{WHITE}" stroke-width="4.5"/><line x1="{r}" y1="0" x2="{r}" y2="{lift}" stroke="{WHITE}" stroke-width="4.5"/>')
    # face
    op = {"idle": .85, "aimed": 1, "pressed": 1}[state]
    g.append(f'<circle cx="0" cy="0" r="{r}" fill="{color}" fill-opacity="{op}" stroke="{WHITE}" stroke-width="4.5"/>')
    if state == "pressed":
        g.append(f'<circle cx="0" cy="0" r="{r-7}" fill="{WHITE}" fill-opacity=".25" stroke="{WHITE}" stroke-width="3"/>')
    else:
        g.append(f'<path d="M{-r*0.62:.1f},{-r*0.38:.1f} A{r*0.72:.1f},{r*0.72:.1f} 0 0,1 {-r*0.2:.1f},{-r*0.7:.1f}" fill="none" stroke="{WHITE}" stroke-width="4" stroke-linecap="round" opacity=".9"/>')
    k = r / 35
    g.append(f'<g transform="scale({k:.2f})">{icon}</g>')
    return f'<g transform="translate({x},{y}) scale({s})">{"".join(g)}</g>'


def controls(states=("idle", "idle", "idle")):
    return (button(1180, 830, 35, CYAN, "#9AEBFF", icon_repeat(), states[0]) +
            button(1290, 830, 35, YELLOW, "#FFF08A", icon_slower(), states[1]) +
            button(1385, 836, 22, VIOLET, "#D4B6FF", icon_gear(1.45), states[2]))


# ---------- labels ----------
def label(x, y, word, color, size=34, tail=True):
    w = len(word) * size * 0.56 + 34
    h = size + 20
    g = []
    g.append(f'<rect x="{-w/2:.1f}" y="{-h/2:.1f}" width="{w:.1f}" height="{h}" rx="{h/2}" fill="{color}" fill-opacity=".14" stroke="{WHITE}" stroke-width="4.5"/>')
    g.append(f'<rect x="{-w/2+5:.1f}" y="{-h/2+5:.1f}" width="{w-10:.1f}" height="{h-10}" rx="{h/2-5}" fill="none" stroke="{color}" stroke-width="4"/>')
    if tail:
        g.append(f'<path d="M-9,{h/2-1} L0,{h/2+13} L9,{h/2-1}" fill="{color}" fill-opacity=".14" stroke="{WHITE}" stroke-width="4.5" stroke-linejoin="round"/>')
        g.append(f'')
    g.append(f'<text x="0" y="{size*0.36:.1f}" text-anchor="middle" font-size="{size}" font-weight="700" fill="{WHITE}" stroke="{color}" stroke-width="4" paint-order="stroke" stroke-linejoin="round" letter-spacing="1">{word}</text>')
    return f'<g transform="translate({x},{y})">{"".join(g)}</g>'


def sparkle(x, y, scale=1.0):
    g = []
    g.append(f'<circle cx="0" cy="-20" r="40" fill="{YELLOW}" opacity=".18" filter="url(#softBig)"/>')
    for a in range(0, 360, 30):
        rad = math.radians(a)
        g.append(f'<line x1="{44*math.cos(rad):.1f}" y1="{40*math.sin(rad):.1f}" x2="{60*math.cos(rad):.1f}" y2="{54*math.sin(rad):.1f}" stroke="{[YELLOW, CYAN, PINK][a//30 % 3]}" stroke-width="5" stroke-linecap="round"/>')
    g.append(f'<g class="twinkle">{star4(-48, -38, 17, YELLOW, 0, 3.5)}</g>')
    g.append(f'<g class="twinkle">{star4(52, -30, 13, CYAN, 15, 3)}</g>')
    g.append(star4(64, 22, 9, PINK, -10, 3))
    g.append(star4(-66, 16, 10, LIME, 20, 3))
    g.append(f'<g class="twinkle">{star4(6, -72, 12, WHITE, 0, 0)}</g>')
    for (cx, cy, c, r) in ((-24, -62, PINK, 4), (30, -60, LIME, 4.5), (78, -8, YELLOW, 4), (-82, -14, CYAN, 4), (-40, 36, YELLOW, 3.5), (44, 40, CYAN, 3.5)):
        g.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}" stroke="{WHITE}" stroke-width="2"/>')
    # confetti strips
    for (cx, cy, rot, c) in ((-14, -86, 30, LIME), (70, -54, -40, PINK), (-74, -52, 60, CYAN)):
        g.append(f'<rect x="{cx-7}" y="{cy-3}" width="14" height="6" rx="3" fill="{c}" transform="rotate({rot} {cx} {cy})"/>')
    return f'<g transform="translate({x},{y}) scale({scale})">{"".join(g)}</g>'


# ---------- language panel ----------
def lang_btn(x, y, text, color, state="idle", current=False):
    w, h = 172, 86
    s = 1.07 if state == "aimed" else 1
    g = []
    if state == "aimed":
        g.append(f'<rect x="{-w/2-14}" y="{-h/2-14}" width="{w+28}" height="{h+28}" rx="{h/2+14}" fill="{YELLOW}" opacity=".18" filter="url(#soft)"/>')
        g.append(f'<rect x="{-w/2-10}" y="{-h/2-10}" width="{w+20}" height="{h+20}" rx="{h/2+10}" fill="none" stroke="{YELLOW}" stroke-width="6"/>')
    lift = 10 if state == "aimed" else 6
    g.append(f'<rect x="{-w/2}" y="{-h/2+lift}" width="{w}" height="{h}" rx="{h/2}" fill="{color}" fill-opacity=".12" stroke="{WHITE}" stroke-width="4"/>')
    op = .22 if current else (.18 if state == "aimed" else .07)
    g.append(f'<rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="{h/2}" fill="{color}" fill-opacity="{op}" stroke="{WHITE}" stroke-width="4.5"/>')
    g.append(f'<path d="M{-w/2+22},{-h/2+16} Q{-w/2+34},{-h/2+9} {-w/2+52},{-h/2+9}" fill="none" stroke="{WHITE}" stroke-width="4" stroke-linecap="round" opacity=".9"/>')
    fs = 25 if len(text) > 9 else 29
    g.append(f'<text x="0" y="{fs*0.36:.1f}" text-anchor="middle" font-size="{fs}" font-weight="700" fill="{WHITE}" stroke="{color}" stroke-width="4" paint-order="stroke" stroke-linejoin="round">{text}</text>')
    if current:
        g.append(f'<g transform="translate({w/2-8},{-h/2+6})"><circle r="17" fill="{PINK}" stroke="{WHITE}" stroke-width="4"/><path d="M-7,0 L-2,6 L8,-6" fill="none" stroke="{WHITE}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g>')
    if state == "aimed":
        # hand-aim pip: where the fingertip ray lands
        g.append(f'<g transform="translate({w/2-20},{h/2-4})"><circle r="13" fill="none" stroke="{WHITE}" stroke-width="4"/><circle r="5" fill="{WHITE}"/></g>')
    return f'<g transform="translate({x},{y}) scale({s})">{"".join(g)}</g>'


def lang_panel(cx=1300, cy=610):
    g = []
    W, H = 400, 236
    g.append(f'<rect x="{cx-W/2}" y="{cy-H/2}" width="{W}" height="{H}" rx="34" fill="{WHITE}" fill-opacity=".07" stroke="{WHITE}" stroke-width="3.5" stroke-dasharray="1 11" stroke-linecap="round"/>')
    # dotted lead to the gear
    for i, yy in enumerate((cy + H/2 + 22, cy + H/2 + 46, cy + H/2 + 68)):
        g.append(f'<circle cx="{1385}" cy="{yy}" r="{5 - i}" fill="{VIOLET}" stroke="{WHITE}" stroke-width="2"/>')
    g.append(lang_btn(cx - 92, cy - 52, "English", YELLOW, current=True))
    g.append(lang_btn(cx + 92, cy - 52, "Slovenščina", CYAN, state="aimed"))
    g.append(lang_btn(cx - 92, cy + 52, "Português", LIME))
    g.append(lang_btn(cx + 92, cy + 52, "Deutsch", PINK))
    return "".join(g)


# ---------- pages ----------
def page(title, svg_inner):
    return f"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title>
{FONT_LINK}
<style>{CSS}</style></head><body><div class="frame"><img class="room" src="../../shared/backdrop.svg" alt=""><div class="lens">
<svg viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">{defs()}{svg_inner}</svg>
</div></div>{FIT}</body></html>"""


def table_objects(skip_apple=False, apple_glow=False):
    s = ""
    s += cup(670, 640) + bowl(1160, 640) + plate(980, 670) + spoon(800, 735)
    if not skip_apple:
        s += apple(520, 690, glow=apple_glow)
    return s


def write(name, html):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(html)


write("start.html", page("Sticker Pop: start", table_objects() + dot(300, 815, "speaking") + controls()))

write("hint.html", page("Sticker Pop: hint", table_objects(apple_glow=True) + label(520, 608, "apple", RED) + label(980, 600, "plate", VIOLET) + dot(300, 815, "idle") + controls()))

write("reward.html", page("Sticker Pop: reward",
      cup(670, 640) + bowl(1160, 640) + plate(980, 670) + spoon(800, 735) + apple(984, 652) + sparkle(984, 640) + dot(300, 815, "praise") + controls()))

write("language.html", page("Sticker Pop: language", table_objects() + dot(300, 815, "idle") + controls(("idle", "idle", "pressed")) + lang_panel()))


# ---------- objects sheet ----------
def cell(w, h, inner, grey=False, cap=""):
    bg = "background:#808080" if grey else "background:transparent"
    return f"""<figure class="cell" style="width:{w}px"><div class="stage" style="height:{h}px;{bg}"><svg class="add" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{defs()}{inner}</svg></div><figcaption>{cap}</figcaption></figure>"""


def sheet():
    rows = []
    objs = [("apple", lambda: apple(80, 80), 160, 160), ("cup", lambda: cup(80, 80), 160, 160),
            ("spoon", lambda: spoon(90, 80), 180, 160), ("plate", lambda: plate(110, 80), 220, 160),
            ("bowl", lambda: bowl(90, 80), 180, 160)]
    rows.append("<h2>Objects <span>flat colour · white die-cut line · cream sticker margin · one cel-shade band</span></h2><div class='row'>" +
                "".join(cell(w, h, f(), cap=n) for n, f, w, h in objs) + "</div>")
    rows.append("<h2>Same objects, additive over mid-grey <span>plus-lighter: what the glasses do to them</span></h2><div class='row'>" +
                "".join(cell(w, h, f(), grey=True, cap=n + " (additive)") for n, f, w, h in objs) + "</div>")
    rows.append("<h2>Tutor dot <span>idle · speaking · praise</span></h2><div class='row'>" +
                cell(200, 180, dot(100, 100, "idle"), cap="idle") + cell(200, 180, dot(100, 100, "speaking"), cap="speaking (rings pulse)") +
                cell(200, 180, dot(100, 110, "praise"), cap="praise (burst + heart)") +
                cell(200, 180, dot(100, 100, "idle"), grey=True, cap="idle (additive)") + cell(200, 180, dot(100, 100, "speaking"), grey=True, cap="speaking (additive)") +
                cell(200, 180, dot(100, 110, "praise"), grey=True, cap="praise (additive)") + "</div>")
    btns = ""
    for st in ("idle", "aimed", "pressed"):
        inner = (button(70, 80, 35, CYAN, "#9AEBFF", icon_repeat(), st) + button(175, 80, 35, YELLOW, "#FFF08A", icon_slower(), st) +
                 button(258, 86, 22, VIOLET, "#D4B6FF", icon_gear(1.45), st))
        btns += cell(320, 160, inner, cap=f"Repeat · Slower · gear: {st}")
    btns += cell(320, 160, button(70, 80, 35, CYAN, "#9AEBFF", icon_repeat(), "idle") + button(175, 80, 35, YELLOW, "#FFF08A", icon_slower(), "aimed") + button(258, 86, 22, VIOLET, "#D4B6FF", icon_gear(1.45), "pressed"), grey=True, cap="idle / aimed / pressed (additive)")
    rows.append("<h2>Control buttons <span>vinyl pucks: aimed lifts + yellow halo, pressed sinks + inner ring</span></h2><div class='row'>" + btns + "</div>")
    rows.append("<h2>Hint label, glow, sparkle <span>sticker lettering · pop halo · confetti burst</span></h2><div class='row'>" +
                cell(220, 200, label(110, 70, "apple", RED) + label(110, 150, "jabolko", RED, tail=False), cap="hint label (EN / SL)") +
                cell(220, 200, label(110, 70, "apple", RED) + label(110, 150, "plate", VIOLET, tail=False), grey=True, cap="hint label (additive)") +
                cell(240, 200, apple(120, 105, glow=True), cap="glow (hint step 3)") +
                cell(240, 200, apple(120, 105, glow=True), grey=True, cap="glow (additive)") +
                cell(240, 200, sparkle(120, 110, .95), grey=True, cap="sparkle (additive)") + "</div>")
    rows.append("<h2>Language panel buttons</h2><div class='row'>" +
                cell(420, 130, lang_btn(110, 60, "English", YELLOW, current=True) + lang_btn(305, 60, "Slovenščina", CYAN, state="aimed"), cap="current · aimed") +
                cell(420, 130, lang_btn(110, 60, "Português", LIME) + lang_btn(305, 60, "Deutsch", PINK), cap="idle") +
                cell(420, 130, lang_btn(110, 60, "English", YELLOW, current=True) + lang_btn(305, 60, "Slovenščina", CYAN, state="aimed"), grey=True, cap="additive") + "</div>")
    sw = [(PINK, "tutor dot, Deutsch"), (RED, "apple"), (CYAN, "cup, Repeat"), (YELLOW, "spoon, Slower, hint glow, aim halo"),
          (LIME, "bowl, Português"), (VIOLET, "plate, gear"), (ORANGE, "accents"), (CREAM, "sticker margin"), (WHITE, "die-cut outline, text")]
    rows.append("<h2>Palette</h2><div class='row sw'>" + "".join(f"<div><i style='background:{c}'></i><b>{c}</b><small>{u}</small></div>" for c, u in sw) + "</div>")
    rows.append("""<h2>Type <span>Fredoka, one family. Lens text: 700, white fill, coloured sticker stroke</span></h2>
<div class='type'><p style='font-size:88px;font-weight:700'>Naredim!</p>
<p style='font-size:44px;font-weight:700'><span class='stk' style='--c:#FF2440'>apple</span> <span class='stk' style='--c:#A15CFF'>plate</span> <span class='stk' style='--c:#19D3FF'>Slovenščina</span> <span class='stk' style='--c:#6BFF3B'>Português</span></p>
<p style='font-size:22px;font-weight:600'>Fredoka 600 · Aa Bb Čč Šš Žž Ãã Çç Ää Öö Üü ß · 0123456789</p>
<p style='font-size:18px;font-weight:500;opacity:.8'>Fredoka 500 for small notes (rarely used in the lens; orders are spoken).</p></div>""")
    css = """html,body{margin:0;background:#17142E;color:#fff;font-family:'Fredoka',sans-serif}
.wrap{width:1520px;margin:0 auto;padding:28px 40px 60px}
h1{font-size:46px;font-weight:700;margin:0 0 4px}h1 small{font-size:20px;font-weight:500;opacity:.75;margin-left:12px}
h2{font-size:24px;font-weight:700;margin:30px 0 10px}h2 span{font-weight:500;font-size:16px;opacity:.7;margin-left:10px}
.row{display:flex;flex-wrap:wrap;gap:16px}
.cell{margin:0}.stage{border-radius:18px;border:2px dashed rgba(255,255,255,.18);overflow:hidden;position:relative}
.stage .add{display:block;mix-blend-mode:plus-lighter}
.cell figcaption{font-size:14px;opacity:.7;margin-top:6px}
text{font-family:'Fredoka',sans-serif}
.sw div{width:150px}.sw i{display:block;height:62px;border-radius:16px;border:4px solid #fff}.sw b{display:block;margin-top:6px}.sw small{opacity:.7}
.type p{margin:6px 0}.stk{color:#fff;-webkit-text-stroke:10px var(--c);paint-order:stroke fill}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 1.2s ease-out infinite}.pulse.d2{animation-delay:.4s}.pulse.d3{animation-delay:.8s}
@keyframes pulse{0%{transform:scale(.9);opacity:1}100%{transform:scale(1.12);opacity:.55}}
.twinkle{transform-box:fill-box;transform-origin:center;animation:tw .9s ease-in-out infinite alternate}@keyframes tw{from{transform:scale(1)}to{transform:scale(1.15) rotate(12deg)}}
.bob{transform-box:fill-box;transform-origin:center bottom;animation:bob 1.6s ease-in-out infinite}@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
"""
    return f"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sticker Pop: objects</title>
{FONT_LINK}<style>{css}</style></head><body><div class="wrap"><h1>Sticker Pop <small>style sheet · key: pop</small></h1>{''.join(rows)}</div></body></html>"""


write("objects.html", sheet())


# ---------- logo: hand-built rounded mono-stroke letters (no font needed) ----------
def logo():
    letters = [
        (PINK, "M40,150 V62 L100,150 V62", []),
        (YELLOW, "M196,94 V150 M196,122 A28,28 0 1,1 196,121.9", []),
        (CYAN, "M240,150 V94 M240,124 Q240,94 272,94", []),
        (LIME, "M302,122 H358 A28,28 0 1,0 350,142", []),
        (VIOLET, "M454,58 V150 M454,122 A28,28 0 1,1 454,121.9", []),
        (ORANGE, "M496,96 V150", [(496, 66, 12)]),
        (PINK, "M540,150 V94 M540,112 Q540,94 560,94 Q580,94 580,112 V150 M580,112 Q580,94 600,94 Q620,94 620,112 V150", []),
    ]
    under, mid, top = [], [], []
    for c, d, dots in letters:
        under.append(f'<path d="{d}" stroke="{CREAM}" stroke-opacity=".35" stroke-width="54"/>')
        mid.append(f'<path d="{d}" stroke="{WHITE}" stroke-width="36"/>')
        top.append(f'<path d="{d}" stroke="{c}" stroke-width="24"/>')
        for (x, y, r) in dots:
            under.append(f'<circle cx="{x}" cy="{y}" r="{r+15}" fill="{CREAM}" fill-opacity=".35"/>')
            mid.append(f'<circle cx="{x}" cy="{y}" r="{r+6}" fill="{WHITE}"/>')
            top.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{PINK}"/><path d="M{x-6},{y-3} Q{x-4},{y-8} {x+1},{y-8}" fill="none" stroke="{WHITE}" stroke-width="3" stroke-linecap="round"/>')
    shine = f'<path d="M32,84 V70" stroke="{WHITE}" stroke-width="5" stroke-linecap="round"/>'
    spark = star4(652, 74, 22, YELLOW, 0, 5)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 690 200" width="690" height="200">
<title>Naredim</title>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">{''.join(under)}{''.join(mid)}{''.join(top)}</g>
{spark}
</svg>
"""


write("logo.svg", logo())
print("ok")
