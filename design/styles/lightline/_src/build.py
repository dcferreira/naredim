#!/usr/bin/env python3
"""Generates the Light-line ("Drawn in Light") mockups. Run: python3 -I build.py"""
import math, os

OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600&display=swap"

# Palette: one pale, luminous colour per object.
C = {
    "apple": "#FF8670",   # coral rose
    "cup":   "#86C8FF",   # sky
    "spoon": "#E9F0FF",   # moon silver
    "plate": "#9EF0C8",   # sage mint
    "bowl":  "#BFA2FF",   # lilac
    "ui":    "#FFF4E4",   # warm white (rings, text)
    "dot":   "#FFFBF2",   # tutor core
    "gold":  "#FFD27A",   # hint glow, praise, sparkle
}
SW = 2.6  # the one stroke weight

DEFS = f"""
<defs>
  <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="2.4" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="lite" x="-60%" y="-60%" width="220%" height="220%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="1.3" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="wide" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="16"/></filter>
  <radialGradient id="dotcore"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="{C['dot']}"/><stop offset="1" stop-color="#FFE7B8"/></radialGradient>
  <radialGradient id="dothalo"><stop offset="0" stop-color="#FFF1D2" stop-opacity=".9"/><stop offset=".35" stop-color="#FFE2A8" stop-opacity=".45"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
  <radialGradient id="praisehalo"><stop offset="0" stop-color="#FFF0C8" stop-opacity="1"/><stop offset=".4" stop-color="#FFD27A" stop-opacity=".55"/><stop offset="1" stop-color="#FFB85C" stop-opacity="0"/></radialGradient>
  <radialGradient id="goldhalo"><stop offset="0" stop-color="#FFD27A" stop-opacity=".75"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
</defs>"""


def g(content, x=0, y=0, extra="", cls=""):
    c = f' class="{cls}"' if cls else ""
    return f'<g transform="translate({x},{y}){(" " + extra) if extra else ""}"{c}>{content}</g>'


def stroke(col, w=SW, op=1):
    return f'fill="none" stroke="{col}" stroke-width="{w}" stroke-opacity="{op}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"'


def ground(col, rx, ry, cy, op=.35):
    """Faint light ring on the table: grounding without a shadow."""
    return (f'<ellipse cx="0" cy="{cy}" rx="{rx}" ry="{ry}" {stroke(col, 1.4, op)}/>'
            f'<ellipse cx="0" cy="{cy}" rx="{rx*0.8}" ry="{ry*0.8}" fill="{col}" opacity="{op*0.25}" filter="url(#soft)"/>')


# ---------- objects (centred on their layout point) ----------

def apple(glow=False, fill=.10):
    col = C["apple"]
    body = ("M0,-17 C8,-24 24,-20 25,-4 C26,12 14,26 4,24 C2,23 -2,23 -4,24 "
            "C-14,26 -26,12 -25,-4 C-24,-20 -8,-24 0,-17 Z")
    out = ""
    if glow:
        out += f'<ellipse cx="0" cy="0" rx="56" ry="52" fill="url(#goldhalo)" opacity=".6"/>'
        out += f'<path d="{body}" fill="none" stroke="{C["gold"]}" stroke-width="10" opacity=".7" filter="url(#soft)"/>'
        out += f'<path d="{body}" transform="scale(1.32)" {stroke(C["gold"], 1.6, .8)}/>'
        fill = .16
    out += ground(col, 20, 5.5, 26)
    out += f'<g filter="url(#glow)">'
    out += f'<path d="{body}" fill="{col}" fill-opacity="{fill}" {stroke(col)}/>'
    out += f'<path d="M0,-17 C0,-22 1,-26 3,-30" {stroke(col)}/>'
    out += f'<path d="M3,-25 C8,-31 15,-30 18,-27 C13,-22 7,-22 3,-25 Z" fill="{col}" fill-opacity=".2" {stroke(col, 2)}/>'
    out += f'<path d="M-16,-6 C-16,-12 -12,-15 -8,-16" {stroke("#FFFFFF", 2, .7)}/>'
    out += '</g>'
    return out


def cup():
    col = C["cup"]
    body = "M-22,-24 L-18,24 A18,6 0 0 0 18,24 L22,-24 A22,7 0 0 1 -22,-24 Z"
    out = ground(col, 24, 6.5, 26)
    out += '<g filter="url(#glow)">'
    out += f'<path d="{body}" fill="{col}" fill-opacity=".09" stroke="none"/>'
    out += f'<ellipse cx="0" cy="-24" rx="22" ry="7" {stroke(col)}/>'
    out += f'<path d="M-22,-24 L-18,24 A18,6 0 0 0 18,24 L22,-24" {stroke(col)}/>'
    out += f'<path d="M21.2,-14 C35,-15 36,9 19,9" {stroke(col)}/>'
    out += f'<path d="M-14,-12 L-11.5,14" {stroke("#FFFFFF", 1.8, .55)}/>'
    out += '</g>'
    return out


def spoon():
    col = C["spoon"]
    inner = (f'<ellipse cx="-38" cy="0" rx="17" ry="10.5" fill="{col}" fill-opacity=".1" {stroke(col)}/>'
             f'<path d="M-46,-3 C-42,-7 -36,-7 -32,-5" {stroke("#FFFFFF", 1.8, .6)}/>'
             f'<path d="M-21,-2 C0,-3 30,-4.5 52,-4.5 A4.5,4.5 0 0 1 52,4.5 C30,4.5 0,3 -21,2" fill="{col}" fill-opacity=".1" {stroke(col)}/>')
    out = f'<g transform="scale(1,0.62) rotate(-32)"><ellipse cx="0" cy="6" rx="58" ry="10" fill="{col}" opacity=".08" filter="url(#soft)"/></g>'
    out += f'<g filter="url(#glow)"><g transform="scale(1,0.62) rotate(-32)">{inner}</g></g>'
    return out


def plate(label_glow=False):
    col = C["plate"]
    out = f'<ellipse cx="0" cy="4" rx="90" ry="34" fill="{col}" opacity=".08" filter="url(#soft)"/>'
    out += '<g filter="url(#glow)">'
    out += f'<ellipse cx="0" cy="0" rx="82" ry="30" fill="{col}" fill-opacity=".07" {stroke(col)}/>'
    out += f'<path d="M-82,0 L-81,4 A81,30 0 0 0 81,4 L82,0" {stroke(col, 1.8, .7)}/>'
    out += f'<ellipse cx="0" cy="1.5" rx="58" ry="20" {stroke(col, 1.8, .75)}/>'
    out += f'<path d="M-50,-9 A58,20 0 0 1 -20,-18" {stroke("#FFFFFF", 1.8, .55)}/>'
    out += '</g>'
    return out


def bowl():
    col = C["bowl"]
    body = "M-47,-15 C-46,20 -24,32 0,32 C24,32 46,20 47,-15 A47,15 0 0 1 -47,-15 Z"
    out = ground(col, 30, 7, 35)
    out += '<g filter="url(#glow)">'
    out += f'<path d="{body}" fill="{col}" fill-opacity=".09" stroke="none"/>'
    out += f'<ellipse cx="0" cy="-15" rx="47" ry="15" {stroke(col)}/>'
    out += f'<ellipse cx="0" cy="-14" rx="41" ry="12" {stroke(col, 1.6, .5)}/>'
    out += f'<path d="M-47,-15 C-46,20 -24,32 0,32 C24,32 46,20 47,-15" {stroke(col)}/>'
    out += f'<path d="M-15,31 L-14,35 A14,4 0 0 0 14,35 L15,31" {stroke(col, 2)}/>'
    out += f'<path d="M-36,0 C-33,10 -26,17 -17,21" {stroke("#FFFFFF", 1.8, .55)}/>'
    out += '</g>'
    return out


# ---------- tutor dot ----------

def dot(state="idle"):
    out = ""
    if state == "praise":
        out += '<circle r="58" fill="url(#praisehalo)"/>'
        out += f'<ellipse cx="0" cy="6" rx="46" ry="16" {stroke(C["gold"], 2, .75)} filter="url(#glow)"/>'
        out += f'<ellipse cx="0" cy="6" rx="74" ry="26" {stroke(C["gold"], 1.4, .35)}/>'
        # three motes rising: the "well done" gesture
        for (mx, my, r, o) in [(-12, -34, 3.2, .95), (10, -50, 2.6, .8), (-2, -68, 2, .6)]:
            out += f'<circle cx="{mx}" cy="{my}" r="{r*2.4}" fill="url(#goldhalo)"/><circle cx="{mx}" cy="{my}" r="{r}" fill="#FFF6DE" opacity="{o}"/>'
        out += '<circle r="15" fill="#FFF0C8" filter="url(#glow)"/><circle r="11" fill="#FFFFFF"/>'
        return out
    if state == "speaking":
        for rx, op, w in [(30, .85, 2.2), (47, .55, 1.8), (66, .3, 1.4), (86, .14, 1.2)]:
            out += f'<ellipse cx="0" cy="5" rx="{rx}" ry="{rx*0.36:.1f}" {stroke(C["ui"], w, op)}/>'
        out += '<circle r="46" fill="url(#dothalo)"/>'
        out += '<circle r="15" fill="url(#dotcore)" filter="url(#glow)" class="pulse"/>'
        return out
    out += f'<ellipse cx="0" cy="5" rx="24" ry="8.5" {stroke(C["ui"], 1.4, .35)}/>'
    out += '<circle r="30" fill="url(#dothalo)" opacity=".75"/>'
    out += '<circle r="13" fill="url(#dotcore)" filter="url(#glow)"/>'
    return out


# ---------- line icons ----------

def icon_repeat(col):
    r = 13
    a0, a1 = math.radians(-60), math.radians(225)
    p0 = (r * math.cos(a0), r * math.sin(a0))
    p1 = (r * math.cos(a1), r * math.sin(a1))
    # arrow at p0 pointing in the direction of travel (counter-clockwise end)
    d = f"M{p1[0]:.2f},{p1[1]:.2f} A{r},{r} 0 1 0 {p0[0]:.2f},{p0[1]:.2f}"
    # tangent at p0 for counter-clockwise travel in screen coords
    tx, ty = math.sin(a0), -math.cos(a0)
    nx, ny = -ty, tx
    tip = (p0[0] + tx * 1, p0[1] + ty * 1)
    b1 = (tip[0] - tx * 7 + nx * 5.5, tip[1] - ty * 7 + ny * 5.5)
    b2 = (tip[0] - tx * 7 - nx * 5.5, tip[1] - ty * 7 - ny * 5.5)
    head = f"M{b1[0]:.2f},{b1[1]:.2f} L{tip[0]:.2f},{tip[1]:.2f} L{b2[0]:.2f},{b2[1]:.2f}"
    return f'<path d="{d}" {stroke(col)}/><path d="{head}" {stroke(col)}/>'


def icon_slower(col):
    # a calm line snail: spiral shell + one body line
    pts = []
    cx, cy = 2, -3
    for i in range(0, 200):
        t = i / 199 * 2.3 * 2 * math.pi
        rr = 1.2 + 8.3 * (t / (2.3 * 2 * math.pi))
        pts.append((cx + rr * math.cos(t + math.pi / 2), cy + rr * math.sin(t + math.pi / 2)))
    spiral = "M" + " L".join(f"{x:.2f},{y:.2f}" for x, y in pts)
    body = "M-16,8.5 L11,8.5 C15.5,8.5 16.5,4 15.5,0"
    ant = "M14.5,0 L12.5,-7 M16,0.5 L19.5,-5.5"
    return f'<path d="{spiral}" {stroke(col, 2.2)}/><path d="{body}" {stroke(col)}/><path d="{ant}" {stroke(col, 2)}/>'


def icon_gear(col):
    n, ro, ri = 8, 11, 8
    pts = []
    for k in range(n):
        base = 2 * math.pi * k / n
        for da, r in [(-0.2, ri), (-0.12, ro), (0.12, ro), (0.2, ri)]:
            a = base + da
            pts.append((r * math.cos(a), r * math.sin(a)))
    d = "M" + " L".join(f"{x:.2f},{y:.2f}" for x, y in pts) + " Z"
    return f'<path d="{d}" {stroke(col, 2.1)}/><circle r="3.6" {stroke(col, 2.1)}/>'


def button(kind, state="idle", r=None):
    col = C["ui"]
    r = r or (22 if kind == "gear" else 35)
    icon = {"repeat": icon_repeat, "slower": icon_slower, "gear": icon_gear}[kind](col)
    s = 1 if kind != "gear" else 1.0
    out = ""
    if state == "idle":
        out += f'<circle r="{r}" fill="{col}" fill-opacity=".05" {stroke(col, 2.2, .85)}/>'
        inner = f'<g filter="url(#lite)" opacity=".95">{icon}</g>'
    elif state == "aimed":
        out += f'<circle r="{r+12}" fill="url(#dothalo)" opacity=".28"/>'
        out += f'<circle r="{r+7}" {stroke(col, 1.4, .45)}/>'
        out += f'<circle r="{r}" fill="{col}" fill-opacity=".14" {stroke(col, 3, 1)} filter="url(#glow)"/>'
        inner = f'<g filter="url(#lite)">{icon}</g>'
    else:  # pressed
        r2 = r * 0.92
        out += f'<circle r="{r+16}" fill="url(#praisehalo)" opacity=".3"/>'
        out += f'<circle r="{r2}" fill="{C["gold"]}" fill-opacity=".18" {stroke("#FFFFFF", 3, 1)} filter="url(#glow)"/>'
        inner = f'<g filter="url(#lite)" transform="scale(.92)">{icon}</g>'
    if kind == "gear":
        inner = f'<g transform="scale(1.15)">{inner}</g>'
    else:
        inner = f'<g transform="scale(1.3)">{inner}</g>'
    return out + inner


def controls(rep="idle", slo="idle", gear="idle"):
    return (g(button("repeat", rep), 1180, 835) + g(button("slower", slo), 1290, 835)
            + g(button("gear", gear), 1385, 840))


# ---------- labels, sparkle ----------

def label(text, x, y, col, tick_to=None, size=30):
    out = f'<g filter="url(#lite)"><text x="{x}" y="{y}" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="500" font-size="{size}" letter-spacing="0.5" fill="{col}">{text}</text></g>'
    if tick_to:
        out += f'<path d="M{x},{y+10} L{x},{tick_to}" {stroke(col, 1.6, .7)}/>'
        out += f'<circle cx="{x}" cy="{tick_to}" r="2.4" fill="{col}"/>'
    return out


def star(x, y, s, col="#FFFFFF", op=1):
    d = f"M0,{-s} C{s*.12},{-s*.12} {s*.12},{-s*.12} {s},0 C{s*.12},{s*.12} {s*.12},{s*.12} 0,{s} C{-s*.12},{s*.12} {-s*.12},{s*.12} {-s},0 C{-s*.12},{-s*.12} {-s*.12},{-s*.12} 0,{-s} Z"
    return (f'<g transform="translate({x},{y})" opacity="{op}"><circle r="{s*1.3}" fill="url(#goldhalo)"/>'
            f'<path d="{d}" fill="{col}" filter="url(#glow)"/></g>')


def sparkle(cx, cy):
    out = f'<ellipse cx="{cx}" cy="{cy+22}" rx="70" ry="24" {stroke(C["gold"], 2, .8)} filter="url(#glow)"/>'
    out += f'<ellipse cx="{cx}" cy="{cy+22}" rx="96" ry="33" {stroke(C["gold"], 1.2, .35)}/>'
    for (dx, dy, s, col, op) in [(-36, -30, 13, "#FFFFFF", 1), (34, -38, 9, "#FFF1CC", .95),
                                 (44, -6, 6, "#FFFFFF", .9), (-46, 2, 5, "#FFE6A8", .8),
                                 (6, -58, 7, "#FFFFFF", .85), (-14, -46, 3.5, "#FFF6DE", .8),
                                 (22, -62, 3, "#FFF6DE", .7), (58, -26, 3.5, "#FFE6A8", .7)]:
        out += star(cx + dx, cy + dy, s, col, op)
    return out


# ---------- page shells ----------

def scene_page(title, lens_svg):
    return f"""<!doctype html><html><head><meta charset="utf-8"><title>{title}</title>
<link rel="stylesheet" href="{FONT}">
<style>html,body{{margin:0;background:#000}}
.frame{{position:relative;width:1600px;height:900px;overflow:hidden;transform-origin:0 0}}
.frame>img.room{{position:absolute;inset:0;width:100%;height:100%}}
.lens{{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}}
.lens svg{{position:absolute;inset:0}}
@keyframes pulse{{0%,100%{{opacity:1}}50%{{opacity:.8}}}}
.pulse{{animation:pulse 1.6s ease-in-out infinite}}
</style></head><body><div class="frame"><img class="room" src="../../shared/backdrop.svg" alt=""><div class="lens">
<svg viewBox="0 0 1600 900" width="1600" height="900" xmlns="http://www.w3.org/2000/svg">{DEFS}
{lens_svg}
</svg></div></div>
<script>const f=document.querySelector('.frame');const fit=()=>{{const s=Math.min(innerWidth/1600,innerHeight/900);f.style.transform=`scale(${{s}})`}};addEventListener('resize',fit);fit();</script></body></html>"""


def table_objects(skip_apple=False, apple_glow=False, dim_bowl=False):
    s = ""
    if not skip_apple:
        s += g(apple(glow=apple_glow), 520, 690)
    s += g(cup(), 670, 640) + g(spoon(), 800, 735) + g(plate(), 980, 670)
    s += f'<g opacity="{.22 if dim_bowl else 1}">' + g(bowl(), 1160, 640) + '</g>'
    return s


def write(name, text):
    with open(os.path.join(OUT, name), "w") as fh:
        fh.write(text)


# start
write("start.html", scene_page("Naredim · start", table_objects() + g(dot("speaking"), 300, 815) + controls()))

# hint: steps 2 + 3 on "Put the apple on the plate"; dot replays slowly, Slower lit
hint = (table_objects(apple_glow=True)
        + label("apple", 520, 622, "#FFE4DC", tick_to=652, size=32)
        + label("plate", 980, 612, "#E4FFF1", tick_to=636, size=28)
        + g(dot("speaking"), 300, 815) + controls())
write("hint.html", scene_page("Naredim · hint", hint))

# reward: apple on the plate, sparkle, dot praise
rew = (table_objects(skip_apple=True) + g(apple(), 980, 650) + sparkle(980, 650)
       + g(dot("praise"), 300, 815) + controls())
write("reward.html", scene_page("Naredim · reward", rew))


# language panel
def lang_panel():
    x0, y0, w, h = 1120, 500, 360, 220
    col = C["ui"]
    out = f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="28" fill="{col}" fill-opacity=".04" {stroke(col, 1.4, .45)}/>'
    # a light thread from the gear up to the panel
    out += f'<path d="M1385,815 L1385,{y0+h+6}" {stroke(col, 1.4, .5)} stroke-dasharray="1 7"/>'
    out += f'<circle cx="1385" cy="{y0+h}" r="3" fill="{col}"/>'
    langs = [("English", "current"), ("Slovenščina", "aimed"), ("Português", "idle"), ("Deutsch", "idle")]
    bw, bh, gap = 158, 86, 12
    for i, (name, st) in enumerate(langs):
        cx = x0 + 16 + (i % 2) * (bw + gap)
        cy = y0 + 18 + (i // 2) * (bh + gap)
        mx, my = cx + bw / 2, cy + bh / 2
        if st == "current":
            out += f'<rect x="{cx}" y="{cy}" width="{bw}" height="{bh}" rx="{bh/2}" fill="{C["gold"]}" fill-opacity=".05" {stroke(C["gold"], 2.6, 1)} filter="url(#lite)"/>'
            out += f'<circle cx="{cx+24}" cy="{my}" r="5" fill="{C["gold"]}" filter="url(#glow)"/>'
            tx = mx + 8
        elif st == "aimed":
            out += f'<rect x="{cx-8}" y="{cy-8}" width="{bw+16}" height="{bh+16}" rx="{bh/2+8}" {stroke(col, 1.3, .45)}/>'
            out += f'<rect x="{cx}" y="{cy}" width="{bw}" height="{bh}" rx="{bh/2}" fill="{col}" fill-opacity=".12" {stroke(col, 3, 1)} filter="url(#glow)"/>'
            out += f'<ellipse cx="{mx}" cy="{my}" rx="{bw/2}" ry="{bh/2}" fill="url(#dothalo)" opacity=".35"/>'
            tx = mx
        else:
            out += f'<rect x="{cx}" y="{cy}" width="{bw}" height="{bh}" rx="{bh/2}" {stroke(col, 2.2, .8)}/>'
            tx = mx
        fs = 23 if name == "Slovenščina" else 26
        out += f'<g filter="url(#lite)"><text x="{tx}" y="{my+9}" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="500" font-size="{fs}" fill="{col}">{name}</text></g>'
        if st == "aimed":
            # the hand's aim point
            out += f'<circle cx="{mx+50}" cy="{my+44}" r="7" {stroke("#FFFFFF", 2, .95)} filter="url(#lite)"/><circle cx="{mx+50}" cy="{my+44}" r="2" fill="#FFFFFF"/>'
    return out


write("language.html", scene_page("Naredim · language", table_objects(dim_bowl=True) + g(dot("idle"), 300, 815)
                                  + controls(gear="pressed") + lang_panel()))


# ---------- logo ----------
def wordmark(col="#FFF4E4", w=5):
    s = f'fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
    p = []
    p.append(f'<path d="M0,20 V60 M0,36 A16,16 0 0 1 32,36 V60" {s}/>')                    # n
    p.append(f'<circle cx="66" cy="40" r="20" {s}/><path d="M86,20 V60" {s}/>')              # a
    p.append(f'<path d="M100,20 V60 M100,40 A20,20 0 0 1 120,20" {s}/>')                     # r
    p.append(f'<path d="M132,40 H172 A20,20 0 1 0 166.14,54.14" {s}/>')                     # e
    p.append(f'<circle cx="206" cy="40" r="20" {s}/><path d="M226,0 V60" {s}/>')              # d
    p.append(f'<path d="M242,20 V60" {s}/>')                                                  # i
    p.append(f'<path d="M258,20 V60 M258,32 A12,12 0 0 1 282,32 V60 M282,32 A12,12 0 0 1 306,32 V60" {s}/>')  # m
    return "".join(p)


logo = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 -30 366 112" width="732" height="224">
  <title>Naredim</title>
  <defs>
    <filter id="lg" x="-20%" y="-60%" width="140%" height="220%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <radialGradient id="ld"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".3" stop-color="#FFF1D2"/><stop offset=".6" stop-color="#FFD27A" stop-opacity=".45"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
  </defs>
  <g filter="url(#lg)">{wordmark()}</g>
  <circle cx="242" cy="4" r="16" fill="url(#ld)"/>
  <circle cx="242" cy="4" r="5" fill="#FFFFFF"/>
</svg>
"""
write("logo.svg", logo)


# ---------- objects (style sheet) ----------
def tile(content, w, h, vb, bg, caption, additive=True):
    blend = "mix-blend-mode:plus-lighter;" if additive else ""
    return (f'<figure style="margin:0"><div class="tile" style="width:{w}px;height:{h}px;background:{bg}">'
            f'<svg style="{blend}position:absolute;inset:0" viewBox="{vb}" width="{w}" height="{h}">{DEFS}{content}</svg></div>'
            f'<figcaption>{caption}</figcaption></figure>')


objs = [("apple", apple(), "-60 -60 120 120"), ("cup", cup(), "-60 -60 120 120"),
        ("spoon", spoon(), "-70 -60 140 120"), ("plate", plate(), "-100 -60 200 120"),
        ("bowl", bowl(), "-70 -55 140 120")]

row_black = "".join(tile(o, 200 if n != "plate" else 260, 180, vb, "#000", f"{n}", False) for n, o, vb in objs)
row_grey = "".join(tile(o, 200 if n != "plate" else 260, 180, vb, "#7d7a74", f"{n} · over mid-grey, additive") for n, o, vb in objs)
row_wood = "".join(tile(o, 200 if n != "plate" else 260, 180, vb, "#9c7c58", f"{n} · over table wood, additive") for n, o, vb in objs)
dots = "".join(tile(dot(s), 220, 200, "-100 -95 200 180", "#7d7a74", f"tutor dot · {s}") for s in ["idle", "speaking", "praise"])
btns = ""
for k in ["repeat", "slower", "gear"]:
    for st in ["idle", "aimed", "pressed"]:
        btns += tile(button(k, st), 150, 150, "-60 -60 120 120", "#7d7a74", f"{k} · {st}")
hintt = tile(g(apple(), 0, 30) + label("apple", 0, -40, "#FFE4DC", tick_to=-8, size=32), 220, 220, "-110 -90 220 180", "#7d7a74", "hint label (step 2)")
glowt = tile(g(apple(glow=True), 0, 10), 220, 220, "-110 -100 220 200", "#7d7a74", "hint glow (step 3)")
spk = tile(g(plate(), 0, 30) + g(apple(), 0, 10) + sparkle(0, 10), 300, 220, "-130 -100 260 200", "#7d7a74", "sparkle on a right drop")
lab_bk = tile(label("jabolko", 0, 10, "#FFE4DC", size=32), 220, 220, "-110 -90 220 180", "#9c7c58", "label in Slovene, on wood")
sw = "".join(f'<div class="sw"><span style="background:{v}"></span><b>{k}</b><i>{v}</i></div>' for k, v in C.items())

objects_html = f"""<!doctype html><html><head><meta charset="utf-8"><title>Drawn in Light</title>
<link rel="stylesheet" href="{FONT}">
<style>
:root{{--ink:#EDE7DC;--mute:#9a948a;--bg:#0b0b0c}}
html,body{{margin:0;background:var(--bg);color:var(--ink);font-family:Outfit,sans-serif}}
main{{max-width:1500px;margin:0 auto;padding:48px 32px 80px}}
h1{{font-weight:300;font-size:56px;margin:0 0 4px;letter-spacing:.5px}}
h2{{font-weight:500;font-size:15px;letter-spacing:2.5px;text-transform:uppercase;color:var(--mute);margin:48px 0 16px}}
p.lead{{color:var(--mute);font-size:20px;max-width:900px;line-height:1.45;margin:8px 0 0}}
.row{{display:flex;flex-wrap:wrap;gap:16px}}
.tile{{position:relative;border-radius:14px;overflow:hidden;isolation:isolate}}
figcaption{{font-size:13px;color:var(--mute);margin-top:6px}}
.sw{{display:flex;align-items:center;gap:10px;width:220px;font-size:14px}}
.sw span{{width:36px;height:36px;border-radius:50%;box-shadow:0 0 14px currentColor}}
.sw i{{color:var(--mute);font-style:normal}}
.spec{{display:flex;gap:56px;flex-wrap:wrap;align-items:flex-end}}
.spec div{{text-shadow:0 0 10px rgba(255,236,200,.45)}}
.logo{{background:#000;border-radius:14px;padding:24px;display:inline-block}}
</style></head><body><main>
<h1>Drawn in Light</h1>
<p class="lead">Every object is a single-weight stroke of light (2.6 px at 6 px/cm, about 4 mm) with a 9% fill and a soft bloom. One pale colour per object. The tutor dot is a pure point of light. Buttons are thin rings with line icons. Black is air.</p>
<h2>Objects · on black (what is drawn)</h2><div class="row">{row_black}</div>
<h2>Objects · over mid-grey, plus-lighter</h2><div class="row">{row_grey}</div>
<h2>Objects · over the table wood, plus-lighter</h2><div class="row">{row_wood}</div>
<h2>Tutor dot</h2><div class="row">{dots}</div>
<h2>Controls · idle / aimed / pressed</h2><div class="row">{btns}</div>
<h2>Hint, glow, sparkle</h2><div class="row">{hintt}{glowt}{spk}{lab_bk}</div>
<h2>Colour</h2><div class="row">{sw}</div>
<h2>Type · Outfit (one family)</h2>
<div class="spec">
  <div><div style="font-size:64px;font-weight:300">Aa Šč ãç ß</div><figcaption>Outfit 300 · display, logo companion</figcaption></div>
  <div><div style="font-size:40px;font-weight:500">apple · jabolko · maçã · Apfel</div><figcaption>Outfit 500 · object labels, 30–32 px in lens (~5 cm)</figcaption></div>
  <div><div style="font-size:26px;font-weight:500">English · Slovenščina · Português · Deutsch</div><figcaption>Outfit 500 · language buttons, 24–26 px</figcaption></div>
</div>
<h2>Wordmark</h2><div class="logo"><img src="logo.svg" width="560" alt="Naredim"></div>
</main></body></html>"""
write("objects.html", objects_html)
print("ok")
