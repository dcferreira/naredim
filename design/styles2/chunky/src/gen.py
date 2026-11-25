#!/usr/bin/env python3
"""Generator for the 'chunky' round-2 direction (Bean Buddies).
Run: python3 src/gen.py   (from design/styles2/chunky). Writes the html pages + logo.svg next to src/.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)

# ---------------------------------------------------------------- palette
CREAM = "#FFF4DC"   # all text / rims (light, never dark)
PAL = {
    "apple": dict(mid="#B8180E", light="#E8461A", shadow="#8A0636", rim="#FFA070"),
    "cup":   dict(mid="#124ED0", light="#2A86F2", shadow="#2618A6", rim="#7EC4FF"),
    "spoon": dict(mid="#7026CE", light="#9E58F2", shadow="#4C12AE", rim="#D0A8FF"),
    "plate": dict(mid="#C87406", light="#EEA412", shadow="#B03410", rim="#FFD870"),
    "bowl":  dict(mid="#028E68", light="#16BE7C", shadow="#05688C", rim="#7EF0BC"),
    "bean":  dict(mid="#FF8418", light="#FFBE3A", shadow="#EE4A2C", rim="#FFE6A0"),
    "rep":   dict(mid="#1662D8", light="#3896F4", shadow="#2424AE", rim="#90D0FF"),
    "slow":  dict(mid="#18962E", light="#48C43A", shadow="#086E70", rim="#A6F090"),
    "gear":  dict(mid="#7A3CDC", light="#A46CF6", shadow="#5220B8", rim="#D6B8FF"),
    "leaf":  dict(mid="#36B03A", light="#7EE650", shadow="#14866A", rim="#D2FFB0"),
    "stem":  dict(mid="#C66E24", light="#EE9C40", shadow="#A8402C", rim="#FFD0A0"),
}
PINK, STAR = "#FF4E98", "#FFD23A"

_n = [0]
def uid(p="u"):
    _n[0] += 1
    return f"{p}{_n[0]}"

# ---------------------------------------------------------------- toon primitive
def toon(body, c, light_poly, shadow_poly, rim_clip, rim_w=3.5, extra="", marks=""):
    """A cel-shaded blob: mid fill, faceted light band, saturated 'shadow' band, bright rim on the far edge."""
    i = uid("t")
    return (f'<clipPath id="{i}c"><path d="{body}"/></clipPath>'
            f'<clipPath id="{i}r"><path d="{rim_clip}"/></clipPath>'
            f'<path d="{body}" fill="{c["mid"]}"/>'
            f'<g clip-path="url(#{i}c)"><path d="{shadow_poly}" fill="{c["shadow"]}"/>'
            f'<path d="{light_poly}" fill="{c["light"]}"/>{extra}'
            f'<g clip-path="url(#{i}r)"><path d="{body}" fill="none" stroke="{c["rim"]}" stroke-width="{rim_w*2}"/></g>'
            f'{marks}</g>')

def ring(rx, ry, cy=0, op=.22, w=2.2):
    """faint light ground ring (the only grounding an additive display allows)"""
    return f'<ellipse cx="0" cy="{cy}" rx="{rx}" ry="{ry}" fill="none" stroke="{CREAM}" stroke-opacity="{op}" stroke-width="{w}"/>'

def stroke_mark(d, w=3.2, op=.85, col="#FFFFFF"):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-opacity="{op}" stroke-width="{w}" stroke-linecap="round"/>'

# ---------------------------------------------------------------- objects (local coords, centre 0,0)
def apple(s=1.0):
    c = PAL["apple"]
    body = "M0,-21 C9,-31 33,-28 32,-3 C31,19 15,31 0,27 C-15,31 -31,19 -32,-3 C-33,-28 -9,-31 0,-21 Z"
    lp = "M-40,-40 L14,-40 L2,-20 L-14,-10 L-22,8 L-40,14 Z"
    sp = "M40,-8 L40,40 L-30,40 L-12,24 L10,18 L22,4 Z"
    rc = "M14,-40 L44,-40 L44,44 L-6,44 L16,18 L26,-4 Z"
    marks = stroke_mark("M-20,-12 Q-17,-19 -10,-21", 3.6) + f'<circle cx="-23" cy="-3" r="2.2" fill="#fff" fill-opacity=".8"/>'
    stem = toon("M-3,-20 L-1,-36 Q2,-40 5,-36 L3,-20 Z", PAL["stem"], "M-9,-44 L0,-44 L-1,-16 L-9,-16 Z", "M2,-44 L9,-44 L9,-16 L1,-16 Z", "M3,-44 L9,-44 L9,-16 L3,-16 Z", 1.5)
    leaf = toon("M3,-30 C10,-42 24,-42 28,-36 C22,-28 12,-26 3,-30 Z", PAL["leaf"], "M0,-46 L30,-46 L14,-34 L0,-32 Z", "M0,-31 L14,-33 L30,-36 L30,-20 L0,-20 Z", "M20,-46 L32,-46 L32,-30 L22,-30 Z", 1.5)
    return f'<g transform="scale({s})">{ring(30,7,27)}{stem}{toon(body,c,lp,sp,rc,marks=marks)}{leaf}</g>'

def cup(s=1.0):
    c = PAL["cup"]
    body = "M-24,-26 L24,-26 L22,20 Q21,31 9,31 L-9,31 Q-21,31 -22,20 Z"
    lp = "M-30,-30 L-10,-30 L-12,40 L-30,40 Z"
    sp = "M8,-30 L30,-30 L30,40 L6,40 Z"
    rc = "M16,-30 L30,-30 L30,40 L14,40 Z"
    marks = stroke_mark("M-17,-14 L-17.5,8", 3.4) + stroke_mark("M-4,22 L6,22", 3, .5)
    handle = (f'<path d="M21,-14 C40,-16 40,16 20,13" fill="none" stroke="{c["shadow"]}" stroke-width="10" stroke-linecap="round"/>'
              f'<path d="M22,-15 C37,-15 38,6 30,10" fill="none" stroke="{c["mid"]}" stroke-width="5" stroke-linecap="round"/>'
              f'<path d="M24,-15 C32,-15 35,-10 35,-4" fill="none" stroke="{c["rim"]}" stroke-width="2.5" stroke-linecap="round"/>')
    top = (f'<ellipse cx="0" cy="-26" rx="24" ry="7.5" fill="{c["rim"]}"/>'
           f'<ellipse cx="0" cy="-25.5" rx="19" ry="5" fill="{c["shadow"]}"/>'
           f'<ellipse cx="0" cy="-23.6" rx="15" ry="3.4" fill="#000"/>')
    return f'<g transform="scale({s})">{ring(28,7,31)}{handle}{toon(body,c,lp,sp,rc,marks=marks)}{top}</g>'

def spoon(s=1.0):
    c = PAL["spoon"]
    body = ("M-58,-5.5 Q-62,0 -58,5.5 L8,4 C12,14 26,17 38,15 C54,12 60,4 60,-1 C60,-8 52,-16 36,-16 "
            "C24,-16 12,-12 8,-4 Z")
    lp = "M-70,-30 L70,-30 L70,-9 L30,-7 L-10,-3 L-70,-2 Z"
    sp = "M-70,3 L-10,3 L20,9 L70,5 L70,30 L-70,30 Z"
    rc = "M44,-30 L70,-30 L70,30 L44,30 Z"
    bowl_in = (f'<ellipse cx="35" cy="-0.5" rx="17" ry="9.5" fill="{c["shadow"]}"/>'
               f'<ellipse cx="37" cy="1.5" rx="13" ry="6.5" fill="{c["light"]}"/>')
    marks = stroke_mark("M-46,-2 L-16,-2.5", 2.6, .7) + f'<circle cx="31" cy="-2" r="2.2" fill="#fff" fill-opacity=".85"/>'
    return (f'<g transform="scale({s})"><g transform="rotate(-24)">'
            f'<ellipse cx="0" cy="12" rx="62" ry="10" fill="none" stroke="{CREAM}" stroke-opacity=".18" stroke-width="2"/>'
            f'{toon(body,c,lp,sp,rc,3,extra=bowl_in,marks=marks)}</g></g>')

def plate(s=1.0):
    c = PAL["plate"]
    side = f'<ellipse cx="0" cy="7" rx="86" ry="31" fill="{c["shadow"]}"/>'
    top_body = "M-86,0 A86,29 0 1,1 86,0 A86,29 0 1,1 -86,0 Z"
    lp = "M-100,-40 L10,-40 L-30,-10 L-100,4 Z"
    sp = "M100,-6 L100,40 L-100,40 L-100,24 L20,22 Z"
    rc = "M40,-40 L100,-40 L100,10 L60,30 L40,30 Z"
    well = (f'<ellipse cx="0" cy="2" rx="54" ry="17.5" fill="{c["shadow"]}"/>'
            f'<ellipse cx="2" cy="4.5" rx="49" ry="14.5" fill="{c["light"]}"/>'
            f'<ellipse cx="-6" cy="5" rx="30" ry="7" fill="#F6B820"/>')
    dots = "".join(f'<circle cx="{70*math.cos(a):.1f}" cy="{23.5*math.sin(a):.1f}" r="2.6" fill="#FFF6D0" fill-opacity=".9"/>'
                   for a in [math.radians(d) for d in range(200, 345, 24)])
    marks = stroke_mark("M-62,-12 Q-40,-22 -12,-24", 3.2, .8)
    return f'<g transform="scale({s})">{ring(92,34,8,.2)}{side}{toon(top_body,c,lp,sp,rc,3,extra=well+dots,marks=marks)}</g>'

def bowl(s=1.0):
    c = PAL["bowl"]
    body = "M-52,-14 C-52,22 -26,38 0,38 C26,38 52,22 52,-14 Z"
    lp = "M-60,-20 L-20,-20 L-26,10 L-36,44 L-60,44 Z"
    sp = "M18,-20 L60,-20 L60,44 L6,44 L22,16 Z"
    rc = "M34,-20 L60,-20 L60,44 L26,44 Z"
    dots = "".join(f'<circle cx="{x}" cy="{y}" r="3.4" fill="#C8FFE6" fill-opacity=".8"/>' for x, y in [(-30, 8), (-12, 14), (8, 14), (26, 8)])
    marks = stroke_mark("M-40,-2 Q-36,14 -24,24", 3.4, .75) + dots
    foot = f'<ellipse cx="0" cy="37" rx="19" ry="5.5" fill="{c["shadow"]}"/>'
    top = (f'<ellipse cx="0" cy="-14" rx="52" ry="15" fill="{c["rim"]}"/>'
           f'<ellipse cx="0" cy="-13.5" rx="46" ry="11.5" fill="{c["shadow"]}"/>'
           f'<ellipse cx="2" cy="-10.5" rx="34" ry="7.5" fill="{c["mid"]}"/>'
           f'<ellipse cx="4" cy="-9.5" rx="18" ry="3.5" fill="#000"/>')
    return f'<g transform="scale({s})">{ring(36,8,40)}{foot}{toon(body,c,lp,sp,rc,marks=marks)}{top}</g>'

# ---------------------------------------------------------------- tutor bean
def glow(r, col, op=.55, cy=0):
    i = uid("g")
    return (f'<radialGradient id="{i}"><stop offset="0" stop-color="{col}" stop-opacity="{op}"/>'
            f'<stop offset=".45" stop-color="{col}" stop-opacity="{op*.35}"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></radialGradient>'
            f'<circle cx="0" cy="{cy}" r="{r}" fill="url(#{i})"/>')

def bean(state="idle", s=1.0, anim=False):
    """state: idle | speaking | praise"""
    c = PAL["bean"]
    body = "M-19,5 C-20,-13 -7,-18 2,-17 C15,-16 21,-6 19,6 C18,15 7,17 0,17 C-11,17 -18,14 -19,5 Z"
    lp = "M-30,-30 L8,-30 L-2,-12 L-12,-2 L-30,2 Z"
    sp = "M30,0 L30,30 L-30,30 L-30,20 L4,12 L14,2 Z"
    rc = "M10,-30 L30,-30 L30,30 L6,30 L16,6 Z"
    cheeks = (f'<ellipse cx="-11" cy="5" rx="3.6" ry="2.2" fill="{PINK}" fill-opacity=".9"/>'
              f'<ellipse cx="11" cy="5" rx="3.6" ry="2.2" fill="{PINK}" fill-opacity=".9"/>')
    shine = stroke_mark("M-12,-9 Q-10,-13 -5,-14", 2.6, .9)
    if state == "praise":
        eyes = (stroke_mark("M-9.5,-1 Q-6.5,-6 -3.5,-1", 2.8, 1, "#000") + stroke_mark("M3.5,-1 Q6.5,-6 9.5,-1", 2.8, 1, "#000"))
        mouth = '<path d="M-6,4 Q0,4 6,4 Q5,12 0,12 Q-5,12 -6,4 Z" fill="#000"/>'
    else:
        eyes = '<ellipse cx="-6" cy="-3" rx="2.7" ry="3.6" fill="#000"/><ellipse cx="6" cy="-3" rx="2.7" ry="3.6" fill="#000"/>'
        if state == "speaking":
            mouth = ('<ellipse cx="0" cy="7" rx="4.2" ry="4.6" fill="#000">'
                     + ('<animate attributeName="ry" values="4.6;1.4;4.2;2;4.6" dur=".7s" repeatCount="indefinite"/>' if anim else '')
                     + '</ellipse>')
        else:
            mouth = stroke_mark("M-3,6 Q0,8.5 3,6", 2.2, 1, "#000")
    face = eyes + mouth
    out = ""
    if state == "idle":
        out += glow(44, "#FFB040", .35)
        out += ring(22, 6, 17, .3)
        out += f'<g>{toon(body,c,lp,sp,rc,2.6,extra=cheeks,marks=shine)}{face}</g>'
    elif state == "speaking":
        out += glow(70, "#FFB040", .6, -6)
        # little bounce: lifted with a squash puff ring on the table
        out += ring(24, 6.5, 17, .55, 2.6) + ring(34, 9, 18, .25, 2)
        lift = "translate(0,-9) scale(1.04,.96)"
        a = ('<animateTransform attributeName="transform" type="translate" values="0,-9;0,-2;0,-9" dur=".7s" repeatCount="indefinite"/>' if anim else "")
        out += f'<g transform="{lift}"><g>{a}{toon(body,c,lp,sp,rc,2.6,extra=cheeks,marks=shine)}{face}</g></g>'
        # chunky voice blips (rounded bars) fanning up-right and up-left
        for side in (1, -1):
            for k, (r, op) in enumerate([(30, .95), (42, .7), (54, .45)]):
                a0, a1 = math.radians(-60), math.radians(-12)
                if side < 0:
                    a0, a1 = math.radians(-168), math.radians(-120)
                x0, y0 = r*math.cos(a0), r*math.sin(a0) - 9
                x1, y1 = r*math.cos(a1), r*math.sin(a1) - 9
                out += f'<path d="M{x0:.1f},{y0:.1f} A{r},{r} 0 0,1 {x1:.1f},{y1:.1f}" fill="none" stroke="{STAR if k==0 else CREAM}" stroke-opacity="{op}" stroke-width="{6-k}" stroke-linecap="round"/>'
    else:  # praise: hop, happy face, a puffy star pops up
        out += glow(74, "#FFC040", .65, -10)
        out += ring(22, 6, 17, .4) + ring(36, 10, 18, .2)
        out += f'<g transform="translate(0,-16) rotate(-6)">{toon(body,c,lp,sp,rc,2.6,extra=cheeks,marks=shine)}{face}</g>'
        out += f'<g transform="translate(0,-58)">{puffstar(11, STAR)}</g>'
        out += f'<g transform="translate(-24,-44)">{puffstar(5, PINK)}</g><g transform="translate(26,-46)">{puffstar(5, CREAM)}</g>'
        out += stroke_mark("M-30,-22 L-36,-26", 3.4, .8, CREAM) + stroke_mark("M30,-22 L36,-26", 3.4, .8, CREAM)
    return f'<g transform="scale({s})">{out}</g>'

def puffstar(r, col, rot=0):
    """chunky rounded 4-point star (thick round stroke on a pinched star)"""
    pts = []
    for k in range(8):
        a = math.radians(rot + k*45 - 90)
        rr = r if k % 2 == 0 else r*.42
        pts.append(f"{rr*math.cos(a):.1f},{rr*math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{col}" stroke="{col}" stroke-width="{max(2,r*.35):.1f}" stroke-linejoin="round"/>'

# ---------------------------------------------------------------- controls
def puck(c, R, icon, state="idle"):
    ry = R*.74
    body = f"M{-R},0 A{R},{ry} 0 1,1 {R},0 A{R},{ry} 0 1,1 {-R},0 Z"
    lp = f"M{-R-5},{-ry-5} L{R*.3},{-ry-5} L{-R*.2},{-ry*.2} L{-R-5},{ry*.3} Z"
    sp = f"M{R+5},{-ry*.1} L{R+5},{ry+5} L{-R-5},{ry+5} L{-R-5},{ry*.7} L{R*.3},{ry*.5} Z"
    rc = f"M{R*.4},{-ry-5} L{R+5},{-ry-5} L{R+5},{ry+5} L{R*.3},{ry+5} Z"
    lift = {"idle": 0, "aimed": -7, "pressed": 3}[state]
    th = {"idle": 9, "aimed": 11, "pressed": 4}[state]
    out = ring(R+4, ry+3, th+1, .25 if state == "idle" else .1)
    if state == "aimed":
        out += glow(R*1.9, c["light"], .5, lift)
        out += f'<ellipse cx="0" cy="{lift+th/2}" rx="{R+10}" ry="{ry+9}" fill="none" stroke="{CREAM}" stroke-width="3.5" stroke-opacity=".9" stroke-dasharray="1 9" stroke-linecap="round"/>'
    if state == "pressed":
        out += glow(R*2.1, c["light"], .65, 0)
    out += f'<g transform="translate(0,{lift})">'
    out += f'<ellipse cx="0" cy="{th}" rx="{R}" ry="{ry}" fill="{c["shadow"]}"/>'
    out += f'<rect x="{-R}" y="0" width="{2*R}" height="{th}" fill="{c["shadow"]}"/>'
    cc = dict(c)
    if state != "idle":
        cc = dict(mid=c["light"], light=c["rim"], shadow=c["mid"], rim="#FFFFFF")
    out += toon(body, cc, lp, sp, rc, 3, marks=stroke_mark(f"M{-R*.62},{-ry*.25} Q{-R*.5},{-ry*.62} {-R*.2},{-ry*.75}", 3, .8))
    out += icon
    out += '</g>'
    if state == "pressed":
        for k in range(6):
            a = math.radians(-160 + k*28)
            out += f'<circle cx="{(R+16)*math.cos(a):.1f}" cy="{(ry+14)*math.sin(a):.1f}" r="3.2" fill="{CREAM if k%2 else STAR}"/>'
    return out

def icon_repeat(R):
    r = R*.42
    return (f'<g transform="scale(1,.78)"><path d="M{r*math.cos(math.radians(-50)):.1f},{r*math.sin(math.radians(-50)):.1f} A{r},{r} 0 1,1 {r*math.cos(math.radians(-130)):.1f},{r*math.sin(math.radians(-130)):.1f}" '
            f'fill="none" stroke="#000" stroke-width="{R*.17:.1f}" stroke-linecap="round"/>'
            f'<polygon points="{r*.2:.1f},{-r*1.5:.1f} {r*1.05:.1f},{-r*.75:.1f} {r*.2:.1f},{-r*.25:.1f}" fill="#000" transform="translate({-r*.5:.1f},0)" stroke="#000" stroke-width="3" stroke-linejoin="round"/></g>')

def icon_slow(R):
    k = R/35
    return (f'<g transform="scale({k},{k*.8}) translate(2,2)">'
            f'<circle cx="2" cy="-4" r="11" fill="none" stroke="#000" stroke-width="5"/>'
            f'<circle cx="2" cy="-4" r="3.2" fill="#000"/>'
            f'<path d="M-17,10 L19,10 Q24,10 24,4" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M-15,9 L-17,-6 M-21,-4 L-17,-8" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"/></g>')

def repeat_btn(state="idle"):
    return puck(PAL["rep"], 35, icon_repeat(35), state)

def slow_btn(state="idle"):
    return puck(PAL["slow"], 35, icon_slow(35), state)

def gear_btn(state="idle"):
    c = PAL["gear"]
    R, n = 22, 7
    pts = []
    for k in range(n*4):
        a = 2*math.pi*k/(n*4)
        rr = R if (k % 4) in (1, 2) else R*.74
        pts.append((rr*math.cos(a), rr*math.sin(a)*.76))
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + " Z"
    lift = {"idle": 0, "aimed": -6, "pressed": 3}[state]
    th = {"idle": 7, "aimed": 9, "pressed": 3}[state]
    out = ring(R+4, R*.76+3, th, .25 if state == "idle" else .1)
    cc = c if state == "idle" else dict(mid=c["light"], light=c["rim"], shadow=c["mid"], rim="#FFFFFF")
    if state == "aimed":
        out += glow(R*2.2, c["light"], .5, lift)
        out += f'<ellipse cx="0" cy="{lift+4}" rx="{R+10}" ry="{R*.76+9}" fill="none" stroke="{CREAM}" stroke-width="3.5" stroke-dasharray="1 9" stroke-linecap="round"/>'
    if state == "pressed":
        out += glow(R*2.6, c["light"], .7)
    out += f'<g transform="translate(0,{lift})"><path d="{d}" transform="translate(0,{th})" fill="{c["shadow"]}" stroke="{c["shadow"]}" stroke-width="3" stroke-linejoin="round"/>'
    out += f'<path d="{d}" fill="{cc["mid"]}" stroke="{cc["mid"]}" stroke-width="3" stroke-linejoin="round"/>'
    i = uid("gc")
    out += (f'<clipPath id="{i}"><path d="{d}"/></clipPath><g clip-path="url(#{i})">'
            f'<path d="M-30,-30 L6,-30 L-6,-4 L-30,4 Z" fill="{cc["light"]}"/><path d="M30,2 L30,30 L-30,30 L-30,20 L8,10 Z" fill="{cc["shadow"]}"/></g>')
    out += f'<ellipse cx="0" cy="0" rx="7.5" ry="5.8" fill="#000"/></g>'
    if state == "pressed":
        for k in range(5):
            a = math.radians(-160 + k*35)
            out += f'<circle cx="{(R+14)*math.cos(a):.1f}" cy="{(R*.76+12)*math.sin(a):.1f}" r="3" fill="{CREAM if k%2 else STAR}"/>'
    return out

# ---------------------------------------------------------------- hint pieces
def word_tag(word, col, w=None):
    """light text on an empty chunky frame, with a bead tail pointing down"""
    fs = 30
    w = w or int(len(word)*16.5 + 40)
    h = 48
    return (f'<g>'
            f'<rect x="{-w/2}" y="{-h}" width="{w}" height="{h}" rx="24" fill="{col}" fill-opacity=".38" stroke="{CREAM}" stroke-width="4.5"/>'
            f'<rect x="{-w/2+8}" y="{-h+6}" width="{w-16}" height="10" rx="5" fill="#FFFFFF" fill-opacity=".14"/>'
            f'<circle cx="0" cy="9" r="4.5" fill="{CREAM}"/><circle cx="0" cy="21" r="3" fill="{CREAM}" fill-opacity=".7"/>'
            f'<text x="0" y="{-h/2+10.5}" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="{fs}" fill="{CREAM}" letter-spacing=".5">{word}</text></g>')

def object_glow(col="#FFC040", r=70):
    out = glow(r, col, .75)
    for k in range(8):
        a = math.radians(k*45 + 22)
        r0, r1 = 40, 54 if k % 2 else 60
        out += f'<path d="M{r0*math.cos(a):.1f},{r0*math.sin(a):.1f} L{r1*math.cos(a):.1f},{r1*math.sin(a):.1f}" stroke="{STAR if k%2 else CREAM}" stroke-width="7" stroke-linecap="round" stroke-opacity=".9"/>'
    return out

def apple_glowing():
    # glow halo + bright toon outline around the apple
    body = "M0,-21 C9,-31 33,-28 32,-3 C31,19 15,31 0,27 C-15,31 -31,19 -32,-3 C-33,-28 -9,-31 0,-21 Z"
    return (object_glow() + f'<path d="{body}" fill="none" stroke="#FFE27A" stroke-width="9" stroke-linejoin="round"/>'
            + f'<path d="{body}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-opacity=".9"/>' + apple())

def sparkle(spread=1.0):
    out = glow(80*spread, "#FFD060", .45)
    items = [(-52, -40, 13, STAR, 0), (48, -54, 10, CREAM, 15), (66, -6, 7, PINK, 0), (-70, 4, 7, CREAM, 10),
             (-18, -74, 8, PINK, 20), (20, -88, 6, STAR, 0), (-40, -82, 5, CREAM, 0), (84, -40, 5, STAR, 0)]
    for x, y, r, col, rot in items:
        out += f'<g transform="translate({x*spread},{y*spread})">{puffstar(r, col, rot)}</g>'
    for x, y, r, col in [(-30, -58, 4.5, CREAM), (34, -30, 4, PINK), (6, -62, 5, STAR), (-62, -22, 4, STAR), (58, -76, 3.5, CREAM), (-84, -50, 3.5, PINK)]:
        out += f'<circle cx="{x*spread}" cy="{y*spread}" r="{r}" fill="{col}"/>'
    # pop puffs
    out += f'<circle cx="0" cy="-20" r="58" fill="none" stroke="{CREAM}" stroke-width="4" stroke-opacity=".45" stroke-dasharray="2 14" stroke-linecap="round"/>'
    return out

# ---------------------------------------------------------------- layout
POS = dict(apple=(520, 690), cup=(670, 640), spoon=(800, 735), plate=(980, 670), bowl=(1160, 640),
           bean=(300, 815), rep=(1180, 835), slow=(1290, 835), gear=(1385, 840))

def at(name, svg, dx=0, dy=0):
    x, y = POS[name]
    return f'<g transform="translate({x+dx},{y+dy})">{svg}</g>'

FONT_LINK = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap">'

def page(title, lens_svg, extra_css=""):
    return f'''<!doctype html><html><head><meta charset="utf-8"><title>{title}</title>
{FONT_LINK}
<style>html,body{{margin:0;background:#000}}
.frame{{position:relative;width:1600px;height:900px;overflow:hidden;transform-origin:0 0}}
.frame>img.room{{position:absolute;inset:0;width:100%;height:100%}}
.lens{{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}}
.lens svg{{position:absolute;inset:0}}
{extra_css}
</style></head><body><div class="frame"><img class="room" src="../../shared/backdrop.svg" alt=""><div class="lens">
<svg width="1600" height="900" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">{lens_svg}</svg>
</div></div>
<script>/* scale .frame to fit window width */ const f=document.querySelector('.frame');const fit=()=>{{const s=Math.min(innerWidth/1600,innerHeight/900);f.style.transform=`scale(${{s}})`}};addEventListener('resize',fit);fit();</script></body></html>
'''

def controls(rep="idle", slow="idle", gear="idle"):
    return at("rep", repeat_btn(rep)) + at("slow", slow_btn(slow)) + at("gear", gear_btn(gear))

def table(skip=()):
    out = ""
    for k, fn in [("plate", plate), ("bowl", bowl), ("cup", cup), ("spoon", spoon), ("apple", apple)]:
        if k not in skip:
            out += at(k, fn())
    return out

# ---------------------------------------------------------------- screens
def start():
    return page("Chunky · start", table() + controls() + at("bean", bean("speaking", anim=True)))

def hint():
    s = table(skip=("apple",))
    s += at("apple", apple_glowing())
    s += at("apple", word_tag("apple", PAL["apple"]["mid"]), 0, -64)
    s += at("plate", word_tag("plate", PAL["plate"]["mid"]), 0, -44)
    s += controls() + at("bean", bean("speaking"))
    return page("Chunky · hint", s)

def reward():
    s = table(skip=("apple",))
    s += at("plate", f'<g transform="translate(0,-22)">{apple()}</g>')
    s += at("plate", f'<g transform="translate(0,-22)">{sparkle()}</g>')
    s += controls() + at("bean", bean("praise"))
    return page("Chunky · reward", s)

def lang_panel():
    cx, cy, W, H = 1360, 520, 322, 186
    out = ""
    # bead thread from panel down to the gear
    for k, y in enumerate(range(cy+H//2+12, 812, 18)):
        x = 1360 + (1385-1360)*(y-(cy+H/2))/(812-(cy+H/2))
        out += f'<circle cx="{x:.1f}" cy="{y}" r="{5.2 - k*0.25:.1f}" fill="{CREAM}" fill-opacity="{.85 - k*0.04:.2f}"/>'
    out += f'<rect x="{cx-W/2}" y="{cy-H/2}" width="{W}" height="{H}" rx="30" fill="{PAL["gear"]["mid"]}" fill-opacity=".16" stroke="{CREAM}" stroke-width="5"/>'
    out += f'<rect x="{cx-W/2+12}" y="{cy-H/2+7}" width="{W-24}" height="8" rx="4" fill="#FFFFFF" fill-opacity=".14"/>'
    bw, bh, g = 142, 70, 12
    langs = [("English", "current"), ("Slovenščina", "idle"), ("Português", "aimed"), ("Deutsch", "idle")]
    for i, (name, st) in enumerate(langs):
        col, row = i % 2, i // 2
        x = cx - bw - g/2 + col*(bw+g)
        y = cy - bh - g/2 + row*(bh+g) + 2
        fs = 24
        if st in ("current", "aimed"):
            c = PAL["bean"] if st == "current" else PAL["rep"]
            if st == "aimed":
                y -= 7
                out += f'<g transform="translate({x+bw/2},{y+bh/2})">{glow(100, c["light"], .35)}</g>'
                out += f'<rect x="{x-9}" y="{y-9}" width="{bw+18}" height="{bh+26}" rx="30" fill="none" stroke="{CREAM}" stroke-width="3.5" stroke-dasharray="1 10" stroke-linecap="round"/>'
            th = 10 if st == "aimed" else 6
            # chunky puck: saturated thickness below, translucent top so the light text stays readable
            out += f'<rect x="{x}" y="{y+th}" width="{bw}" height="{bh}" rx="22" fill="{c["shadow"]}" fill-opacity=".85"/>'
            out += f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="22" fill="#000"/>'
            out += f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="22" fill="{c["mid"]}" fill-opacity=".38" stroke="{c["light"]}" stroke-width="5"/>'
            out += f'<rect x="{x+14}" y="{y+6}" width="{bw-40}" height="7" rx="3.5" fill="{c["rim"]}" fill-opacity=".9"/>'
            if st == "current":
                out += f'<g transform="translate({x+bw-12},{y+10})"><circle r="11" fill="{CREAM}"/><path d="M-4.5,0 L-1,3.5 L5,-3.5" fill="none" stroke="#000" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>'
            tcol = "#FFFFFF"
            if st == "aimed":
                aim = (x - 2, y + bh + 6)
        else:
            out += f'<rect x="{x}" y="{y+5}" width="{bw}" height="{bh}" rx="22" fill="{CREAM}" fill-opacity=".10"/>'
            out += f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="22" fill="{CREAM}" fill-opacity=".07" stroke="{CREAM}" stroke-width="4"/>'
            tcol = CREAM
        out += f'<text x="{x+bw/2}" y="{y+bh/2+fs*.36+2}" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="{fs}" fill="{tcol}">{name}</text>'
    # hand-aim pointer on Português: a chunky ray ending in a ring + dot
    hx, hy = aim
    out += f'<path d="M{hx-110},{hy+260} L{hx-8},{hy+18}" stroke="{CREAM}" stroke-width="4" stroke-opacity=".5" stroke-dasharray="2 12" stroke-linecap="round"/>'
    out += f'<circle cx="{hx}" cy="{hy}" r="11" fill="none" stroke="{CREAM}" stroke-width="4"/><circle cx="{hx}" cy="{hy}" r="4" fill="{CREAM}"/>'
    return out

def language():
    s = table() + controls(gear="pressed") + at("bean", bean("idle")) + lang_panel()
    return page("Chunky · language", s)

# ---------------------------------------------------------------- logo
def logo_svg(standalone=True):
    g = json.load(open(os.path.join(HERE, "logo_glyphs.json")))
    sc = 0.1
    W = g["width"]*sc + 80
    paths = []
    bounce = [0, -3, 2, -2, 3, -1, 1]
    rots = [-4, 3, -2, 4, -3, 2, -3]
    for k, gl in enumerate(g["glyphs"]):
        paths.append((gl, bounce[k], rots[k]))
    def layer(fill, dy, extra=""):
        s = ""
        for gl, b, r in paths:
            cx = (gl["x"] + gl["w"]/2)*sc
            s += f'<g transform="translate(40,{110+b+dy}) rotate({r} {cx:.1f} -35) scale({sc})"><path d="{gl["d"]}" fill="{fill}" {extra}/></g>'
        return s
    body = (layer("#E05A12", 9, f'stroke="#E05A12" stroke-width="60" stroke-linejoin="round"')
            + layer("#FF9A1E", 0, f'stroke="#FF9A1E" stroke-width="60" stroke-linejoin="round"')
            + layer(CREAM, 0))
    # a tiny bean sitting on the dot of the i replaced: little bean beside the m
    beanmark = f'<g transform="translate({W-14},{52}) scale(.95)">{bean("praise")}</g>'
    # painted marks
    marks = (f'<path d="M48,128 Q{W/2},146 {W-70},126" fill="none" stroke="{STAR}" stroke-width="6" stroke-linecap="round" stroke-opacity=".9"/>')
    h = 160
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -30 {W+40:.0f} {h+30}" width="{W+40:.0f}" height="{h+30}">'
            f'<title>Naredim</title>{marks}{body}{beanmark}</svg>')

# ---------------------------------------------------------------- objects sheet
def tile(svg, w=150, h=130, vb=None, label=""):
    vb = vb or f"{-w/2} {-h/2} {w} {h}"
    s = f'<svg viewBox="{vb}" width="{w}" height="{h}">{svg}</svg>'
    return (f'<figure><div class="pair"><div class="t blk">{s}</div><div class="t gry"><div class="add">{s}</div></div></div>'
            f'<figcaption>{label}</figcaption></figure>')

def objects_page():
    sw = [("#B8180E", "apple mid"), ("#E8461A", "apple light band"), ("#8A0636", "apple shadow band (saturated, not dark)"),
          ("#124ED0", "cup"), ("#7026CE", "spoon"), ("#C87406", "plate"), ("#028E68", "bowl"),
          ("#FF8418", "tutor bean, current language"), ("#1662D8", "Repeat, aimed language"), ("#18962E", "Slower"), ("#7A3CDC", "gear, panel tint"),
          ("#FFD23A", "star, sparkle, voice blip"), ("#FF4E98", "cheeks, confetti"), ("#FFF4DC", "cream: all text, rims, rings"), ("#000000", "holes: eyes, mouth, icons, cup opening")]
    swh = "".join(f'<div class="sw"><i style="background:{h}"></i><b>{h}</b> {u}</div>' for h, u in sw)
    sec = lambda t, body, note="": f'<h2>{t}</h2>{f"<p>{note}</p>" if note else ""}<div class="row">{body}</div>'
    objs = (tile(apple(1.3), 150, 130, "-55 -60 110 100", "Apple: red, leaf + stem, two painted shines")
            + tile(cup(1.2), 150, 130, "-50 -50 110 100", "Cup: chunky mug, hole opening")
            + tile(spoon(1.0), 180, 130, "-75 -50 150 100", "Spoon: fat handle, deep bowl")
            + tile(plate(.9), 200, 130, "-100 -55 200 110", "Plate: thick disc, dotted rim")
            + tile(bowl(1.1), 160, 130, "-70 -50 140 110", "Bowl: dots + a painted swoosh"))
    beans = (tile(bean("idle", 1.6), 150, 150, "-60 -70 120 120", "Tutor bean · idle (soft glow)")
             + tile(bean("speaking", 1.4, anim=True), 150, 150, "-80 -110 160 160", "Speaking: mouth opens, little bounce, voice blips")
             + tile(bean("praise", 1.3), 150, 150, "-80 -130 160 160", "Praise: hop, happy eyes, star pops"))
    btns = ""
    for nm, fn in [("Repeat", repeat_btn), ("Slower", slow_btn)]:
        for st in ("idle", "aimed", "pressed"):
            btns += tile(fn(st), 130, 120, "-60 -55 120 110", f"{nm} · {st}")
    for st in ("idle", "aimed", "pressed"):
        btns += tile(gear_btn(st), 110, 110, "-45 -45 90 90", f"Gear · {st}")
    hints = (tile(f'<g transform="translate(0,20)">{word_tag("jabolko", PAL["apple"]["mid"])}</g>', 190, 110, "-95 -45 190 90", "Word tag (hint 2): light text, empty frame")
             + tile(apple_glowing(), 170, 150, "-80 -75 160 150", "Glow (hint 3): halo, bright outline, chunky rays")
             + tile(sparkle(), 190, 150, "-100 -110 200 150", "Sparkle: puffy stars, round confetti"))
    logo = logo_svg()
    logo_inner = logo.split(">", 1)[1].rsplit("</svg>", 1)[0]
    vb = logo.split('viewBox="')[1].split('"')[0]
    logo_tiles = (f'<figure><div class="pair"><div class="t blk big"><svg viewBox="{vb}" width="380">{logo_inner}</svg></div>'
                  f'<div class="t gry big"><div class="add"><svg viewBox="{vb}" width="380">{logo_inner}</svg></div></div></div><figcaption>Wordmark (logo.svg): Fredoka Bold outlined, chunky orange extrusion, bean at the end</figcaption></figure>')
    type_spec = ('<div class="type"><div class="tblk"><div class="d1">Naredim</div><div class="d2">apple · jabolko · maçã · Apfel</div>'
                 '<div class="d3">English · Slovenščina · Português · Deutsch</div><p>Fredoka 600/700. Round, fat terminals, friendly. Nothing in the lens smaller than 21 px (about 3.5 cm on the table).</p></div>'
                 '<div class="tblk gryt"><div class="add"><div class="d1">Naredim</div><div class="d2">apple · jabolko · maçã · Apfel</div>'
                 '<div class="d3">English · Slovenščina · Português · Deutsch</div><p>Same over mid-grey with plus-lighter: cream text stays legible; keep weight 600+.</p></div></div></div>')
    css = """
body{margin:0;background:#16130f;color:#efe6d6;font-family:Fredoka,system-ui,sans-serif;padding:28px 34px 60px}
h1{font-weight:700;font-size:42px;margin:0;color:#FFD23A}h1 small{font-size:16px;color:#bfae92;font-weight:500;margin-left:8px}
h2{font-weight:600;font-size:22px;color:#FFB24A;margin:30px 0 6px}p{max-width:880px;line-height:1.45;font-size:15px;color:#d9ccb6;margin:4px 0 12px}
.row{display:flex;flex-wrap:wrap;gap:16px}figure{margin:0}figcaption{font-size:13px;color:#bfae92;margin-top:5px;max-width:330px}
.pair{display:flex;gap:4px}.t{border-radius:10px;display:flex;align-items:center;justify-content:center;padding:6px}
.blk{background:#000}.gry{background:#808080}.add{mix-blend-mode:plus-lighter;display:flex}.tblk .add{display:block}.big{padding:14px 18px}
.type{display:flex;gap:12px;flex-wrap:wrap}.tblk{background:#000;border-radius:12px;padding:18px 24px;flex:1;min-width:420px;color:#FFF4DC}
.gryt{background:#808080}.d1{font-weight:700;font-size:60px;line-height:1}.d2{font-weight:600;font-size:32px;margin-top:6px}.d3{font-weight:600;font-size:22px;margin-top:6px}
.tblk p{color:#FFF4DC;opacity:.85}
.sw{display:flex;align-items:center;gap:8px;background:#221d17;border-radius:8px;padding:6px 10px;font-size:13px}.sw i{width:26px;height:26px;border-radius:7px;display:block}.sw b{font-weight:600}
"""
    return f'''<!doctype html><html><head><meta charset="utf-8"><title>Chunky · objects</title>{FONT_LINK}<style>{css}</style></head><body>
<h1>Bean Buddies <small>key: chunky · object sheet</small></h1>
<p>Chunky, rounded toon props, a size or two too friendly. Every surface is cel shaded in three flat bands: a warm light facet on the upper left, the mid colour, and a "shadow" band that is a more saturated, slightly deeper hue (never dark), plus a bright rim on the far edge. A few white painted marks per object. No outlines. Faces, icons and openings are holes (black adds no light). Each tile is shown on black (what the glasses add) and on mid-grey with plus-lighter (how it sits on a real surface).</p>
{logo_tiles}
{sec("Objects", objs)}
{sec("Tutor: a little bean", beans, "A round pebble-bean with two dot eyes. It talks: the mouth opens and closes, it bounces a few mm off the table, and chunky voice blips fan out.")}
{sec("Controls: chunky pucks (Repeat, Slower, gear)", btns, "Aimed: lifts, brightens one band, a dotted ring of light. Pressed: squashes flat, flashes, a few confetti beads.")}
{sec("Hints and reward", hints)}
<h2>Type</h2>{type_spec}
<h2>Swatches</h2><div class="row" style="gap:8px">{swh}</div>
</body></html>'''

# ---------------------------------------------------------------- write
if __name__ == "__main__":
    files = {"start.html": start(), "hint.html": hint(), "reward.html": reward(), "language.html": language(),
             "objects.html": objects_page(), "logo.svg": logo_svg()}
    for name, txt in files.items():
        with open(os.path.join(OUT, name), "w") as fh:
            fh.write(txt)
        print("wrote", name, len(txt))
