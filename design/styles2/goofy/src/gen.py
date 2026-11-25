#!/usr/bin/env python3
"""Generator for the 'goofy' round-2 direction (Breakfast Buddies).
Writes start/hint/reward/language/objects.html and logo.svg into the parent folder.
Run: python3 -I src/gen.py  (from anywhere)"""
import math, os

OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap"

_n = [0]
def uid(p="g"):
    _n[0] += 1
    return f"{p}{_n[0]}"

# ---------------------------------------------------------------- palette
# Authored at mid value, saturated, so the hue survives being added to wood.
C = {
    "apple": dict(shade="#C8123A", mid="#F0321E", light="#FF6E3C", hi="#FFD6A8", rim="#FFA27A"),
    "cup":   dict(shade="#1C48D0", mid="#2E7CF0", light="#5CAAFF", hi="#DDF2FF", rim="#94D4FF"),
    "spoon": dict(shade="#6428D8", mid="#8A5CF0", light="#B28EFF", hi="#EEE2FF", rim="#CDB0FF"),
    "plate": dict(shade="#0E8EA8", mid="#16B4C8", light="#5CE0EA", hi="#E0FBFF", rim="#9AF0F6"),
    "bowl":  dict(shade="#D2186E", mid="#FF4F9A", light="#FF86BC", hi="#FFE2EF", rim="#FFB4D6"),
    "tutor": dict(shade="#F07A00", mid="#FFB000", light="#FFD23C", hi="#FFF6C8", rim="#FFE48A"),
    "repeat":dict(shade="#0A8C8C", mid="#10B4AA", light="#4EDCCC", hi="#D8FFF8", rim="#8CF2E6"),
    "slower":dict(shade="#2A9A2A", mid="#3CC84A", light="#7AE86E", hi="#E6FFD8", rim="#B0F59A"),
    "gear":  dict(shade="#6428D8", mid="#9A6AF0", light="#BE9CFF", hi="#F0E6FF", rim="#D2B8FF"),
}
CREAM = "#FFF6DC"
TEXT = "#FFFBF0"
SUN = "#FFC21A"
SPARK = "#FFE24A"
PINK = "#FF5C9A"
LEAF = dict(mid="#3CC84A", light="#8CF07A")
STEM = "#E08A1E"
HOLE = "#000"          # adds no light: reads as a cut-out on the glasses
BLUSH = "#FF9EC0"

# ---------------------------------------------------------------- helpers
def g(inner, tf=None, cls=None, extra=""):
    a = f' transform="{tf}"' if tf else ""
    c = f' class="{cls}"' if cls else ""
    return f"<g{a}{c}{extra}>{inner}</g>"

def toon(d, col, mid_e, light_e, hi_e, rim_w=5, rim_mask=None, glow=False):
    """3-band toon fill clipped to path d (local coords).
    mid_e/light_e/hi_e: (cx,cy,rx,ry[,rot]). rim_mask: (cx,cy,rx,ry) region where rim is NOT drawn."""
    cid, mid_ = uid("c"), uid("m")
    def ell(e, fill):
        rot = f' transform="rotate({e[4]} {e[0]} {e[1]})"' if len(e) > 4 else ""
        return f'<ellipse cx="{e[0]}" cy="{e[1]}" rx="{e[2]}" ry="{e[3]}" fill="{fill}"{rot}/>'
    s = f'<clipPath id="{cid}"><path d="{d}"/></clipPath>'
    rm = rim_mask or (mid_e[0] - 6, mid_e[1] - 6, mid_e[2] * 0.92, mid_e[3] * 0.92)
    s += (f'<mask id="{mid_}" maskUnits="userSpaceOnUse" x="-400" y="-400" width="800" height="800">'
          f'<rect x="-400" y="-400" width="800" height="800" fill="#fff"/>'
          f'<ellipse cx="{rm[0]}" cy="{rm[1]}" rx="{rm[2]}" ry="{rm[3]}" fill="#000"/></mask>')
    rimc = CREAM if glow else col["rim"]
    s += (f'<g clip-path="url(#{cid})"><path d="{d}" fill="{col["shade"]}"/>'
          + ell(mid_e, col["mid"]) + ell(light_e, col["light"]) + ell(hi_e, col["hi"])
          + f'<path d="{d}" fill="none" stroke="{rimc}" stroke-width="{rim_w*2*(1.6 if glow else 1)}" mask="url(#{mid_})"/></g>')
    return s

def face(x, y, state, k=1.0, blush=True, squash=1.0):
    """Tiny face in local coords. state: neutral | perk | happy | talk."""
    ex = 14 * k
    out = []
    if blush and state in ("happy", "perk", "talk", "neutral"):
        op = 0.95 if state == "happy" else 0.6
        for sx in (-1, 1):
            out.append(f'<ellipse cx="{x+sx*(ex+9*k)}" cy="{y+9*k}" rx="{5.5*k}" ry="{3.2*k*squash}" fill="{BLUSH}" opacity="{op}"/>')
    if state == "happy":
        for sx in (-1, 1):
            cx = x + sx * ex
            out.append(f'<path d="M{cx-5.5*k},{y+2*k} Q{cx},{y-6*k*squash} {cx+5.5*k},{y+2*k}" fill="none" stroke="{HOLE}" stroke-width="{3.4*k}" stroke-linecap="round"/>')
        out.append(f'<path d="M{x-8*k},{y+7*k} Q{x},{y+21*k*squash} {x+8*k},{y+7*k} Z" fill="{HOLE}" stroke="{HOLE}" stroke-width="{1.5*k}" stroke-linejoin="round"/>')
        out.append(f'<ellipse cx="{x}" cy="{y+12.5*k*squash}" rx="{3.6*k}" ry="{2*k*squash}" fill="{PINK}"/>')
    else:
        r = 7.2 * k if state == "perk" else 5.6 * k
        dy = -2.5 * k if state == "perk" else 0
        for sx in (-1, 1):
            cx = x + sx * ex
            out.append(f'<ellipse cx="{cx}" cy="{y+dy}" rx="{r}" ry="{r*squash}" fill="{HOLE}"/>')
            out.append(f'<circle cx="{cx+r*0.3}" cy="{y+dy-r*0.35*squash}" r="{r*0.36}" fill="#fff"/>')
            if state == "perk":
                out.append(f'<path d="M{cx-5*k},{y-13*k} Q{cx},{y-17*k} {cx+5*k},{y-13*k}" fill="none" stroke="{HOLE}" stroke-width="{2.6*k}" stroke-linecap="round"/>')
        if state == "perk":
            out.append(f'<ellipse cx="{x}" cy="{y+11*k}" rx="{3.6*k}" ry="{4.6*k*squash}" fill="{HOLE}"/>')
        elif state == "talk":
            out.append(f'<ellipse cx="{x}" cy="{y+11*k}" rx="{6*k}" ry="{6.5*k*squash}" fill="{HOLE}"/>')
            out.append(f'<ellipse cx="{x}" cy="{y+14*k}" rx="{3.4*k}" ry="{2.2*k*squash}" fill="{PINK}"/>')
        else:
            out.append(f'<path d="M{x-5*k},{y+9*k} Q{x},{y+13.5*k*squash} {x+5*k},{y+9*k}" fill="none" stroke="{HOLE}" stroke-width="{2.8*k}" stroke-linecap="round"/>')
    return "".join(out)

def ground(cx, cy, rx, ry, op=0.28, col=CREAM):
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="none" stroke="{col}" stroke-width="2" opacity="{op}"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="{rx*0.7}" ry="{ry*0.7}" fill="{col}" opacity="{op*0.18}"/>')

def perk_marks(x, y, s=1.0, col="#FFE680"):
    out = []
    for a in (-38, 0, 38):
        r = math.radians(a - 90)
        x1, y1 = x + math.cos(r) * 7 * s, y + math.sin(r) * 7 * s
        x2, y2 = x + math.cos(r) * 15 * s, y + math.sin(r) * 15 * s
        out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{3.2*s:.1f}" stroke-linecap="round"/>')
    return "".join(out)

def star4(x, y, r, fill, rot=0):
    i = r * 0.32
    d = f"M{x},{y-r} Q{x+i*0.35},{y-i*0.35} {x+r},{y} Q{x+i*0.35},{y+i*0.35} {x},{y+r} Q{x-i*0.35},{y+i*0.35} {x-r},{y} Q{x-i*0.35},{y-i*0.35} {x},{y-r} Z"
    return f'<path d="{d}" fill="{fill}" transform="rotate({rot} {x} {y})"/>'

def heart(x, y, s, fill):
    return (f'<path d="M{x},{y+s*0.9} C{x-s*1.4},{y} {x-s*0.9},{y-s*1.1} {x},{y-s*0.35} '
            f'C{x+s*0.9},{y-s*1.1} {x+s*1.4},{y} {x},{y+s*0.9} Z" fill="{fill}"/>')

def sparkle_halo(cx, cy, R=1.0):
    return f'<circle cx="{cx}" cy="{cy}" r="{70*R}" fill="url(#haloSpark)"/>'

def sparkle(cx, cy, R=1.0):
    out = []
    pts = [(-46, -30, 13, SPARK, 0), (44, -40, 10, "#fff", 15), (52, 14, 8, PINK, 0), (-50, 18, 7, "#7EF0FF", 10),
           (0, -62, 9, SPARK, 20), (-22, -54, 5, "#fff", 0), (26, -60, 5, PINK, 0)]
    for x, y, r, f, rot in pts:
        out.append(star4(cx + x * R, cy + y * R, r * R, f, rot))
    for x, y, r, f in [(-36, -8, 3, "#fff"), (36, -18, 3.5, SPARK), (-12, -40, 2.5, "#7EF0FF"), (16, -38, 3, "#fff"), (60, -12, 2.5, SPARK)]:
        out.append(f'<circle cx="{cx+x*R}" cy="{cy+y*R}" r="{r*R}" fill="{f}"/>')
    out.append(heart(cx - 64 * R, cy - 44 * R, 6 * R, PINK))
    out.append(heart(cx + 66 * R, cy - 58 * R, 5 * R, "#FF86BC"))
    # burst strokes
    for a in range(0, 360, 45):
        r = math.radians(a)
        x1, y1 = cx + math.cos(r) * 30 * R, cy - 18 * R + math.sin(r) * 26 * R
        x2, y2 = cx + math.cos(r) * 40 * R, cy - 18 * R + math.sin(r) * 34 * R
        out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{SPARK}" stroke-width="{2.6*R:.1f}" stroke-linecap="round" opacity=".85"/>')
    return "".join(out)

def glow(cx, cy, r):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r*1.7}" fill="url(#haloGlow)"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#FFE07A" stroke-width="3.5"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r*1.22}" fill="none" stroke="#FFE07A" stroke-width="3" stroke-dasharray="0.1 11" stroke-linecap="round"/>'
            + star4(cx - r * 1.05, cy - r * 0.7, 7, SPARK) + star4(cx + r * 1.1, cy - r * 0.35, 5.5, "#fff")
            + star4(cx + r * 0.6, cy + r * 1.0, 5, SPARK))

# ---------------------------------------------------------------- objects
APPLE_D = "M0,-34 C20,-50 58,-42 58,-2 C58,32 32,48 15,46 C6,45 -6,45 -15,46 C-32,48 -58,32 -58,-2 C-58,-42 -20,-50 0,-34 Z"
def apple(x, y, s=0.5, st="neutral", glow_on=False):
    c = C["apple"]
    b = toon(APPLE_D, c, (-10, -8, 52, 46), (-26, -22, 22, 16, -25), (-30, -28, 8, 5, -30), rim_w=5, glow=glow_on)
    b += '<path d="M-38,10 q2,8 7,12" stroke="#FFC0A0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>'
    b += '<circle cx="34" cy="-22" r="2.6" fill="#FFC0A0" opacity=".7"/><circle cx="40" cy="-12" r="2" fill="#FFC0A0" opacity=".7"/>'
    b += f'<path d="M1,-34 C1,-44 5,-52 11,-60" stroke="{STEM}" stroke-width="7" stroke-linecap="round" fill="none"/>'
    b += f'<path d="M8,-50 C20,-68 42,-64 47,-55 C34,-44 18,-44 8,-50 Z" fill="{LEAF["mid"]}"/>'
    b += f'<path d="M14,-52 C24,-60 36,-60 42,-56" stroke="{LEAF["light"]}" stroke-width="3" fill="none" stroke-linecap="round"/>'
    b += face(0, 4, st, k=1.05)
    return g(b, f"translate({x},{y}) scale({s})")

CUP_D = "M-36,-38 C-48,-10 -48,24 -32,40 C-22,50 22,50 32,40 C48,24 48,-10 36,-38 Z"
def cup(x, y, s=0.6, st="neutral", glow_on=False):
    c = C["cup"]
    b = f'<path d="M36,-20 C70,-24 70,24 34,24" stroke="{c["shade"]}" stroke-width="13" fill="none" stroke-linecap="round"/>'
    b += f'<path d="M40,-18 C62,-20 64,8 52,16" stroke="{c["light"]}" stroke-width="4" fill="none" stroke-linecap="round"/>'
    b += toon(CUP_D, c, (-10, 0, 44, 58), (-28, -4, 8, 34), (-29, -18, 3.5, 9), rim_w=5, rim_mask=(-6, -4, 40, 60), glow=glow_on)
    b += f'<ellipse cx="0" cy="-38" rx="37" ry="11" fill="{c["rim"]}"/>'
    b += f'<ellipse cx="0" cy="-37" rx="30" ry="7.5" fill="{c["shade"]}"/>'
    b += f'<path d="M-24,-35 Q0,-41 24,-35" stroke="{c["mid"]}" stroke-width="3" fill="none"/>'
    for (dx, dy) in ((-30, 26), (32, -4), (26, 30)):
        b += f'<circle cx="{dx}" cy="{dy}" r="3" fill="{CREAM}" opacity=".75"/>'
    b += face(0, 2, st, k=1.0)
    return g(b, f"translate({x},{y}) scale({s})")

SPOON_HANDLE = "M24,-10 C-20,-9 -70,-11 -96,-13 C-114,-14 -114,14 -96,13 C-70,11 -20,9 24,10 Z"
SPOON_BOWL = "M18,0 C18,-30 40,-36 64,-36 C92,-36 110,-22 110,0 C110,22 92,36 64,36 C40,36 18,30 18,0 Z"
def spoon(x, y, s=0.5, st="neutral", rot=-28, glow_on=False):
    c = C["spoon"]
    b = toon(SPOON_HANDLE, c, (-40, -6, 90, 12), (-60, -6, 40, 4), (-80, -6, 10, 2), rim_w=3, rim_mask=(-40, -4, 92, 10), glow=glow_on)
    b += f'<circle cx="-104" cy="0" r="15" fill="{c["mid"]}"/><circle cx="-107" cy="-4" r="7" fill="{c["light"]}"/><circle cx="-109" cy="-6" r="2.6" fill="{c["hi"]}"/>'
    b += toon(SPOON_BOWL, c, (60, -4, 48, 34), (50, -14, 24, 14, -10), (44, -20, 7, 4), rim_w=4, glow=glow_on)
    b += f'<ellipse cx="66" cy="2" rx="34" ry="25" fill="{c["shade"]}"/>'
    b += f'<path d="M40,14 Q64,32 94,10" stroke="{c["light"]}" stroke-width="7" fill="none" stroke-linecap="round"/>'
    inner = g(b, f"rotate({rot})")
    # face drawn upright over the bowl
    r = math.radians(rot)
    fx, fy = 66 * math.cos(r) - 2 * math.sin(r), 66 * math.sin(r) + 2 * math.cos(r)
    inner += face(fx, fy - 2, st, k=0.95)
    return g(inner, f"translate({x},{y}) scale({s})")

def plate(x, y, s=1.0, st="neutral", glow_on=False):
    c = C["plate"]
    b = f'<ellipse cx="0" cy="6" rx="82" ry="29" fill="{c["shade"]}"/>'
    b += f'<ellipse cx="0" cy="0" rx="83" ry="29" fill="{c["mid"]}"/>'
    b += f'<path d="M-76,-6 Q-40,-28 20,-28" stroke="{c["light"]}" stroke-width="6" fill="none" stroke-linecap="round"/>'
    b += f'<path d="M78,6 Q60,24 10,28" stroke="{CREAM if glow_on else c["rim"]}" stroke-width="3" fill="none" stroke-linecap="round"/>'
    b += f'<ellipse cx="0" cy="0" rx="60" ry="19.5" fill="#F2E4C4"/>'
    b += '<path d="M-58,-2 Q-40,-18 0,-19" stroke="#C8E8E4" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>'
    b += '<ellipse cx="-22" cy="-6" rx="14" ry="3.5" fill="#fff" opacity=".9"/>'
    for i in range(14):
        a = math.radians(i * 360 / 14 + 8)
        b += f'<circle cx="{71*math.cos(a):.1f}" cy="{24.5*math.sin(a):.1f}" r="2.6" fill="{CREAM}" opacity=".85"/>'
    b += face(0, 7, st, k=0.8, squash=0.75)
    return g(b, f"translate({x},{y}) scale({s})")

BOWL_D = "M-48,-8 C-50,26 -24,42 0,42 C24,42 50,26 48,-8 Z"
def bowl(x, y, s=1.0, st="neutral", glow_on=False):
    c = C["bowl"]
    b = f'<ellipse cx="0" cy="40" rx="17" ry="5" fill="{c["shade"]}"/>'
    b += toon(BOWL_D, c, (-10, -6, 50, 42), (-26, 4, 12, 22, 15), (-32, 6, 3.5, 9, 15), rim_w=5, rim_mask=(-6, -8, 46, 42), glow=glow_on)
    b += f'<ellipse cx="0" cy="-8" rx="48" ry="14" fill="{c["rim"]}"/>'
    b += f'<ellipse cx="0" cy="-7" rx="42" ry="10.5" fill="{c["shade"]}"/>'
    b += f'<path d="M-38,-4 Q0,10 38,-4" stroke="{c["light"]}" stroke-width="4" fill="none" opacity=".9"/>'
    for (dx, dy) in ((-36, 18), (36, 16), (-20, 32), (22, 32)):
        b += f'<circle cx="{dx}" cy="{dy}" r="3" fill="{CREAM}" opacity=".8"/>'
    b += face(0, 13, st, k=0.95)
    return g(b, f"translate({x},{y}) scale({s})")

# ---------------------------------------------------------------- tutor
TUT_D = "M0,-30 C20,-30 31,-16 31,2 C31,22 18,30 0,30 C-18,30 -31,22 -31,2 C-31,-16 -20,-30 0,-30 Z"
def tutor(x, y, st="idle", s=0.56):
    c = C["tutor"]
    out = [f'<circle cx="{x}" cy="{y}" r="{s*90}" fill="url(#haloSun)" opacity="{0.9 if st != "idle" else 0.55}"/>']
    out.append(ground(x, y + s * 32, s * 40, s * 11, op=0.5))
    lift = -9 if st == "praise" else 0
    sx, sy = (1.07, 0.94) if st == "talk" else ((0.96, 1.06) if st == "praise" else (1, 1))
    b = ""
    # feet
    b += f'<ellipse cx="-13" cy="29" rx="9" ry="5" fill="{c["shade"]}"/><ellipse cx="13" cy="29" rx="9" ry="5" fill="{c["shade"]}"/>'
    if st == "praise":  # little arms up
        b += f'<path d="M-27,-6 Q-42,-18 -40,-32" stroke="{c["mid"]}" stroke-width="8" fill="none" stroke-linecap="round"/>'
        b += f'<path d="M27,-6 Q42,-18 40,-32" stroke="{c["mid"]}" stroke-width="8" fill="none" stroke-linecap="round"/>'
    else:
        b += f'<path d="M-29,6 Q-38,12 -36,18" stroke="{c["mid"]}" stroke-width="7" fill="none" stroke-linecap="round"/>'
        b += f'<path d="M29,6 Q38,12 36,18" stroke="{c["mid"]}" stroke-width="7" fill="none" stroke-linecap="round"/>'
    b += toon(TUT_D, c, (-6, -6, 30, 30), (-13, -14, 13, 10, -20), (-15, -18, 5, 3, -25), rim_w=4)
    # sprout
    b += f'<path d="M0,-29 Q-1,-36 1,-40" stroke="{LEAF["mid"]}" stroke-width="4" fill="none" stroke-linecap="round"/>'
    b += f'<path d="M1,-39 C6,-50 18,-48 19,-44 C12,-38 6,-38 1,-39 Z" fill="{LEAF["mid"]}"/>'
    b += f'<path d="M0,-39 C-5,-47 -14,-46 -15,-42 C-9,-37 -4,-37 0,-39 Z" fill="{LEAF["light"]}"/>'
    fst = {"idle": "neutral", "talk": "talk", "praise": "happy"}[st]
    b += face(0, 2, fst, k=0.9)
    body = g(b, f"translate({x},{y+lift*s}) scale({s*sx},{s*sy})")
    out.append(body)
    if st == "talk":  # bouncy sound arcs to the right
        for i, (r, op) in enumerate(((24, 1), (37, .85), (50, .6))):
            rr = r * s * 2
            out.append(f'<path d="M{x+rr*0.62},{y-rr*0.62} Q{x+rr*1.0},{y} {x+rr*0.62},{y+rr*0.62}" stroke="{SUN}" stroke-width="{4.2 - i*0.6}" fill="none" stroke-linecap="round" opacity="{op}" class="wave w{i}"/>')
        out.append(f'<circle cx="{x+s*96}" cy="{y-s*44}" r="2.6" fill="{SPARK}" class="wave w1"/>')
    if st == "praise":
        out.append(star4(x - s * 44, y - s * 62, 8, SPARK, 0) + star4(x + s * 48, y - s * 66, 6, "#fff", 15)
                   + star4(x + s * 8, y - s * 96, 7, PINK, 0) + heart(x - s * 70, y - s * 22, 4.5, PINK))
        for dx in (-10, 0, 10):
            out.append(f'<line x1="{x+dx*s*1.6}" y1="{y+s*42}" x2="{x+dx*s*1.6}" y2="{y+s*50}" stroke="{CREAM}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>')
    return "".join(out)

# ---------------------------------------------------------------- buttons
def icon(kind):
    if kind == "repeat":
        r = 15
        th0, th1 = math.radians(-60), math.radians(-130)
        p0 = (r * math.cos(th0), r * math.sin(th0)); p1 = (r * math.cos(th1), r * math.sin(th1))
        t = (-math.sin(th1), math.cos(th1)); n = (math.cos(th1), math.sin(th1))
        tip = (p1[0] + t[0] * 11, p1[1] + t[1] * 11)
        a = (p1[0] + n[0] * 9, p1[1] + n[1] * 9); bpt = (p1[0] - n[0] * 9, p1[1] - n[1] * 9)
        return (f'<path d="M{p0[0]:.1f},{p0[1]:.1f} A{r},{r} 0 1 1 {p1[0]:.1f},{p1[1]:.1f}" stroke="{HOLE}" stroke-width="7.5" fill="none" stroke-linecap="round"/>'
                f'<path d="M{a[0]:.1f},{a[1]:.1f} L{tip[0]:.1f},{tip[1]:.1f} L{bpt[0]:.1f},{bpt[1]:.1f} Z" fill="{HOLE}" stroke="{HOLE}" stroke-width="3" stroke-linejoin="round"/>')
    if kind == "slower":
        return (f'<circle cx="5" cy="-4" r="11" stroke="{HOLE}" stroke-width="6" fill="none"/>'
                f'<circle cx="5" cy="-4" r="3.5" fill="{HOLE}"/>'
                f'<path d="M-22,11 H22" stroke="{HOLE}" stroke-width="6.5" stroke-linecap="round"/>'
                f'<path d="M-17,10 L-22,-6" stroke="{HOLE}" stroke-width="4" stroke-linecap="round"/><circle cx="-22.5" cy="-8" r="3.5" fill="{HOLE}"/>')
    if kind == "gear":
        s = "".join(f'<rect x="-5" y="-23" width="10" height="11" rx="3" fill="{HOLE}" transform="rotate({a})"/>' for a in range(0, 360, 45))
        return s + f'<circle r="14" fill="none" stroke="{HOLE}" stroke-width="7"/><circle r="4" fill="{HOLE}"/>'
    return ""

def token(x, y, R, key, kind, st="idle"):
    c = dict(C[key])
    k = R / 40
    out = []
    out.append(ground(x, y + R * 0.5, R * 1.05, R * 0.32, op=0.4))
    depth = {"idle": 9, "aimed": 13, "pressed": 3}[st]
    lift = {"idle": 0, "aimed": -6, "pressed": 3}[st]
    if st == "aimed":
        out.append(f'<ellipse cx="{x}" cy="{y+lift*k}" rx="{R*1.35}" ry="{R*1.15}" fill="url(#haloCream)"/>')
    if st == "pressed":
        c["mid"], c["light"] = c["shade"], c["mid"]
    b = f'<ellipse cx="0" cy="{depth}" rx="40" ry="31" fill="{c["shade"]}"/><rect x="-40" y="0" width="80" height="{depth}" fill="{c["shade"]}"/>'
    b += f'<path d="M-40,{depth} A40,31 0 0 0 40,{depth}" stroke="{c["mid"]}" stroke-width="2.5" fill="none" opacity=".8"/>'
    D = "M-40,0 A40,31 0 1 1 40,0 A40,31 0 1 1 -40,0 Z"
    b += toon(D, c, (-5, -4, 38, 29), (-16, -13, 18, 10, -20), (-20, -17, 6, 3, -20), rim_w=3.5)
    b += g(icon(kind), "scale(1,0.86)")
    if st == "aimed":
        b += f'<ellipse cx="0" cy="0" rx="47" ry="37" fill="none" stroke="{CREAM}" stroke-width="3.5"/>'
    out.append(g(b, f"translate({x},{y+lift*k}) scale({k})"))
    if st == "pressed":
        for a in (-150, -110, -70, -30):
            r = math.radians(a)
            out.append(f'<circle cx="{x+math.cos(r)*R*1.25:.1f}" cy="{y+math.sin(r)*R*1.0:.1f}" r="{2.6*max(k,0.8):.1f}" fill="{SPARK}"/>')
    return "".join(out)

def controls(states=("idle", "idle", "idle")):
    return (token(1180, 835, 35, "repeat", "repeat", states[0]) + token(1290, 835, 35, "slower", "slower", states[1])
            + token(1385, 840, 22.5, "gear", "gear", states[2]))

# ---------------------------------------------------------------- word card
def card(x, y_bottom, word, fs=30, tail=True):
    w = len(word) * fs * 0.56 + 38
    h = fs + 22
    x0, y0 = x - w / 2, y_bottom - h
    out = [f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="{h/2}" fill="{SUN}" fill-opacity=".2" stroke="{SUN}" stroke-width="8"/>',
           f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="{h/2}" fill="none" stroke="{CREAM}" stroke-width="3.5"/>',
           f'<path d="M{x0+14},{y0+10} Q{x0+22},{y0+5} {x0+34},{y0+5}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>']
    if tail:
        out.append(f'<path d="M{x-9},{y_bottom-2} L{x},{y_bottom+13} L{x+9},{y_bottom-2}" fill="{SUN}" fill-opacity=".2" stroke="{CREAM}" stroke-width="3.5" stroke-linejoin="round"/>')
    out.append(f'<text x="{x}" y="{y0+h/2+fs*0.35}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="{fs}" fill="{TEXT}" letter-spacing=".5">{word}</text>')
    return "".join(out)

# ---------------------------------------------------------------- language panel
def lang_panel():
    cx, cy, W, H = 1360, 520, 290, 184
    x0, y0 = cx - W / 2, cy - H / 2
    out = [f'<rect x="{x0}" y="{y0}" width="{W}" height="{H}" rx="30" fill="{CREAM}" fill-opacity=".1" stroke="{CREAM}" stroke-width="4"/>',
           f'<path d="M{x0+22},{y0+12} Q{x0+40},{y0+6} {x0+70},{y0+6}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>']
    # thought-bubble tail down to the gear
    for (bx, by, r) in ((1378, 640, 13), (1383, 692, 10), (1385, 736, 7), (1385, 772, 4.5)):
        out.append(f'<circle cx="{bx}" cy="{by}" r="{r}" fill="{CREAM}" fill-opacity=".12" stroke="{CREAM}" stroke-width="3"/>')
    bw, bh, gap = 128, 72, 12
    langs = [("English", "cur"), ("Slovenščina", ""), ("Português", "hover"), ("Deutsch", "")]
    for i, (name, stt) in enumerate(langs):
        bx = x0 + 11 + (i % 2) * (bw + gap)
        by = y0 + 14 + (i // 2) * (bh + gap)
        lift = -5 if stt == "hover" else 0
        if stt == "cur":
            out.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="24" fill="{C["tutor"]["mid"]}" fill-opacity=".22" stroke="{C["tutor"]["mid"]}" stroke-width="8"/>')
            out.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="24" fill="none" stroke="{CREAM}" stroke-width="3"/>')
            out.append(star4(bx + bw - 10, by + 8, 11, SPARK) + star4(bx + bw - 10, by + 8, 5, "#fff"))
        elif stt == "hover":
            out.append(f'<rect x="{bx-9}" y="{by+lift-9}" width="{bw+18}" height="{bh+18}" rx="33" fill="none" stroke="{CREAM}" stroke-width="6" stroke-opacity=".3"/>')
            out.append(f'<rect x="{bx}" y="{by+lift+7}" width="{bw}" height="{bh}" rx="24" fill="none" stroke="{C["cup"]["mid"]}" stroke-width="5"/>')
            out.append(f'<rect x="{bx}" y="{by+lift}" width="{bw}" height="{bh}" rx="24" fill="{C["cup"]["mid"]}" fill-opacity=".25" stroke="{C["cup"]["mid"]}" stroke-width="8"/>')
            out.append(f'<rect x="{bx}" y="{by+lift}" width="{bw}" height="{bh}" rx="24" fill="none" stroke="{CREAM}" stroke-width="3.5"/>')
            out.append(f'<path d="M{bx+16},{by+lift+12} Q{bx+30},{by+lift+7} {bx+50},{by+lift+7}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>')
        else:
            out.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="24" fill="{CREAM}" fill-opacity=".1" stroke="{CREAM}" stroke-width="3" stroke-opacity=".85"/>')
        fs = 19 if len(name) > 9 else 22
        out.append(f'<text x="{bx+bw/2}" y="{by+lift+bh/2+fs*0.36}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="{fs}" fill="{TEXT}">{name}</text>')
    # hand-aim ray from below right onto Português
    hx, hy = x0 + 11 + bw - 18, y0 + 14 + bh + gap + bh - 14
    out.append(f'<path d="M1600,900 L{hx},{hy}" stroke="{CREAM}" stroke-width="2.5" stroke-dasharray="1 9" stroke-linecap="round" opacity=".7"/>')
    out.append(f'<circle cx="{hx}" cy="{hy}" r="7" fill="none" stroke="{CREAM}" stroke-width="3"/><circle cx="{hx}" cy="{hy}" r="2.5" fill="{CREAM}"/>')
    return "".join(out)

# ---------------------------------------------------------------- page shells
DEFS = f'''<defs>
<radialGradient id="haloSun"><stop offset="0" stop-color="{SUN}" stop-opacity=".75"/><stop offset=".45" stop-color="{SUN}" stop-opacity=".28"/><stop offset="1" stop-color="{SUN}" stop-opacity="0"/></radialGradient>
<radialGradient id="haloGlow"><stop offset=".3" stop-color="{SUN}" stop-opacity=".0"/><stop offset=".55" stop-color="{SUN}" stop-opacity=".38"/><stop offset="1" stop-color="{SUN}" stop-opacity="0"/></radialGradient>
<radialGradient id="haloSpark"><stop offset="0" stop-color="#FFF2A0" stop-opacity=".3"/><stop offset=".5" stop-color="{SPARK}" stop-opacity=".22"/><stop offset="1" stop-color="{SPARK}" stop-opacity="0"/></radialGradient>
<radialGradient id="haloCream"><stop offset=".55" stop-color="{CREAM}" stop-opacity=".35"/><stop offset="1" stop-color="{CREAM}" stop-opacity="0"/></radialGradient>
</defs>'''

CSS = '''html,body{margin:0;background:#000}
.frame{position:relative;width:1600px;height:900px;overflow:hidden;transform-origin:0 0}
.frame>img.room{position:absolute;inset:0;width:100%;height:100%}
.lens{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}
.lens svg{position:absolute;inset:0}
@keyframes wave{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-5px)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.6}}
.wave{animation:wave 1.1s ease-in-out infinite}.w1{animation-delay:.15s}.w2{animation-delay:.3s}
.hop{animation:hop 1.6s ease-in-out infinite}
.pulse{animation:pulse 1.8s ease-in-out infinite}'''

FIT = "<script>const f=document.querySelector('.frame');const fit=()=>{const s=Math.min(innerWidth/1600,innerHeight/900);f.style.transform=`scale(${s})`};addEventListener('resize',fit);fit();</script>"

def page(name, svg):
    html = (f'<!doctype html><html><head><meta charset="utf-8"><title>Naredim · Breakfast Buddies · {name}</title>'
            f'<link rel="stylesheet" href="{FONT}"><style>{CSS}</style></head><body>'
            f'<div class="frame"><img class="room" src="../../shared/backdrop.svg" alt=""><div class="lens">'
            f'<svg width="1600" height="900" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">{DEFS}{svg}</svg>'
            f'</div></div>{FIT}</body></html>')
    with open(os.path.join(OUT, f"{name}.html"), "w") as fh:
        fh.write(html)

def grounds(apple_home=True):
    return ((ground(520, 716, 34, 9) if apple_home else "") + ground(670, 670, 32, 8) + ground(800, 748, 58, 14) + ground(980, 690, 98, 22) + ground(1160, 684, 56, 12))

def table(st=None, glow_apple=False, apple_pos=(520, 690), skip_apple=False):
    st = st or {}
    out = grounds()
    out += cup(670, 640, st=st.get("cup", "neutral"))
    out += spoon(800, 735, st=st.get("spoon", "neutral"))
    out += plate(980, 670, st=st.get("plate", "neutral"))
    out += bowl(1160, 640, st=st.get("bowl", "neutral"))
    if not skip_apple:
        if glow_apple:
            out += glow(apple_pos[0], apple_pos[1] - 2, 46)
        out += apple(*apple_pos, st=st.get("apple", "neutral"), glow_on=glow_apple)
    return out

# start: tutor speaking the order; apple and plate perk up when named
s = table({"apple": "perk", "plate": "perk"})
s += perk_marks(520, 664) + perk_marks(980, 644)
s += tutor(300, 815, "talk")
s += controls()
page("start", s)

# hint: steps 2+3, word cards + glow on apple
s = table({"apple": "perk", "plate": "perk"}, glow_apple=True)
s += f'<g class="pulse">{card(520, 620, "apple")}</g>' + card(980, 624, "plate")
s += tutor(300, 815, "talk")
s += controls()
page("hint", s)

# reward: apple resting on the plate, both happy, sparkle, tutor cheers
s = grounds(apple_home=False)
s += cup(670, 640) + spoon(800, 735)
s += sparkle_halo(980, 640)
s += plate(980, 670, st="happy")
s += bowl(1160, 640)
s += apple(980, 645, st="happy")
s += sparkle(980, 626, 1.05)
s += tutor(300, 815, "praise")
s += controls()
page("reward", s)

# language panel open
s = table()
s += tutor(300, 815, "idle")
s += controls(("idle", "idle", "pressed"))
s += lang_panel()
page("language", s)

# ---------------------------------------------------------------- objects sheet
def cell(svg, w=250, h=210, label="", sub=""):
    return (f'<figure><svg width="{w}" height="{h}" viewBox="0 0 {w} {h}">{svg}</svg>'
            f'<figcaption>{label}<span>{sub}</span></figcaption></figure>')

OBJS = [("apple", lambda x, y, st: apple(x, y, 1.6, st), 125, 118),
        ("cup", lambda x, y, st: cup(x, y, 1.6, st), 115, 112),
        ("spoon", lambda x, y, st: spoon(x, y, 0.95, st), 128, 110),
        ("plate", lambda x, y, st: plate(x, y, 1.3, st), 125, 112),
        ("bowl", lambda x, y, st: bowl(x, y, 1.75, st), 125, 102)]
rows = ""
for st, desc in (("neutral", "idle: tiny calm face"), ("perk", "named by the tutor: eyes up, little 'oh'"), ("happy", "placed right: ^ ^ and a grin")):
    rows += f'<h3>{st}<span>{desc}</span></h3><div class="row">'
    for name, fn, x, y in OBJS:
        rows += cell(fn(x, y, st) + (perk_marks(x, 22, 2) if st == "perk" else ""), label=name)
    rows += "</div>"

grey = "".join(fn(140 + i * 290, 120, "neutral") for i, (name, fn, x, y) in enumerate(OBJS))
tut = "".join(cell(tutor(125, 120, st, s=1.5), label=st, sub=d) for st, d in (("idle", "breathes, blinks"), ("talk", "squashes, mouth open, sound arcs"), ("praise", "hops, arms up, ^ ^, stars")))
btns = ""
for key, kind in (("repeat", "repeat"), ("slower", "slower"), ("gear", "gear")):
    for st in ("idle", "aimed", "pressed"):
        R = 64 if kind != "gear" else 44
        btns += cell(token(125, 100, R, key, kind, st), h=190, label=f"{kind}", sub=st)
extras = (cell(card(150, 120, "apple", fs=44) + "", w=300, label="hint word card", sub="light text on an empty bubble")
          + cell(card(150, 120, "jabolko", fs=44), w=300, label="same card, Slovene")
          + cell(glow(125, 110, 70) + apple(125, 110, 1.6, "perk", glow_on=True), label="glow", sub="hint step 3")
          + cell(sparkle_halo(125, 130, 1.45) + apple(125, 140, 1.3, 'happy') + sparkle(125, 118, 1.45), label="sparkle", sub="right drop"))
sw = "".join(f'<div class="sw"><i style="background:{h}"></i><b>{h}</b><span>{u}</span></div>' for h, u in [
    ("#F0321E", "apple"), ("#2E7CF0", "cup, hovered language"), ("#8A5CF0", "spoon"), ("#16B4C8", "plate rim"), ("#F2E4C4", "plate well"),
    ("#FF4F9A", "bowl"), ("#FFB000", "tutor, current language"), ("#FFC21A", "glow, word card"), ("#10B4AA", "Repeat"), ("#3CC84A", "Slower, leaves"),
    ("#9A6AF0", "gear"), ("#FFE24A", "sparkle"), ("#FF9EC0", "cheeks"), ("#FFF6DC", "cream: outlines, rims"), ("#000000", "cut-outs: eyes, mouths, icons")])

sheet = f'''<!doctype html><html><head><meta charset="utf-8"><title>Naredim · Breakfast Buddies · objects</title>
<link rel="stylesheet" href="{FONT}"><style>
body{{margin:0;background:#1E1A2A;color:#FFF6DC;font-family:Fredoka,sans-serif;padding:36px 48px}}
h1{{font-size:56px;margin:0;font-weight:700;color:#FFC21A}} h1 small{{font-size:22px;color:#FFF6DC;font-weight:500;margin-left:16px}}
h2{{font-size:26px;margin:36px 0 10px;font-weight:600;color:#FFB000}}
h3{{font-size:19px;margin:14px 0 4px;font-weight:600}} h3 span,figcaption span{{font-weight:500;opacity:.6;margin-left:10px;font-size:15px}}
.row{{display:flex;flex-wrap:wrap;gap:14px}} figure{{margin:0;background:#2A2438;border-radius:22px;padding:6px 6px 10px}}
figcaption{{text-align:center;font-size:17px;font-weight:600}}
.grey{{background:#808080;border-radius:22px;height:240px;position:relative;width:1500px}}
.grey .lens{{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}}
.sw{{display:inline-flex;align-items:center;gap:8px;width:290px;margin:4px 0;font-size:15px}} .sw i{{width:34px;height:34px;border-radius:50%;border:2px solid #FFF6DC55}} .sw span{{opacity:.7}}
.type p{{margin:4px 0}}
</style></head><body>
<svg width="0" height="0" style="position:absolute">{DEFS}</svg>
<h1>Breakfast Buddies<small>chunky toon breakfast things with tiny faces, and a round little tutor</small></h1>
<h2>The five objects, three face states</h2>{rows}
<h2>Over mid-grey, additive (plus-lighter): how the glasses add them</h2>
<div class="grey"><div class="lens"><svg width="1500" height="240" viewBox="0 0 1500 240">{grey}</svg></div></div>
<h2>Tutor (~4 cm, sits at the table edge)</h2><div class="row">{tut}</div>
<h2>Controls: idle / aimed / pressed</h2><div class="row">{btns}</div>
<h2>Hint, glow, sparkle</h2><div class="row">{extras}</div>
<h2>Type: Fredoka</h2><div class="type">
<p style="font-size:64px;font-weight:700">apple · jabolko · maçã · Apfel</p>
<p style="font-size:34px;font-weight:600">English · Slovenščina · Português · Deutsch</p>
<p style="font-size:20px;font-weight:500">Fredoka 700 for word cards (30 px+ in lens), 600 for language buttons, 500 for docs only. Round terminals match the chubby objects; open counters stay legible at 25 cm.</p></div>
<h2>Palette</h2><div>{sw}</div>
</body></html>'''
with open(os.path.join(OUT, "objects.html"), "w") as fh:
    fh.write(sheet)

# ---------------------------------------------------------------- logo
strokes = [
    "M14,100 V34 L54,100 V34",                                   # N
    "M110,64 V100",                                              # a stem
    "M132,100 V62 M132,76 C136,64 146,60 158,62",               # r
    "M172,82 H210 C210,68 200,60 191,60 C179,60 172,70 172,81 C172,94 180,102 192,102 C200,102 206,99 209,95",  # e
    "M260,26 V100",                                              # d stem
    "M284,64 V100",                                              # i
    "M306,100 V62 M306,76 C306,66 312,61 320,61 C327,61 332,66 332,74 V100 M332,74 C332,65 338,61 345,61 C352,61 358,66 358,74 V100",  # m
]
circles = [(90, 81, 19)]
def logo_layer(dx, dy, col, w):
    p = "".join(f'<path d="{d}" transform="translate({dx},{dy})" stroke="{col}" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' for d in strokes)
    p += "".join(f'<circle cx="{x+dx}" cy="{y+dy}" r="{r}" stroke="{col}" stroke-width="{w}" fill="none"/>' for x, y, r in circles)
    if w > 10:
        p += f'<circle cx="{240+dx}" cy="{81+dy}" r="30" fill="{col}"/>'
    else:
        p += f'<path d="M{222+dx},{74+dy} Q{226+dx},{60+dy} {240+dx},{58+dy}" stroke="{col}" stroke-width="{w}" fill="none" stroke-linecap="round"/>'
    return p
logo = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 132" width="780" height="264">'
        + logo_layer(3, 5, "#F07A00", 22) + logo_layer(0, 0, "#FFC21A", 22) + logo_layer(-2.5, -3, "#FFF0B0", 7)
        # i-dot is a tiny apple, the d-bowl gets a face
        + apple(284, 38, 0.21, "happy")
        + f'<circle cx="233" cy="79" r="3.2" fill="#000"/><circle cx="247" cy="79" r="3.2" fill="#000"/>'
        + f'<path d="M235,86 Q240,91 245,86" stroke="#000" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
        + star4(372, 30, 10, "#FF5C9A") + star4(30, 22, 7, "#FFE24A") + '</svg>')
with open(os.path.join(OUT, "logo.svg"), "w") as fh:
    fh.write(logo)
print("ok")
