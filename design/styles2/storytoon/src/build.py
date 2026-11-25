#!/usr/bin/env python3
"""Generator for the Storybook Toon (key: storytoon) round-2 mockups.
Run: python3 src/build.py  (from anywhere). Writes the pages next to src/."""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)

# ---------------------------------------------------------------- palette
CREAM = "#FFE9C2"      # the paper-edge rim, every object's signature
INK = "#FFFAF0"        # all text
HOLE = "#000"          # cut-outs: add no light
P = {
    "apple": ("#C2120A", "#E8321E", "#FF6E48"),
    "leaf":  ("#1E9A2A", "#3FBF3A", "#8BE86A"),
    "stem":  ("#B8661A", "#D9892E", "#F2B45A"),
    "cup":   ("#1556D6", "#2E7CF0", "#78AEFF"),
    "spoon": ("#6A2FE0", "#8A5CF0", "#BBA0FF"),
    "bowl":  ("#008E70", "#0FAF8A", "#55DFB6"),
    "plate": ("#C98E3C", "#E2B060", "#F6D690"),
    "sun":   ("#FF8A00", "#FFB000", "#FFD85E"),
    "slow":  ("#1E9A50", "#2FB86A", "#78E2A0"),
    "rose":  ("#E8336F", "#FF5C9A", "#FF9CC0"),
    "side":  ("#E0B878", "#F0CF98", "#FFEBC8"),
}
RIMLIGHT = "#FFF8EA"

_n = [0]
def uid(p="c"):
    _n[0] += 1
    return f"{p}{_n[0]}"

def toon(d, pal, rimw=3.0, off=(-2.5, -2.5), k=0.93, light=None, extra="", rimlight=1.6, spec=None):
    """A cel-shaded solid: shadow base, mid band (offset+shrunk copy), light band,
    bright rim on the lit edge, cream paper rim around the silhouette."""
    sh, mid, li = P[pal] if isinstance(pal, str) else pal
    cid = uid()
    g = [f'<clipPath id="{cid}"><path d="{d}"/></clipPath>',
         f'<path d="{d}" fill="{sh}" stroke="{CREAM}" stroke-width="{rimw*2}" paint-order="stroke" stroke-linejoin="round"/>',
         f'<g clip-path="url(#{cid})">',
         f'<path d="{d}" fill="{mid}" transform="translate({off[0]},{off[1]}) scale({k})"/>']
    if light:
        cx, cy, rx, ry, rot = light
        g.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({rot} {cx} {cy})" fill="{li}"/>')
    g.append(extra)
    if rimlight:
        g.append(f'<path d="{d}" fill="none" stroke="{RIMLIGHT}" stroke-width="{rimlight*2}" transform="translate({rimlight*1.3},{rimlight*1.3})" opacity=".85"/>')
    if spec:
        x, y, rx, ry, rot = spec
        g.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" transform="rotate({rot} {x} {y})" fill="#FFFDF6"/>')
    g.append('</g>')
    return "".join(g)

def ground(rx, ry, col, y=0):
    """No shadows on an additive display: a faint light ring plus a soft colour bounce."""
    return (f'<ellipse cx="0" cy="{y}" rx="{rx*1.05}" ry="{ry}" fill="{col}" opacity=".22" filter="url(#b6)"/>'
            f'<ellipse cx="0" cy="{y}" rx="{rx}" ry="{ry*0.8}" fill="none" stroke="{CREAM}" stroke-width="1.2" opacity=".22"/>')

# ---------------------------------------------------------------- objects (scene px, local origin)
APPLE_D = "M0,-19 C11,-28 28,-21 26,-3 C25,14 14,25 0,21 C-14,25 -25,14 -26,-3 C-28,-21 -11,-28 0,-19 Z"

def apple(glow=False):
    pal = ("#E01A10", "#FF4A2A", "#FF9470") if glow else "apple"
    stem = toon("M-2.5,-30 Q-2.5,-32 0,-32 Q2.5,-32 2.5,-30 L3,-17 L-2,-17 Z", "stem", rimw=1.6, rimlight=0.6, k=.9, off=(-1, 0))
    leaf = toon("M2,-26 C8,-37 21,-37 24,-32 C19,-24 8,-22 2,-26 Z", "leaf", rimw=1.6, rimlight=0.7, off=(-1, -1.5), k=.9,
                extra='<path d="M4,-26 C11,-30 16,-31 21,-32" stroke="#C8F7A0" stroke-width="1.2" fill="none" opacity=".8"/>')
    body = toon(APPLE_D, pal, rimw=3.2 if glow else 2.6, off=(-3, -3), k=.9, light=(-10, -10, 11, 8, -30),
                spec=(-13, -11, 3.6, 2.2, -35),
                extra='<path d="M10,8 q5,-3 7,-9" stroke="#FF8A66" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>'
                      '<path d="M-6,-19 Q0,-15 6,-19" stroke="#B00C08" stroke-width="2" fill="none" stroke-linecap="round"/>')
    return f'<g filter="url(#tex)">{stem}{body}{leaf}</g>'

def cup():
    d = "M-22,-22 L22,-22 L19,24 Q18,31 11,31 L-11,31 Q-18,31 -19,24 Z"
    sh, mid, li = P["cup"]
    handle = (f'<path d="M19,-11 C37,-13 38,15 17,14" stroke="{CREAM}" stroke-width="11" fill="none" stroke-linecap="round"/>'
              f'<path d="M19,-11 C37,-13 38,15 17,14" stroke="{sh}" stroke-width="7" fill="none" stroke-linecap="round"/>'
              f'<path d="M20,-11.5 C33,-13 35,4 33,7" stroke="{li}" stroke-width="2.4" fill="none" stroke-linecap="round"/>')
    band = (f'<path d="M-26,-4 Q0,1 26,-4 L26,4 Q0,9 -26,4Z" fill="{CREAM}"/>'
            + "".join(f'<circle cx="{x}" cy="{0.5+abs(x)*-0.08+3}" r="1.5" fill="{li}"/>' for x in (-14, -5, 4, 13)))
    body = toon(d, "cup", rimw=2.6, off=(-3, -1), k=.9, light=(-12, -6, 7, 26, 0), extra=band, spec=(-14, -12, 2, 6, 0))
    top = (f'<ellipse cx="0" cy="-22" rx="22" ry="6.5" fill="{sh}" stroke="{CREAM}" stroke-width="3"/>'
           f'<ellipse cx="0" cy="-20.6" rx="17.5" ry="4.3" fill="{HOLE}"/>')
    return f'<g filter="url(#tex)">{handle}{body}{top}</g>'

def spoon():
    d = ("M-56,0 Q-56,-5 -50,-5 L12,-3 Q20,-3 22,-6 A22,14 0 1 1 22,6 Q20,3 12,3 L-50,5 Q-56,5 -56,0 Z")
    sh, mid, li = P["spoon"]
    bowl = (f'<ellipse cx="38" cy="1" rx="15" ry="8.5" fill="{sh}"/>'
            f'<path d="M30,7 Q42,10 51,3" stroke="{li}" stroke-width="2.6" fill="none" stroke-linecap="round"/>')
    body = toon(d, "spoon", rimw=2.4, off=(-1.5, -2), k=.97, light=(-15, -4, 34, 2.2, 1), extra=bowl, spec=(-40, -2.2, 6, 1.2, 1))
    return f'<g filter="url(#tex)" transform="rotate(-27)">{body}</g>'

def plate():
    sh, mid, li = P["plate"]
    ssh, smid, sli = P["side"]
    cid = uid()
    return (f'<g filter="url(#tex)">'
            f'<ellipse cx="0" cy="6" rx="85" ry="30" fill="{ssh}" stroke="{CREAM}" stroke-width="5" paint-order="stroke"/>'
            f'<clipPath id="{cid}"><ellipse cx="0" cy="0" rx="85" ry="29"/></clipPath>'
            f'<ellipse cx="0" cy="0" rx="85" ry="29" fill="{sh}"/>'
            f'<g clip-path="url(#{cid})">'
            f'<ellipse cx="-4" cy="-3" rx="84" ry="27" fill="{mid}"/>'
            f'<ellipse cx="-30" cy="-14" rx="60" ry="12" fill="{li}"/>'
            f'<ellipse cx="0" cy="1" rx="71" ry="23.5" fill="none" stroke="#2E7CF0" stroke-width="4.5"/>'
            + "".join(f'<circle cx="{78*math.cos(a):.1f}" cy="{26.5*math.sin(a):.1f}" r="1.7" fill="#2E7CF0"/>' for a in [i*math.pi/9 for i in range(18)])
            + f'<ellipse cx="0" cy="2" rx="52" ry="16" fill="{sh}"/>'
            f'<ellipse cx="4" cy="4" rx="48" ry="13.5" fill="{mid}"/>'
            f'<path d="M30,12 Q46,8 50,0" stroke="{li}" stroke-width="3" fill="none" stroke-linecap="round"/>'
            f'<ellipse cx="0" cy="0" rx="85" ry="29" fill="none" stroke="{RIMLIGHT}" stroke-width="3" transform="translate(2,2)"/>'
            f'<ellipse cx="-52" cy="-15" rx="10" ry="2.6" fill="#FFFDF6" transform="rotate(-8 -52 -15)"/>'
            f'</g></g>')

def bowl():
    sh, mid, li = P["bowl"]
    d = "M-48,-14 C-48,18 -26,33 0,33 C26,33 48,18 48,-14 Z"
    dots = "".join(f'<circle cx="{x}" cy="{8+abs(x)*0.02-(abs(x)/48)**2*10:.1f}" r="2.6" fill="{CREAM}"/>' for x in (-36, -24, -12, 0, 12, 24, 36))
    foot = (f'<ellipse cx="0" cy="32" rx="18" ry="5.5" fill="{sh}" stroke="{CREAM}" stroke-width="2.4"/>')
    body = toon(d, "bowl", rimw=2.6, off=(-3, -2), k=.9, light=(-26, 0, 12, 22, 20), extra=dots, spec=(-34, -2, 2.6, 7, 25))
    rim = (f'<ellipse cx="0" cy="-14" rx="48" ry="13" fill="{sh}" stroke="{CREAM}" stroke-width="3.6"/>'
           f'<path d="M-40,-12 Q0,6 40,-12 Q0,-4 -40,-12Z" fill="{mid}"/>'
           f'<path d="M14,-20 Q36,-20 42,-14" stroke="{li}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    return f'<g filter="url(#tex)">{foot}{body}{rim}</g>'

# ---------------------------------------------------------------- tutor sun
def star_d(R, r, n=5, rot=-90):
    pts = []
    for i in range(n*2):
        a = math.radians(rot + i*180/n)
        rr = R if i % 2 == 0 else r
        pts.append(f"{rr*math.cos(a):.2f},{rr*math.sin(a):.2f}")
    return "M" + " L".join(pts) + " Z"

def puffy_star(x, y, R, pal="sun", rotate=0):
    sh, mid, li = P[pal]
    d = star_d(R, R*.5)
    return (f'<g transform="translate({x},{y}) rotate({rotate})">'
            f'<path d="{d}" fill="{CREAM}" stroke="{CREAM}" stroke-width="{R*.62:.1f}" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="{sh}" stroke="{sh}" stroke-width="{R*.36:.1f}" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="{mid}" stroke="{mid}" stroke-width="{R*.3:.1f}" stroke-linejoin="round" transform="translate({-R*.08:.1f},{-R*.1:.1f}) scale(.82)"/>'
            f'<path d="{d}" fill="{li}" stroke="{li}" stroke-width="{R*.2:.1f}" stroke-linejoin="round" transform="translate({-R*.2:.1f},{-R*.22:.1f}) scale(.42)"/>'
            f'</g>')

def sun(state="idle", s=1.0):
    sh, mid, li = P["sun"]
    ray_r = {"idle": 19.5, "speak": 22, "praise": 24}[state]
    rays = []
    for i in range(8):
        a = i*45 + (22.5 if state == "praise" else 0)
        rays.append(f'<g transform="rotate({a}) translate({ray_r},0)">'
                    f'<path d="M-4,-6.5 Q3,-4.5 8,-1.4 Q10.5,0 8,1.4 Q3,4.5 -4,6.5 Z" fill="{sh}" stroke="{CREAM}" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke"/>'
                    f'<path d="M-4,-5.5 Q2,-4 6.5,-1.6 Q3,-.6 -4,0 Z" fill="{li}"/></g>')
    body = toon("M0,-15 A15,15 0 1 1 0,15 A15,15 0 1 1 0,-15 Z", "sun", rimw=2.4, off=(-2, -2), k=.9,
                light=(-6, -7, 7, 5, -30), spec=(-8, -8, 2.4, 1.4, -35),
                extra=f'<circle cx="-9.5" cy="4.5" r="2.4" fill="{P["rose"][1]}" opacity=".8"/><circle cx="9.5" cy="4.5" r="2.4" fill="{P["rose"][1]}" opacity=".8"/>')
    if state == "idle":
        face = (f'<ellipse cx="-5" cy="-2" rx="2" ry="2.7" fill="{HOLE}"/><ellipse cx="5" cy="-2" rx="2" ry="2.7" fill="{HOLE}"/>'
                f'<path d="M-3.5,4.5 Q0,7.5 3.5,4.5" stroke="{HOLE}" stroke-width="1.9" fill="none" stroke-linecap="round"/>')
    elif state == "speak":
        face = (f'<ellipse cx="-5" cy="-3" rx="2" ry="2.7" fill="{HOLE}"/><ellipse cx="5" cy="-3" rx="2" ry="2.7" fill="{HOLE}"/>'
                f'<ellipse class="talk" cx="0" cy="5" rx="3.2" ry="3.4" fill="{HOLE}"/>')
    else:
        face = (f'<path d="M-7.5,-1.5 Q-5,-5.5 -2.5,-1.5 M2.5,-1.5 Q5,-5.5 7.5,-1.5" stroke="{HOLE}" stroke-width="2" fill="none" stroke-linecap="round"/>'
                f'<path d="M-5.5,2.5 Q0,3.5 5.5,2.5 Q4,9 0,9 Q-4,9 -5.5,2.5Z" fill="{HOLE}"/>')
    halo = f'<circle r="{48 if state!="idle" else 32}" fill="url(#sunHalo)" opacity="{.95 if state!="idle" else .6}"/>'
    extra = ""
    if state == "speak":
        for side in (-1, 1):
            for i, rr in enumerate((36, 47, 58)):
                a = math.radians(32)
                x1, y1 = side*rr*math.cos(a), -rr*math.sin(a)
                x2, y2 = side*rr*math.cos(a), rr*math.sin(a)
                sweep = 1 if side == 1 else 0
                arc = f"M{x1:.1f},{y1:.1f} A{rr},{rr} 0 0 {sweep} {x2:.1f},{y2:.1f}"
                extra += (f'<g class="wave" style="animation-delay:{i*0.22:.2f}s">'
                          f'<path d="{arc}" stroke="{CREAM}" stroke-width="7.5" fill="none" stroke-linecap="round"/>'
                          f'<path d="{arc}" stroke="{sh}" stroke-width="4.2" fill="none" stroke-linecap="round"/>'
                          f'<path d="{arc}" stroke="{li}" stroke-width="1.8" fill="none" stroke-linecap="round" transform="translate({-side*1},-1)"/></g>')
    if state == "praise":
        extra += puffy_star(0, -47, 9, "sun", 8) + puffy_star(-27, -34, 4.5, "rose", -12) + puffy_star(28, -33, 4, "cup", 18)
        extra += f'<circle cx="-34" cy="-14" r="2.2" fill="{P["bowl"][2]}"/><circle cx="36" cy="-12" r="2" fill="{P["spoon"][2]}"/>'
    bob = ' class="breathe"' if state == "speak" else (' class="hop"' if state == "praise" else "")
    return (f'<g transform="scale({s})">{halo}{ground(22, 6, sh, 18)}{extra}'
            f'<g{bob}><g filter="url(#tex)">{"".join(rays)}{body}</g>{face}</g></g>')

# ---------------------------------------------------------------- controls: chunky toon pucks
def icon_repeat(r):
    rr = r*.42
    a1, a2 = math.radians(-60), math.radians(220)
    x1, y1 = rr*math.cos(a1), rr*math.sin(a1)
    x2, y2 = rr*math.cos(a2), rr*math.sin(a2)
    return (f'<path d="M{x1:.1f},{y1:.1f} A{rr:.1f},{rr:.1f} 0 1 1 {x2:.1f},{y2:.1f}" stroke="{HOLE}" stroke-width="{r*.17:.1f}" fill="none" stroke-linecap="round"/>'
            f'<path d="M{x1+r*.28:.1f},{y1-r*.04:.1f} L{x1-r*.04:.1f},{y1+r*.3:.1f} L{x1-r*.12:.1f},{y1-r*.2:.1f} Z" fill="{HOLE}" stroke="{HOLE}" stroke-width="{r*.06:.1f}" stroke-linejoin="round"/>')

def icon_snail(r):
    k = r/35
    return (f'<g transform="scale({k:.3f})">'
            f'<path d="M-22,10 L18,10 Q24,10 24,4 L24,-6" stroke="{HOLE}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M22,-6 L18,-15 M26,-6 L29,-15" stroke="{HOLE}" stroke-width="3.2" stroke-linecap="round"/>'
            f'<circle cx="-2" cy="-4" r="13" fill="none" stroke="{HOLE}" stroke-width="6"/>'
            f'<path d="M-2,-4 m0,-5 a5,5 0 1 1 -4,8" stroke="{HOLE}" stroke-width="3.6" fill="none" stroke-linecap="round"/></g>')

def puck(r, pal, icon, state="idle"):
    sh, mid, li = P[pal]
    ssh, smid, sli = P["side"]
    ry = r*.6
    h = {"idle": r*.24, "aimed": r*.3, "pressed": r*.09}[state]
    lift = {"idle": 0, "aimed": -r*.16, "pressed": r*.1}[state]
    top = f"M{-r},0 A{r},{ry} 0 1 1 {r},0 A{r},{ry} 0 1 1 {-r},0 Z"
    side = f"M{-r},0 L{-r},{h} A{r},{ry} 0 0 0 {r},{h} L{r},0 Z"
    cid = uid()
    out = [ground(r*1.05, ry*.9, mid, h + 2 - lift*0)]
    if state == "aimed":
        out.append(f'<ellipse cx="0" cy="{h+3}" rx="{r*1.3:.1f}" ry="{ry*1.25:.1f}" fill="none" stroke="{CREAM}" stroke-width="3" opacity=".9"/>'
                   f'<ellipse cx="0" cy="{h/2}" rx="{r*1.25:.1f}" ry="{ry*1.25:.1f}" fill="{li}" opacity=".35" filter="url(#b10)"/>')
    out.append(f'<g transform="translate(0,{lift:.1f})" filter="url(#tex)">')
    out.append(f'<clipPath id="{cid}"><path d="{side}"/></clipPath>'
               f'<path d="{side}" fill="{ssh}" stroke="{CREAM}" stroke-width="5" paint-order="stroke"/>'
               f'<g clip-path="url(#{cid})"><rect x="{-r}" y="0" width="{r*.9:.1f}" height="{h+ry}" fill="{smid}"/>'
               f'<rect x="{-r*.85:.1f}" y="0" width="{r*.35:.1f}" height="{h+ry}" fill="{sli}"/></g>')
    out.append(toon(top, (sh, li if state == "aimed" else mid, "#FFFFFF" if state == "aimed" else li), rimw=2.5, off=(-r*.06, -r*.05), k=.92,
                    light=(-r*.35, -ry*.4, r*.4, ry*.28, -15), rimlight=1.4,
                    extra=f'<g transform="scale(1,.62)">{icon(r)}</g>'))
    out.append('</g>')
    if state == "pressed":
        out.append(puffy_star(-r*1.05, -r*.55, r*.17, "sun", 10) + puffy_star(r*1.1, -r*.35, r*.13, "rose", -10)
                   + f'<circle cx="{r*.7:.1f}" cy="{-r*.95:.1f}" r="{r*.06:.1f}" fill="{CREAM}"/><circle cx="{-r*.5:.1f}" cy="{-r*1.0:.1f}" r="{r*.05:.1f}" fill="{li}"/>')
    return "".join(out)

def cog_d(R, r_in, teeth=8):
    pts = []
    for i in range(teeth):
        a0 = 2*math.pi*i/teeth
        for f, rr in ((-.27, r_in), (-.16, R), (.16, R), (.27, r_in)):
            a = a0 + f*2*math.pi/teeth
            pts.append((rr*math.cos(a), rr*math.sin(a)))
    return "M" + " L".join(f"{x:.2f},{y:.2f}" for x, y in pts) + " Z"

def gear(r, state="idle"):
    sh, mid, li = P["spoon"]
    lift = {"idle": 0, "aimed": -4, "pressed": 2}[state]
    h = {"idle": 5, "aimed": 6, "pressed": 2}[state]
    d = cog_d(r, r*.74)
    out = [ground(r*1.0, r*.5, mid, h + 2)]
    if state != "idle":
        out.append(f'<ellipse cx="0" cy="{h+3}" rx="{r*1.35:.1f}" ry="{r*.75:.1f}" fill="none" stroke="{CREAM}" stroke-width="2.6" opacity=".9"/>'
                   f'<ellipse cx="0" cy="0" rx="{r*1.3:.1f}" ry="{r*.8:.1f}" fill="{li}" opacity=".35" filter="url(#b10)"/>')
    out.append(f'<g transform="translate(0,{lift})" filter="url(#tex)">')
    # extrusion: stacked cream copies make the card-core side
    for i in range(int(h), 0, -1):
        out.append(f'<path d="{d}" transform="translate(0,{i}) scale(1,.6)" fill="{P["side"][1] if i<h else CREAM}" stroke="{CREAM}" stroke-width="{3 if i==h else 0}" stroke-linejoin="round"/>')
    ring = f'<ellipse cx="0" cy="0" rx="{r*.34:.1f}" ry="{r*.34:.1f}" fill="{HOLE}"/>'
    out.append(f'<g transform="scale(1,.6)">' + toon(d, (sh, li if state != "idle" else mid, "#FFFFFF" if state != "idle" else li),
                                                    rimw=2.2, off=(-1.5, -1.5), k=.93, light=(-r*.35, -r*.35, r*.4, r*.3, -30), rimlight=1.2, extra=ring) + '</g>')
    out.append('</g>')
    if state == "pressed":
        out.append(puffy_star(-r*1.1, -r*.7, r*.22, "sun", 10) + puffy_star(r*1.15, -r*.5, r*.17, "rose", -10))
    return "".join(out)

# ---------------------------------------------------------------- hints, glow, sparkle
def word_card(text, w, stalk=26, s=1.0):
    """Chunky toon sign on a stalk. Board = empty frame (tube border); text is light on empty."""
    sh, mid, li = P["stem"]
    h = 46
    x0, y0 = -w/2, -stalk - h
    out = [f'<g transform="scale({s})" filter="url(#tex)">']
    # stalk: rounded tube
    out.append(f'<path d="M0,0 L0,{-stalk}" stroke="{CREAM}" stroke-width="8" stroke-linecap="round"/>'
               f'<path d="M0,0 L0,{-stalk}" stroke="{sh}" stroke-width="5" stroke-linecap="round"/>'
               f'<path d="M-1,-3 L-1,{-stalk}" stroke="{li}" stroke-width="1.6" stroke-linecap="round"/>'
               f'<circle cx="0" cy="0" r="4" fill="{mid}" stroke="{CREAM}" stroke-width="2"/>')
    # board thickness (paper-core edge) then frame
    out.append(f'<rect x="{x0+2}" y="{y0+5}" width="{w}" height="{h}" rx="16" fill="none" stroke="{CREAM}" stroke-width="9"/>'
               f'<rect x="{x0+2}" y="{y0+5}" width="{w}" height="{h}" rx="16" fill="none" stroke="{P["side"][0]}" stroke-width="5"/>'
               f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="16" fill="none" stroke="{CREAM}" stroke-width="10"/>'
               f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="16" fill="none" stroke="{sh}" stroke-width="6"/>'
               f'<rect x="{x0-1}" y="{y0-1}" width="{w}" height="{h}" rx="16" fill="none" stroke="{mid}" stroke-width="3.4"/>'
               f'<path d="M{x0+10},{y0-1.6} L{x0+w*0.55},{y0-1.6}" stroke="{li}" stroke-width="1.8" stroke-linecap="round"/>'
               f'<circle cx="{x0+w-9}" cy="{y0+8}" r="2.4" fill="{P["sun"][2]}"/>')
    ty = y0 + h/2 + 9
    out.append(f'<text x="1.6" y="{ty+2.2}" text-anchor="middle" class="card" fill="{mid}">{text}</text>'
               f'<text x="0" y="{ty}" text-anchor="middle" class="card" fill="{INK}">{text}</text>')
    out.append('</g>')
    return "".join(out)

def glow_burst(R=62, n=11):
    sh, mid, li = P["sun"]
    rays = []
    for i in range(n):
        a = i*360/n
        L = R if i % 2 == 0 else R*.78
        rays.append(f'<g transform="rotate({a})"><path d="M30,-5.5 Q{L},-2 {L+2},0 Q{L},2 30,5.5 Q27,0 30,-5.5Z" fill="{mid}" stroke="{CREAM}" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"/>'
                    f'<path d="M32,-3 Q{L-6},-1 {L-4},0" stroke="{li}" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>')
    return (f'<circle r="{R*1.25}" fill="url(#glowHalo)"/>'
            f'<g class="spin" filter="url(#tex)">{"".join(rays)}</g>')

def sparkle(scale=1.0):
    g = [f'<g transform="scale({scale})">', f'<circle r="70" fill="url(#sparkHalo)"/>']
    g.append(puffy_star(-46, -40, 11, "sun", -8))
    g.append(puffy_star(44, -52, 9, "rose", 14))
    g.append(puffy_star(60, -8, 6.5, "cup", 4))
    g.append(puffy_star(-62, -6, 6, "bowl", -14))
    g.append(puffy_star(6, -72, 7, "sun", 20))
    for x, y, r, c in ((-24, -62, 2.6, CREAM), (28, -26, 2.2, P["sun"][2]), (-36, -18, 2, P["spoon"][2]), (70, -36, 2.4, CREAM),
                       (-74, -30, 2.2, P["rose"][2]), (22, -84, 2, P["bowl"][2])):
        g.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" class="twinkle"/>')
    for x, y in ((-12, -92), (52, -78), (-66, -56)):
        g.append(f'<path d="M{x},{y-6} L{x},{y+6} M{x-6},{y} L{x+6},{y}" stroke="{CREAM}" stroke-width="2.4" stroke-linecap="round" class="twinkle"/>')
    # chunky confetti curls
    for x, y, rot, pal in ((-30, -88, 20, "spoon"), (36, -96, -30, "bowl"), (-84, -44, 60, "sun"), (82, -60, -50, "rose")):
        sh, mid, li = P[pal]
        g.append(f'<path d="M{x-6},{y} q3,-5 6,0 t6,0" transform="rotate({rot} {x} {y})" stroke="{CREAM}" stroke-width="5.4" fill="none" stroke-linecap="round"/>'
                 f'<path d="M{x-6},{y} q3,-5 6,0 t6,0" transform="rotate({rot} {x} {y})" stroke="{mid}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    g.append('</g>')
    return "".join(g)

# ---------------------------------------------------------------- language panel
def lang_button(cx, cy, w, h, label, state):
    sh, mid, li = {"current": P["sun"], "hover": P["cup"], "idle": P["spoon"]}[state]
    lift = -5 if state == "hover" else 0
    x0, y0 = cx - w/2, cy - h/2 + lift
    out = []
    if state == "hover":
        out.append(f'<rect x="{x0-8}" y="{y0-4}" width="{w+16}" height="{h+16}" rx="26" fill="{li}" opacity=".35" filter="url(#b10)"/>'
                   f'<rect x="{x0-5}" y="{cy-h/2-1}" width="{w+10}" height="{h+10}" rx="24" fill="none" stroke="{CREAM}" stroke-width="2.4" opacity=".85"/>')
    out.append(f'<g filter="url(#tex)">'
               f'<rect x="{x0+1.5}" y="{y0+4}" width="{w}" height="{h}" rx="20" fill="none" stroke="{CREAM}" stroke-width="7"/>'
               f'<rect x="{x0+1.5}" y="{y0+4}" width="{w}" height="{h}" rx="20" fill="none" stroke="{P["side"][0]}" stroke-width="3.2"/>'
               f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="20" fill="none" stroke="{CREAM}" stroke-width="{10 if state!="idle" else 8}"/>'
               f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="20" fill="none" stroke="{sh}" stroke-width="{6 if state!="idle" else 4.4}"/>'
               f'<rect x="{x0-1}" y="{y0-1}" width="{w}" height="{h}" rx="20" fill="none" stroke="{mid if state!="hover" else li}" stroke-width="{3.2 if state!="idle" else 2.4}"/>'
               f'<path d="M{x0+12},{y0-1.6} L{x0+w*.5},{y0-1.6}" stroke="{li}" stroke-width="1.6" stroke-linecap="round"/>'
               f'</g>')
    ty = y0 + h/2 + 7.5
    out.append(f'<text x="{cx+1.4}" y="{ty+1.8}" text-anchor="middle" class="lang" fill="{mid}">{label}</text>'
               f'<text x="{cx}" y="{ty}" text-anchor="middle" class="lang" fill="{INK}">{label}</text>')
    if state == "current":
        out.append(f'<g transform="translate({x0+w-4},{y0+4}) scale(.42)">{sun_badge()}</g>')
    return "".join(out)

def sun_badge():
    sh, mid, li = P["sun"]
    rays = "".join(f'<g transform="rotate({i*45}) translate(19,0)"><ellipse rx="6" ry="4.4" fill="{mid}" stroke="{CREAM}" stroke-width="3" paint-order="stroke"/></g>' for i in range(8))
    return (f'{rays}<circle r="15" fill="{mid}" stroke="{CREAM}" stroke-width="4" paint-order="stroke"/>'
            f'<circle cx="-3" cy="-4" r="8" fill="{li}"/>'
            f'<ellipse cx="-5" cy="-1" rx="2.2" ry="3" fill="{HOLE}"/><ellipse cx="5" cy="-1" rx="2.2" ry="3" fill="{HOLE}"/>'
            f'<path d="M-4,5 Q0,9 4,5" stroke="{HOLE}" stroke-width="2.2" fill="none" stroke-linecap="round"/>')

def lang_panel(hover="Português"):
    cx, cy, W, H = 1360, 520, 300, 184
    sh, mid, li = P["spoon"]
    out = []
    # bead thread down to the gear
    y = cy + H/2 + 14
    i = 0
    while y < 812:
        r = 4.6 - i*0.15
        out.append(f'<circle cx="1385" cy="{y:.1f}" r="{r+1.8:.1f}" fill="{CREAM}"/><circle cx="1385" cy="{y:.1f}" r="{r:.1f}" fill="{sh}"/><circle cx="{1385-1.3}" cy="{y-1.3:.1f}" r="{r*.45:.1f}" fill="{li}"/>')
        y += 17; i += 1
    x0, y0 = cx - W/2, cy - H/2
    out.append(f'<rect x="{x0-10}" y="{y0-10}" width="{W+20}" height="{H+20}" rx="40" fill="{mid}" opacity=".18" filter="url(#b10)"/>'
               f'<g filter="url(#tex)">'
               f'<rect x="{x0+2}" y="{y0+5}" width="{W}" height="{H}" rx="32" fill="none" stroke="{CREAM}" stroke-width="10"/>'
               f'<rect x="{x0+2}" y="{y0+5}" width="{W}" height="{H}" rx="32" fill="none" stroke="{P["side"][0]}" stroke-width="5"/>'
               f'<rect x="{x0}" y="{y0}" width="{W}" height="{H}" rx="32" fill="none" stroke="{CREAM}" stroke-width="12"/>'
               f'<rect x="{x0}" y="{y0}" width="{W}" height="{H}" rx="32" fill="none" stroke="{sh}" stroke-width="7.5"/>'
               f'<rect x="{x0-1.2}" y="{y0-1.2}" width="{W}" height="{H}" rx="32" fill="none" stroke="{mid}" stroke-width="4"/>'
               f'<path d="M{x0+22},{y0-2.2} L{x0+W*.45},{y0-2.2}" stroke="{li}" stroke-width="2" stroke-linecap="round"/>'
               f'</g>')
    bw, bh = 130, 66
    for (label, dx, dy) in (("English", -69, -40), ("Slovenščina", 69, -40), ("Português", -69, 40), ("Deutsch", 69, 40)):
        st = "current" if label == "English" else ("hover" if label == hover else "idle")
        out.append(lang_button(cx+dx, cy+dy, bw, bh, label, st))
    return "".join(out)

# ---------------------------------------------------------------- shared defs/css
FONT = "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT,WONK@9..144,300..900,0..100,0..1&family=Nunito:wght@400..800&display=swap"
DEFS = f'''<defs>
<filter id="tex" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .9  .55 0 0 0 -.3" result="fleck"/>
  <feComposite in="fleck" in2="SourceAlpha" operator="in" result="f2"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="11" result="m"/>
  <feColorMatrix in="m" type="matrix" values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .85  .6 0 0 0 -.26" result="mott"/>
  <feComposite in="mott" in2="SourceAlpha" operator="in" result="m2"/>
  <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="m2"/><feMergeNode in="f2"/></feMerge>
</filter>
<filter id="b6" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="b10" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
<radialGradient id="sunHalo"><stop offset="0" stop-color="#FFB000" stop-opacity=".75"/><stop offset=".45" stop-color="#FF9A00" stop-opacity=".28"/><stop offset="1" stop-color="#FF8A00" stop-opacity="0"/></radialGradient>
<radialGradient id="glowHalo"><stop offset="0" stop-color="#FFD85E" stop-opacity=".9"/><stop offset=".4" stop-color="#FFB000" stop-opacity=".45"/><stop offset="1" stop-color="#FF8A00" stop-opacity="0"/></radialGradient>
<radialGradient id="sparkHalo"><stop offset="0" stop-color="#FFD85E" stop-opacity=".55"/><stop offset=".5" stop-color="#FF5C9A" stop-opacity=".14"/><stop offset="1" stop-color="#FF5C9A" stop-opacity="0"/></radialGradient>
</defs>'''

CSS = '''html,body{margin:0;background:#000}
.frame{position:relative;width:1600px;height:900px;overflow:hidden;transform-origin:0 0}
.frame>img.room{position:absolute;inset:0;width:100%;height:100%}
.lens{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}
.lens svg{position:absolute;inset:0}
text.card{font-family:'Fraunces',serif;font-weight:800;font-size:27px;font-variation-settings:'SOFT' 100,'WONK' 1,'opsz' 72;letter-spacing:.2px}
text.lang{font-family:'Fraunces',serif;font-weight:750;font-size:18.5px;font-variation-settings:'SOFT' 100,'WONK' 1,'opsz' 48}
@keyframes wave{0%,100%{opacity:1}55%{opacity:.35}}
@keyframes breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.07,1.04)}}
@keyframes hop{0%,100%{transform:translateY(0) scale(1)}40%{transform:translateY(-6px) scale(.96,1.05)}70%{transform:translateY(0) scale(1.06,.94)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes twinkle{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes talk{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}
.wave{animation:wave 1.3s ease-in-out infinite}
.breathe{transform-box:fill-box;transform-origin:50% 80%;animation:breathe 1.3s ease-in-out infinite}
.hop{transform-box:fill-box;transform-origin:50% 100%;animation:hop 1.6s ease-in-out infinite}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 36s linear infinite}
.twinkle{animation:twinkle 1.1s ease-in-out infinite}
.talk{transform-box:fill-box;transform-origin:center;animation:talk .32s ease-in-out infinite}
'''
FIT = "<script>const f=document.querySelector('.frame');const fit=()=>{const s=Math.min(innerWidth/1600,innerHeight/900);f.style.transform=`scale(${s})`};addEventListener('resize',fit);fit();</script>"

def at(x, y, content, rot=0):
    return f'<g transform="translate({x},{y}){f" rotate({rot})" if rot else ""}">{content}</g>'

def scene_page(title, body):
    return (f'<!doctype html><html><head><meta charset="utf-8"><title>Naredim · Storybook Toon · {title}</title>'
            f'<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="{FONT}">'
            f'<style>{CSS}</style></head><body><div class="frame"><img class="room" src="../../shared/backdrop.svg" alt=""><div class="lens">'
            f'<svg width="1600" height="900" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">{DEFS}{body}</svg>'
            f'</div></div>{FIT}</body></html>')

def table(skip=(), apple_glow=False, gear_state="idle", sun_state="idle"):
    b = []
    b.append(at(980, 670, ground(88, 31, P["plate"][1], 8) + plate()))
    b.append(at(1160, 640, ground(50, 12, P["bowl"][1], 34) + bowl()))
    b.append(at(670, 640, ground(26, 8, P["cup"][1], 31) + cup()))
    b.append(at(800, 735, f'<g transform="rotate(-27)">{ground(54, 7, P["spoon"][1], 3)}</g>' + spoon()))
    if "apple" not in skip:
        a = (glow_burst() if apple_glow else "") + ground(27, 7, P["apple"][1], 22) + apple(apple_glow)
        b.append(at(520, 690, a))
    b.append(at(300, 815, sun(sun_state)))
    b.append(at(1180, 835, puck(35, "cup", icon_repeat)))
    b.append(at(1290, 835, puck(35, "slow", icon_snail)))
    b.append(at(1385, 840, gear(22.5, gear_state)))
    return "".join(b)

def write(name, text):
    with open(os.path.join(OUT, name), "w") as fh:
        fh.write(text)

# ---------------------------------------------------------------- pages
write("start.html", scene_page("start", table(sun_state="speak")))

hint = table(apple_glow=True)
hint += at(520, 660, word_card("apple", 118))
hint += at(980, 645, word_card("plate", 110))
write("hint.html", scene_page("hint", hint))

rew = table(skip=("apple",), sun_state="praise")
rew += at(980, 652, apple() + at(0, 2, sparkle(1.0)))
write("reward.html", scene_page("reward", rew))

lang = table(gear_state="pressed") + lang_panel()
write("language.html", scene_page("language", lang))

# ---------------------------------------------------------------- objects sheet
def tile(content, w=170, h=150, vb=None, label=""):
    vb = vb or f"{-w/2} {-h/2} {w} {h}"
    svg = f'<svg viewBox="{vb}" width="{w}" height="{h}" xmlns="http://www.w3.org/2000/svg">{content}</svg>'
    return (f'<figure><div class="pair"><div class="t blk">{svg}</div><div class="t gry"><div class="add">{svg}</div></div></div>'
            f'<figcaption>{label}</figcaption></figure>')

def sc(content, s=2.4, y=0):
    return f'<g transform="translate(0,{y}) scale({s})">{content}</g>'

sheet = []
sheet.append('<section><h2>Objects</h2><div class="row">')
sheet.append(tile(sc(ground(27, 7, P["apple"][1], 22) + apple(), 2.1, 8), label="Apple · chunky toon, leaf and stem, cream rim"))
sheet.append(tile(sc(ground(26, 8, P["cup"][1], 31) + cup(), 1.9, -8), label="Cup · cream band, cut opening, fat handle"))
sheet.append(tile(sc(f'<g transform="rotate(-27)">{ground(54, 7, P["spoon"][1], 3)}</g>' + spoon(), 1.25, 0), label="Spoon · oversized bowl, lies flat"))
sheet.append(tile(sc(ground(88, 31, P["plate"][1], 8) + plate(), .9, 0), label="Plate · thick cream plate, painted sky ring"))
sheet.append(tile(sc(ground(50, 12, P["bowl"][1], 34) + bowl(), 1.35, -6), label="Bowl · teal, cream polka band"))
sheet.append('</div></section>')

sheet.append('<section><h2>Tutor: a small toon sun</h2><div class="row">')
sheet.append(tile(sc(sun("idle"), 2.0, 6), label="Idle · rays tucked, soft breath"))
sheet.append(tile(sc(sun("speak"), 1.6, 6), label="Speaking · mouth moves, toon sound arcs"))
sheet.append(tile(sc(sun("praise"), 1.6, 22), label="Praise · happy eyes, hop, a star pops"))
sheet.append('</div></section>')

sheet.append('<section><h2>Controls: chunky toon pucks</h2><div class="row">')
for st in ("idle", "aimed", "pressed"):
    sheet.append(tile(sc(puck(35, "cup", icon_repeat, st), 1.5, 0), label=f"Repeat · {st}"))
for st in ("idle", "aimed", "pressed"):
    sheet.append(tile(sc(puck(35, "slow", icon_snail, st), 1.5, 0), label=f"Slower · {st}"))
for st in ("idle", "aimed", "pressed"):
    sheet.append(tile(sc(gear(22.5, st), 1.9, 0), label=f"Gear · {st}"))
sheet.append('</div></section>')

sheet.append('<section><h2>Hints and reward</h2><div class="row">')
sheet.append(tile(sc(word_card("jabolko", 140), 1.35, 70), w=230, label="Word card on a stalk (hint step 2)"))
sheet.append(tile(sc(glow_burst() + ground(27, 7, P["apple"][1], 22) + apple(True), 1.25, 0), w=230, label="Glow (hint step 3): puffy sun rays"))
sheet.append(tile(sc(sparkle(), 1.15, 40), w=230, label="Sparkle: puffy stars and confetti curls"))
sheet.append(tile(sc(lang_button(0, 0, 124, 66, "English", "current"), 1.2), w=230, label="Language button · current"))
sheet.append(tile(sc(lang_button(0, 0, 124, 66, "Português", "hover"), 1.2), w=230, label="Language button · hand-aimed"))
sheet.append('</div></section>')

swatches = [(CREAM, "Paper rim: the cream cut edge on every object"), (INK, "Ink: all text"),
            ("#FFB000", "Sun: tutor, current language, glow"), ("#FFD85E", "Sun light band, sparkle"),
            ("#E8321E", "Apple mid band"), ("#2E7CF0", "Cup, Repeat, plate ring, hovered"),
            ("#2FB86A", "Slower"), ("#0FAF8A", "Bowl"), ("#8A5CF0", "Spoon, gear, panel frame"),
            ("#FF5C9A", "Cheeks, sparkle"), ("#D9892E", "Card stalk and frame"), ("#F0CF98", "Side band: object thickness"),
            ("#000000", "Cut-outs: eyes, icons, openings")]
sw = "".join(f'<div class="sw"><i style="background:{h}"></i><b>{h}</b> {u}</div>' for h, u in swatches)

glyphs = json.load(open(os.path.join(HERE, "glyphs.json")))

def wordmark():
    """Fraunces (Soft, Wonk) outlines reused from round 1, given a toon extrusion and cel band."""
    out = []
    sh, mid, li = P["sun"]
    for rot, d in glyphs:
        cid = uid()
        g = [f'<g transform="{rot}">']
        for i in range(7, 0, -1):  # extrusion: cream card core, then amber side
            col = CREAM if i == 7 else ("#F0CF98" if i > 3 else "#E0B878")
            g.append(f'<path d="{d}" transform="translate({i*0.55:.2f},{i*0.8:.2f})" fill="{col}" stroke="{CREAM if i==7 else "none"}" stroke-width="5" stroke-linejoin="round"/>')
        g.append(f'<clipPath id="{cid}"><path d="{d}"/></clipPath>')
        g.append(f'<path d="{d}" fill="#FFE2A8" stroke="{CREAM}" stroke-width="4" paint-order="stroke" stroke-linejoin="round"/>')
        g.append(f'<g clip-path="url(#{cid})"><path d="{d}" fill="{INK}" transform="translate(-1.6,-2.2)"/>'
                 f'<rect x="-20" y="-28" width="520" height="30" fill="#FFD27A" opacity=".55"/></g>')
        g.append('</g>')
        out.append("".join(g))
    ribbon = (f'<path d="M6,18 C120,28 300,8 456,20" fill="none" stroke="{CREAM}" stroke-width="10" stroke-linecap="round"/>'
              f'<path d="M6,18 C120,28 300,8 456,20" fill="none" stroke="#C2120A" stroke-width="6.5" stroke-linecap="round"/>'
              f'<path d="M8,16 C120,26 300,6 452,18" fill="none" stroke="#FF6E48" stroke-width="2.2" stroke-linecap="round"/>')
    badge = f'<g transform="translate(340,-78) scale(.95)" filter="url(#tex)">{sun_badge()}</g>'
    return ribbon + "".join(out) + badge

logo_svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -118 500 156" width="1000" height="312" role="img" aria-label="Naredim">'
            f'<title>Naredim</title>{DEFS}{wordmark()}</svg>')
write("logo.svg", logo_svg)

objects_html = f'''<!doctype html><html><head><meta charset="utf-8"><title>Naredim · Storybook Toon · objects</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="{FONT}">
<style>{CSS}
body{{background:#17120d;color:#F4E6CC;font-family:'Nunito',sans-serif;padding:22px 26px;width:1548px}}
h1{{font-family:'Fraunces';font-variation-settings:'SOFT' 100,'WONK' 1;font-weight:800;font-size:40px;margin:0 0 4px;color:#FFF4DE}}
h1 small{{font-size:16px;font-weight:600;color:#cbb894}}
h2{{font-family:'Fraunces';font-variation-settings:'SOFT' 100,'WONK' 1;font-weight:750;font-size:23px;color:#FFD85E;margin:22px 0 10px}}
p.lead{{max-width:860px;font-size:14px;line-height:1.5;margin:4px 0 0;color:#d9c8a8}}
.row{{display:flex;flex-wrap:wrap;gap:14px 18px}}
figure{{margin:0}} figcaption{{font-size:12px;color:#c9b693;margin-top:4px}}
.pair{{display:flex;gap:4px}} .t{{border-radius:10px;overflow:hidden;line-height:0}}
.blk{{background:#000}} .gry{{background:#808080}} .add{{mix-blend-mode:plus-lighter;isolation:isolate}}
.add svg,.blk svg{{display:block}}
.type{{display:flex;gap:10px}} .type>div{{flex:1;border-radius:12px;padding:16px 22px;font-family:'Fraunces';font-variation-settings:'SOFT' 100,'WONK' 1;color:#FFFAF0}}
.type .a{{background:#000}} .type .b{{background:#808080}} .type .b>div{{mix-blend-mode:plus-lighter}}
.big{{font-size:56px;font-weight:850;line-height:1}} .mid{{font-size:30px;font-weight:780;margin-top:8px}} .sm{{font-family:'Nunito';font-size:14px;font-weight:600;margin-top:10px;line-height:1.45}}
.sws{{display:flex;flex-wrap:wrap;gap:8px}} .sw{{background:#241c14;border-radius:8px;padding:6px 10px 6px 6px;font-size:12px;display:flex;align-items:center;gap:8px}}
.sw i{{width:24px;height:24px;border-radius:6px;display:inline-block;border:1px solid #fff3}}
.logo{{display:flex;gap:10px}} .logo>div{{border-radius:12px;padding:12px 22px;line-height:0}} .logo img{{width:440px}}
</style></head><body>
<svg width="0" height="0" style="position:absolute">{DEFS}</svg>
<h1>Storybook Toon <small>· key: storytoon · object sheet</small></h1>
<p class="lead">Round-1 Pop-up Storybook, puffed up into chunky toon solids. Each piece is a rounded low-detail 3D form with three cel bands (light, mid, and a saturated "shadow" that is never dark), a bright rim on the lit edge, a faint painted-paper grain, and a <b>cream rim</b> where the paper edge used to be. Details are still <b>cut</b>: eyes, icons and openings are holes. Every tile is shown on black (what the glasses add) and on mid-grey with plus-lighter (how it lands on a real surface).</p>
<section><h2>Wordmark</h2><div class="logo"><div style="background:#000"><img src="logo.svg" alt="Naredim"></div><div style="background:#808080"><img src="logo.svg" alt="" style="mix-blend-mode:plus-lighter"></div></div></section>
{"".join(sheet)}
<section><h2>Type</h2><div class="type"><div class="a"><div class="big">Naredim</div><div class="mid">apple · jabolko · maçã · Apfel</div><div class="sm">Display: Fraunces, Soft 100, Wonk on, 750–850. Word cards 27 px, language buttons 18.5 px; nothing in the lens is smaller than about 3.5 cm tall at arm's length. Toon type gets a 2 px amber extrusion, never a dark outline. Body (docs only): Nunito 600.</div></div>
<div class="b"><div><div class="big">Naredim</div><div class="mid">English · Slovenščina · Português · Deutsch</div><div class="sm">Same specimen over mid-grey with plus-lighter: light ink holds; weights stay at 750 or more so strokes survive the wash.</div></div></div></div></section>
<section><h2>Swatches</h2><div class="sws">{sw}</div></section>
</body></html>'''
write("objects.html", objects_html)
print("ok")
