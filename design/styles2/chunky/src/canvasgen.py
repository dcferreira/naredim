#!/usr/bin/env python3
"""Naredim design-canvas pictures in Bean Buddies.
Run: uv run --with fonttools python src/canvasgen.py <Fredoka.ttf>
Writes standalone SVGs (text as paths, no <style>, no external refs) to design/canvas-img/.
Seat views are PRE-COMPOSITED: lens colours are replaced by what they land as on the wooden slab
(min(255, authored + ground)), opacities kept, so no blend mode is needed in an <img>.
"""
import math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen
from gen import PAL, CREAM, PINK, STAR
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OUT = "/Users/dcferreira/projects/naredim/design/canvas-img"
FONT_PATH = sys.argv[1]
DARK = "#1A1510"
MUTED = "#BFAE92"
G = "#9C7C58"        # what the wooden table slab looks like through the glasses (the lands-as ground)
G_FRONT = "#7F6345"

# ---------------------------------------------------------------- text as paths
class Face:
    def __init__(self, wght):
        f = instantiateVariableFont(TTFont(FONT_PATH), {"wght": wght, "wdth": 100})
        self.gs = f.getGlyphSet(); self.cmap = f.getBestCmap()
FACES = {}
def face(w):
    if w not in FACES:
        FACES[w] = Face(w)
    return FACES[w]

def _ntos(v):
    s = "%.1f" % v
    return s[:-2] if s.endswith(".0") else s

CUSTOM = {  # font-unit polygons (y up)
    "→": (780, [[(60, 290), (520, 290), (520, 170), (740, 345), (520, 520), (520, 400), (60, 400)]]),
    "←": (780, [[(720, 290), (260, 290), (260, 170), (40, 345), (260, 520), (260, 400), (720, 400)]]),
    "✓": (760, [[(70, 380), (170, 470), (300, 330), (610, 680), (700, 590), (300, 140)]]),
    "≥": (600, [[(80, 520), (520, 400), (80, 280), (80, 360), (380, 400), (80, 440)], [(80, 140), (520, 140), (520, 220), (80, 220)]]),
}
CARON = [(-150, 760), (-70, 760), (0, 690), (70, 760), (150, 760), (45, 610), (-45, 610)]

def measure(s, w=600):
    fc = face(w); tot = 0
    for ch in s:
        if ch in CUSTOM: tot += CUSTOM[ch][0]
        elif ch == "č": tot += fc.gs[fc.cmap[ord("c")]].width
        elif ord(ch) in fc.cmap: tot += fc.gs[fc.cmap[ord(ch)]].width
        else: tot += 500
    return tot

def text(s, x, y, size, w=600, fill=CREAM, anchor="start", op=1.0):
    fc = face(w); sc = size/1000
    width = measure(s, w)*sc
    if anchor == "middle": x -= width/2
    elif anchor == "end": x -= width
    pen = SVGPathPen(fc.gs, ntos=_ntos)
    cx = 0
    def poly(pts, ox):
        tp = TransformPen(pen, (sc, 0, 0, -sc, x+ox*sc, y))
        tp.moveTo(pts[0])
        for p in pts[1:]: tp.lineTo(p)
        tp.closePath()
    for ch in s:
        if ch in CUSTOM:
            adv, polys = CUSTOM[ch]
            for p in polys: poly(p, cx)
            cx += adv; continue
        base = "c" if ch == "č" else ch
        if ord(base) not in fc.cmap:
            print("MISSING GLYPH", repr(ch), "in", repr(s), file=sys.stderr)
            cx += 500; continue
        g = fc.cmap[ord(base)]
        fc.gs[g].draw(TransformPen(pen, (sc, 0, 0, -sc, x+cx*sc, y)))
        adv = fc.gs[g].width
        if ch == "č":
            poly([(px+adv/2, py) for px, py in CARON], cx)
        cx += adv
    o = f' fill-opacity="{op}"' if op != 1 else ""
    return f'<path d="{pen.getCommands()}" fill="{fill}"{o}/>', width

def T(*a, **k):
    return text(*a, **k)[0]

def chip(s, x, y, size=22, w=600, anchor="start", fill=CREAM, bg=DARK, bgop=.86, pad=10):
    t, wd = text(s, 0, 0, size, w, fill)
    if anchor == "middle": x0 = x - wd/2
    elif anchor == "end": x0 = x - wd
    else: x0 = x
    h = size*1.45
    return (f'<rect x="{x0-pad:.1f}" y="{y-size*1.08:.1f}" width="{wd+2*pad:.1f}" height="{h:.1f}" rx="{h/2:.1f}" fill="{bg}" fill-opacity="{bgop}"/>'
            + text(s, x0, y, size, w, fill)[0])

def title(s, sub=None, x=28, y=58):
    out = chip(s, x+14, y, 34, 700, pad=18)
    if sub:
        out += chip(sub, x+14, y+44, 20, 500, fill=MUTED, pad=12)
    return out

def callout(s, tx, ty, lx, ly, size=21, anchor="start", faint=False):
    op = .55 if faint else 1
    return (f'<g opacity="{op}"><path d="M{tx:.1f},{ty:.1f} L{lx:.1f},{ly-size*.35:.1f}" stroke="{CREAM}" stroke-width="2.5" stroke-dasharray="2 6" stroke-linecap="round"/>'
            f'<circle cx="{tx:.1f}" cy="{ty:.1f}" r="6" fill="{CREAM}" stroke="{DARK}" stroke-width="2"/>'
            + chip(s, lx, ly, size, 600, anchor) + '</g>')

def svgdoc(w, h, body, bg=None):
    b = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{b}{body}</svg>\n'

# ---------------------------------------------------------------- additive pre-composite
def _rgb(h):
    h = h.lstrip("#")
    if len(h) == 3: h = "".join(c*2 for c in h)
    return [int(h[i:i+2], 16) for i in (0, 2, 4)]
def lands(h, g=G):
    return "#%02X%02X%02X" % tuple(min(255, a+b) for a, b in zip(_rgb(h), _rgb(g)))
def land(svg, g=G):
    return re.sub(r'(fill|stroke|stop-color)="(#[0-9A-Fa-f]{3,6})"', lambda m: f'{m.group(1)}="{lands(m.group(2), g)}"', svg)

# ---------------------------------------------------------------- camera (design.md §2)
FPX = 800/math.tan(math.radians(63.5/2))
_t = (0, -44, -73); _n = math.sqrt(sum(v*v for v in _t)); FWD = tuple(v/_n for v in _t)
RIGHT = (1, 0, 0)
UP = (FWD[1]*RIGHT[2]-FWD[2]*RIGHT[1], FWD[2]*RIGHT[0]-FWD[0]*RIGHT[2], FWD[0]*RIGHT[1]-FWD[1]*RIGHT[0])
if UP[1] < 0: UP = tuple(-v for v in UP)
TOP = -45
def P(x, y, z):
    p = (x, y, z); d = sum(a*b for a, b in zip(p, FWD))
    return 800+FPX*sum(a*b for a, b in zip(p, RIGHT))/d, 450-FPX*sum(a*b for a, b in zip(p, UP))/d, FPX/d
def Pd(x, d, h=0):
    return P(x, TOP+h, -(40+d))

HOME = dict(plate=(0, 33), apple=(-21, 27), cup=(-19, 39), bowl=(24.5, 29), spoon=(2, 13),
            bean=(-32, 5), rep=(14, 6), slow=(24, 6), gear=(32, 6))
# per object: drawing fn, cm per drawing-unit factor (scale = ppc * k), local y of its contact point
SPEC = dict(apple=(gen.apple, 8/64, 27), cup=(gen.cup, 9/57, 31), spoon=(gen.spoon, 18/120, 4),
            plate=(gen.plate, 26/172, 4), bowl=(gen.bowl, 15/104, 38))
HEIGHT = dict(apple=8, cup=9, spoon=2, plate=2, bowl=7)

def place(svg, sx, sy, s, base=0):
    return f'<g transform="translate({sx:.1f},{sy-base*s:.1f}) scale({s:.4f})">{svg}</g>'

def obj(name, x, d, lift=0, extra_fn=None):
    fn, k, base = SPEC[name]
    sx, sy, ppc = Pd(x, d, lift)
    s = ppc*k
    return place(fn(1.0), sx, sy, s, base), (sx, sy, ppc)

# ---------------------------------------------------------------- room + slab
def room():
    corners = [Pd(-60, 0), Pd(60, 0), Pd(60, 80), Pd(-60, 80)]
    front = [Pd(-60, 0, -3), Pd(60, 0, -3)]
    pts = " ".join(f"{a:.0f},{b:.0f}" for a, b, _ in corners)
    fl, fr = corners[0], corners[1]
    return (f'<rect width="1600" height="900" fill="#BDB3A2"/>'
            f'<rect y="0" width="1600" height="150" fill="#CBC1AF"/>'
            f'<rect x="120" y="20" width="380" height="150" fill="#EEE7DA"/><rect x="134" y="32" width="352" height="126" fill="#DDE6EA"/>'
            f'<rect x="1040" y="70" width="420" height="10" fill="#7E6E5C"/>'
            f'<rect x="1080" y="34" width="40" height="36" rx="6" fill="#DCD3C4"/><rect x="1140" y="28" width="34" height="42" rx="6" fill="#9FAE9C"/><rect x="1300" y="40" width="70" height="30" rx="6" fill="#E3DAC9"/>'
            f'<rect y="170" width="1600" height="60" fill="#8F877B"/><rect y="164" width="1600" height="8" fill="#D2C9BA"/>'
            f'<rect y="230" width="1600" height="670" fill="#A79C8B"/>'
            f'<polygon points="{pts}" fill="{G}"/>'
            f'<polygon points="{fl[0]:.0f},{fl[1]:.0f} {fr[0]:.0f},{fr[1]:.0f} {front[1][0]:.0f},{front[1][1]:.0f} {front[0][0]:.0f},{front[0][1]:.0f}" fill="{G_FRONT}"/>'
            f'<polyline points="{fl[0]:.0f},{fl[1]:.0f} {corners[3][0]:.0f},{corners[3][1]:.0f} {corners[2][0]:.0f},{corners[2][1]:.0f} {fr[0]:.0f},{fr[1]:.0f}" fill="none" stroke="{lands(CREAM)}" stroke-opacity=".55" stroke-width="3"/>'
            f'<line x1="{fl[0]:.0f}" y1="{fl[1]:.0f}" x2="{fr[0]:.0f}" y2="{fr[1]:.0f}" stroke="{lands(CREAM)}" stroke-opacity=".8" stroke-width="5"/>')

# ---------------------------------------------------------------- lens pieces
def bean_at(state, x=-32, d=5, extra_lift=0):
    sx, sy, ppc = Pd(x, d, extra_lift)
    s = ppc*5/38
    return place(gen.bean(state), sx, sy, s, 17)

def controls(rep="idle", slow="idle", gear="idle"):
    out = ""
    for key, fn, st, cm, units in [("rep", gen.repeat_btn, rep, 8, 70), ("slow", gen.slow_btn, slow, 8, 70), ("gear", gen.gear_btn, gear, 5, 44)]:
        x, d = HOME[key]
        sx, sy, ppc = Pd(x, d)
        out += place(fn(st), sx, sy, ppc*cm/units, 0)
    return out

def tag(word, objname, x, d, h_cm, dx=0):
    """5 cm tag, 2 cm above the object's top; dx shifts it sideways (cm) with a bead tail back to the object"""
    col = PAL[objname]["mid"]
    if not dx:
        sx, sy, ppc = Pd(x, d, h_cm+2)
        return place(word_tag(word, col), sx, sy, ppc*5/48, 24)
    tx, ty, ppc = Pd(x+dx, d, h_cm+3.5)
    ox, oy, _ = Pd(x, d, h_cm+0.8)
    beads = "".join(f'<circle cx="{tx+(ox-tx)*t:.1f}" cy="{ty+(oy-ty)*t:.1f}" r="{4.5-t*1.5:.1f}" fill="{CREAM}" fill-opacity="{1-t*.3:.2f}"/>' for t in (.3, .6, .9))
    return place(word_tag(word, col, tail=False), tx, ty, ppc*5/48, 0) + beads

def word_tag(word, col, tail=True):
    """gen.word_tag with its text turned into paths (no web font in an <img>)"""
    fs, h = 30, 48
    wd = measure(word, 600)*fs/1000
    w = wd + 44
    return (f'<rect x="{-w/2:.1f}" y="{-h}" width="{w:.1f}" height="{h}" rx="24" fill="{col}" fill-opacity=".38" stroke="{CREAM}" stroke-width="4.5"/>'
            f'<rect x="{-w/2+8:.1f}" y="{-h+6}" width="{w-16:.1f}" height="10" rx="5" fill="#FFFFFF" fill-opacity=".14"/>'
            + (f'<circle cx="0" cy="9" r="4.5" fill="{CREAM}"/><circle cx="0" cy="21" r="3" fill="{CREAM}" fill-opacity=".7"/>' if tail else "")
            + T(word, 0, -h/2+10.5, fs, 600, CREAM, "middle"))

def glow_apple(x, d):
    sx, sy, ppc = Pd(x, d)
    return place(gen.apple_glowing(), sx, sy, ppc*8/64, 27)

def ring_on(x, d, r_cm):
    sx, sy, ppc = Pd(x, d)
    rx, ry = r_cm*ppc, r_cm*ppc*.33
    return (f'<ellipse cx="{sx:.1f}" cy="{sy:.1f}" rx="{rx+10:.1f}" ry="{ry+6:.1f}" fill="none" stroke="#FFB040" stroke-opacity=".45" stroke-width="14"/>'
            f'<ellipse cx="{sx:.1f}" cy="{sy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="none" stroke="{STAR}" stroke-width="5"/>'
            f'<ellipse cx="{sx:.1f}" cy="{sy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="none" stroke="{CREAM}" stroke-width="2"/>')

def sparkle_at(x, d, h=4, cm=26):
    sx, sy, ppc = Pd(x, d, h)
    return place(gen.sparkle(), sx, sy, ppc*cm/180, -20)

def wordmark(over=(0, 33), h=13, cm=38, op=1):
    sx, sy, ppc = Pd(over[0], over[1], h)
    logo = gen.logo_svg()
    inner = logo.split(">", 1)[1].rsplit("</svg>", 1)[0]
    s = ppc*cm/492
    return f'<g opacity="{op}" transform="translate({sx-246*s:.1f},{sy-80*s:.1f}) scale({s:.4f})">{inner}</g>'

def chime_note(x, y, s=1.0, col=STAR):
    return (f'<g transform="translate({x:.1f},{y:.1f}) scale({s})"><ellipse cx="0" cy="22" rx="11" ry="8" transform="rotate(-20 0 22)" fill="{col}"/>'
            f'<path d="M9,20 L9,-18 Q22,-12 26,-2" fill="none" stroke="{col}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M-24,-6 Q-30,8 -24,22 M34,8 Q40,18 34,30" fill="none" stroke="{CREAM}" stroke-width="3.5" stroke-linecap="round" stroke-opacity=".8"/></g>')

def hand_holding(sx, sy, ppc, op=.75):
    """a simple cream outline hand gripping something centred at sx,sy (units: cm)"""
    k = ppc
    caps = []
    for i, (y0, x0, x1) in enumerate([(-1.2, -1.5, 5.2), (1.0, -2.6, 5.6), (3.2, -2.4, 5.4), (5.2, -1.4, 4.8)]):
        r = 1.0
        caps.append(f'<rect x="{x0*k:.1f}" y="{(y0-r)*k:.1f}" width="{(x1-x0)*k:.1f}" height="{2*r*k:.1f}" rx="{r*k:.1f}"/>')
    palm = f'<path d="M{4*k:.1f},{-3*k:.1f} Q{10*k:.1f},{-2*k:.1f} {10.5*k:.1f},{4*k:.1f} L{12*k:.1f},{16*k:.1f} L{5*k:.1f},{17*k:.1f} L{4*k:.1f},{7*k:.1f} Z"/>'
    thumb = f'<path d="M{3.5*k:.1f},{-3.2*k:.1f} Q{-1*k:.1f},{-6.5*k:.1f} {-3.5*k:.1f},{-4.6*k:.1f} Q{-4.4*k:.1f},{-3.4*k:.1f} {-2.6*k:.1f},{-2.6*k:.1f} Q{0.5*k:.1f},{-2.2*k:.1f} {4*k:.1f},{-1*k:.1f} Z"/>'
    return (f'<g transform="translate({sx:.1f},{sy:.1f})" fill="{CREAM}" fill-opacity=".16" stroke="{CREAM}" stroke-opacity="{op}" stroke-width="{max(2.5, .3*k):.1f}" stroke-linejoin="round">'
            f'{palm}{thumb}{"".join(caps)}</g>')

def hop_marks(x, d, ppc_cm=3):
    sx, sy, ppc = Pd(x, d)
    w = 3*ppc
    return (f'<path d="M{sx-w:.1f},{sy+4:.1f} q{w*.3:.1f},-6 {w*.6:.1f},0 M{sx+w*.4:.1f},{sy+4:.1f} q{w*.3:.1f},-6 {w*.6:.1f},0" fill="none" stroke="{CREAM}" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>')

# ---------------------------------------------------------------- language panel (projected, §2)
def lang_panel(current="English", aimed="Slovenščina", alpha=1.0):
    cx, cy_h, cd = 18, 18, 10
    tilt = math.radians(30)
    up = (0, math.cos(tilt), -math.sin(tilt))
    C = (cx, TOP+cy_h, -(40+cd))
    def pt(u, v, lift=0):  # u: cm right, v: cm up along panel
        p = (C[0]+u, C[1]+v*up[1]+lift, C[2]+v*up[2])
        return P(*p)
    def quad(u0, v0, u1, v1, lift=0):
        return [pt(u0, v0, lift), pt(u1, v0, lift), pt(u1, v1, lift), pt(u0, v1, lift)]
    def poly(q, **attrs):
        a = " ".join(f'{k.replace("_", "-")}="{v}"' for k, v in attrs.items())
        return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y, _ in q)}" stroke-linejoin="round" {a}/>'
    out = ""
    # thread of beads down to the gear
    b0 = pt(6, -8.5); gx, gy, _ = Pd(*HOME["gear"], 1.5)
    for i in range(1, 9):
        t = i/9
        out += f'<circle cx="{b0[0]+(gx-b0[0])*t:.1f}" cy="{b0[1]+(gy-b0[1])*t:.1f}" r="{5.5-t*2.5:.1f}" fill="{CREAM}" fill-opacity="{.9-t*.4:.2f}"/>'
    out += poly(quad(-12, -8.5, 12, 8.5), fill=PAL["gear"]["mid"], fill_opacity=".16", stroke=CREAM, stroke_width="5")
    names = [("English", -6, 4), ("Slovenščina", 6, 4), ("Português", -6, -4), ("Deutsch", 6, -4)]
    for nm, u, v in names:
        q = quad(u-5.5, v-3.5, u+5.5, v+3.5)
        if nm == current:
            c = PAL["bean"]
            out += poly(quad(u-5.5, v-3.5, u+5.5, v+3.5, -.8), fill=c["shadow"], fill_opacity=".85")
            out += poly(q, fill=c["mid"], fill_opacity=".38", stroke=c["light"], stroke_width="4.5")
            tcol = "#FFFFFF"
        elif nm == aimed:
            c = PAL["rep"]
            q = quad(u-5.5, v-3.5, u+5.5, v+3.5, 1.0)
            out += poly(quad(u-5.5, v-3.5, u+5.5, v+3.5, -.2), fill=c["shadow"], fill_opacity=".85")
            out += poly(q, fill=c["mid"], fill_opacity=".38", stroke=c["light"], stroke_width="4.5")
            out += poly(quad(u-6.4, v-4.4, u+6.4, v+4.4, 1.0), fill="none", stroke=CREAM, stroke_width="3", stroke_dasharray="1 9", stroke_linecap="round")
            tcol = "#FFFFFF"
        else:
            out += poly(q, fill=CREAM, fill_opacity=".07", stroke=CREAM, stroke_width="3.5")
            tcol = CREAM
        cxp = sum(p[0] for p in q)/4; cyp = sum(p[1] for p in q)/4; ppc = sum(p[2] for p in q)/4
        out += T(nm, cxp, cyp+ppc*.6, ppc*1.65, 600, tcol, "middle")
    return f'<g opacity="{alpha}">{out}</g>'

def aim_ray(target_u=6, target_v=4):
    tilt = math.radians(30)
    tx, ty, _ = P(18+target_u-4, TOP+18+target_v*math.cos(tilt)-2.5, -(40+10)+target_v*math.sin(tilt))
    return (f'<path d="M{tx+260:.1f},{ty+420:.1f} L{tx+12:.1f},{ty+16:.1f}" stroke="{CREAM}" stroke-width="4" stroke-opacity=".55" stroke-dasharray="2 12" stroke-linecap="round"/>'
            f'<circle cx="{tx:.1f}" cy="{ty:.1f}" r="12" fill="none" stroke="{CREAM}" stroke-width="4"/><circle cx="{tx:.1f}" cy="{ty:.1f}" r="4.5" fill="{CREAM}"/>')

# ---------------------------------------------------------------- the seat scene
def scene(pos=None, bean="idle", rep="idle", slow="idle", gear="idle", lens_extra_back="", lens_extra="", over="", lift=None, ghost=None):
    """returns the 1600x900 body: room, slab, landed lens layer, then annotations (not landed)"""
    pos = dict(HOME, **(pos or {}))
    lift = lift or {}
    items = []
    for name in ("plate", "bowl", "cup", "apple", "spoon"):
        x, d = pos[name]
        svg, (sx, sy, ppc) = obj(name, x, d, lift.get(name, 0))
        items.append((-(40+d) - (0.5 if name == "apple" and pos[name] != HOME[name] else 0), svg))
    items.sort(key=lambda t: t[0])
    lens = lens_extra_back + "".join(s for _, s in items) + controls(rep, slow, gear)
    lens += bean_at(bean) + lens_extra
    return room() + land(lens) + over

def board(fname, ttl, sub, **kw):
    callouts = kw.pop("callouts", "")
    body = scene(**kw) + title(ttl, sub) + callouts
    write(fname, svgdoc(1600, 900, body))

def write(name, txt):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name), "w") as fh:
        fh.write(txt)
    print(f"{name}\t{len(txt.encode())}")

# ================================================================ 01 top-down layout
def plan():
    K = 6.5; X0, NEAR = 760, 720
    X = lambda x: X0 + x*K
    Y = lambda d: NEAR - d*K
    eye = (X0, NEAR + 40*K)
    b = f'<rect width="1600" height="1000" fill="{DARK}"/>'
    # table
    b += f'<rect x="{X(-60)}" y="{Y(80)}" width="{120*K}" height="{80*K}" rx="6" fill="{G}"/>'
    b += f'<rect x="{X(-60)}" y="{Y(80)}" width="{120*K}" height="{80*K}" rx="6" fill="none" stroke="{CREAM}" stroke-opacity=".6" stroke-width="3"/>'
    # grid every 10 cm
    for gx in range(-50, 60, 10):
        b += f'<line x1="{X(gx)}" y1="{Y(80)}" x2="{X(gx)}" y2="{Y(0)}" stroke="#FFFFFF" stroke-opacity=".07" stroke-width="1.5"/>'
    for gd in range(10, 80, 10):
        b += f'<line x1="{X(-60)}" y1="{Y(gd)}" x2="{X(60)}" y2="{Y(gd)}" stroke="#FFFFFF" stroke-opacity=".07" stroke-width="1.5"/>'
    # view footprint on the tabletop
    def ray_hit(sx, sy):
        dvec = [FWD[i]*FPX + RIGHT[i]*(sx-800) + UP[i]*(450-sy) for i in range(3)]
        t = TOP/dvec[1]
        return dvec[0]*t, -dvec[2]*t - 40
    foot = [ray_hit(0, 900), ray_hit(1600, 900), ray_hit(1600, 0), ray_hit(0, 0)]
    fp = " ".join(f"{X(x):.1f},{Y(d):.1f}" for x, d in foot)
    b += f'<polygon points="{fp}" fill="{CREAM}" fill-opacity=".07" stroke="{CREAM}" stroke-opacity=".7" stroke-width="2.5" stroke-dasharray="10 8"/>'
    for x, d in (foot[2], foot[3]):
        b += f'<line x1="{eye[0]}" y1="{eye[1]}" x2="{X(x):.1f}" y2="{Y(d):.1f}" stroke="{CREAM}" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 8"/>'
    for x, d in (foot[0], foot[1]):
        b += f'<line x1="{eye[0]}" y1="{eye[1]}" x2="{X(x):.1f}" y2="{Y(d):.1f}" stroke="{CREAM}" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 8"/>'
    # objects (flat toon discs from above)
    def disc(x, d, r_cm, c, label, lx=0, ly=0, anchor="middle"):
        cx, cy, r = X(x), Y(d), r_cm*K
        s = (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c["mid"]}"/>'
             f'<path d="M{cx-r*.85:.1f},{cy-r*.1:.1f} A{r},{r} 0 0,1 {cx+r*.3:.1f},{cy-r*.93:.1f} A{r*1.1:.1f},{r*1.1:.1f} 0 0,0 {cx-r*.85:.1f},{cy-r*.1:.1f} Z" fill="{c["light"]}"/>'
             f'<path d="M{cx+r*.95:.1f},{cy+r*.2:.1f} A{r},{r} 0 0,1 {cx-r*.2:.1f},{cy+r*.98:.1f}" fill="none" stroke="{c["rim"]}" stroke-width="3"/>')
        return s + T(label, cx+lx, cy+ly, 19, 600, CREAM, anchor)
    b += disc(0, 33, 13, PAL["plate"], "", 0, 0) + chip("plate  x 0 · d 33", X(0), Y(33)+7, 19, 600, "middle")
    b += f'<circle cx="{X(0)}" cy="{Y(33)}" r="{8*K}" fill="none" stroke="{PAL["plate"]["shadow"]}" stroke-width="3"/>'
    b += disc(24.5, 29, 7.5, PAL["bowl"], "bowl  x 24.5 · d 29", 0, -7.5*K-12)
    b += disc(-21, 27, 4, PAL["apple"], "apple  x −21 · d 27", 0, 4*K+24)
    b += disc(-19, 39, 4, PAL["cup"], "cup  x −19 · d 39", 0, -4*K-12)
    # spoon: capsule 18 cm at 30 degrees
    sx, sy = X(2), Y(13)
    b += (f'<g transform="translate({sx},{sy}) rotate(-30)"><rect x="{-9*K}" y="{-.8*K}" width="{12*K}" height="{1.6*K}" rx="{.8*K}" fill="{PAL["spoon"]["mid"]}"/>'
          f'<ellipse cx="{5.5*K}" cy="0" rx="{3.5*K}" ry="{2.2*K}" fill="{PAL["spoon"]["mid"]}"/><ellipse cx="{5.5*K}" cy="0" rx="{2.4*K}" ry="{1.4*K}" fill="{PAL["spoon"]["light"]}"/></g>')
    b += T("spoon  x 2 · d 13, 30°", sx-20, sy+52, 19, 600, CREAM, "end")
    # bean
    b += f'<ellipse cx="{X(-32)}" cy="{Y(5)}" rx="{2.5*K}" ry="{2*K}" fill="{PAL["bean"]["mid"]}"/><circle cx="{X(-32)-4}" cy="{Y(5)-2}" r="2.5" fill="{DARK}"/><circle cx="{X(-32)+4}" cy="{Y(5)-2}" r="2.5" fill="{DARK}"/>'
    b += f'<circle cx="{X(-32)}" cy="{Y(5)}" r="{4*K}" fill="#FFB040" fill-opacity=".18"/>'
    b += T("tutor bean  x −32 · d 5", X(-32), Y(5)-24, 19, 600, CREAM, "middle")
    for key, r_cm, c, lab in [("rep", 4, PAL["rep"], "Repeat"), ("slow", 4, PAL["slow"], "Slower"), ("gear", 2.5, PAL["gear"], "gear")]:
        x, d = HOME[key]
        b += f'<circle cx="{X(x)}" cy="{Y(d)}" r="{r_cm*K}" fill="{c["mid"]}"/><circle cx="{X(x)-r_cm*K*.3:.1f}" cy="{Y(d)-r_cm*K*.3:.1f}" r="{r_cm*K*.45:.1f}" fill="{c["light"]}"/>'
    b += T("Repeat 14 · Slower 24 · gear 32   (d 6)", X(23), Y(6)+48, 18, 600, CREAM, "middle")
    # language panel footprint (24 wide, tilted 30 deg: 14.7 deep), 18 cm above
    dep = 17*math.cos(math.radians(30))
    b += f'<rect x="{X(18-12)}" y="{Y(10+dep/2):.1f}" width="{24*K}" height="{dep*K:.1f}" rx="10" fill="none" stroke="{CREAM}" stroke-width="3" stroke-dasharray="8 7"/>'
    b += T("language panel above, 18 cm up", X(18), Y(10+dep/2)-12, 18, 600, CREAM, "middle")
    # 57 cm object band
    bx0, bx1, by = X(-25), X(32), Y(52)
    b += (f'<path d="M{bx0},{by+12} L{bx0},{by} L{bx1},{by} L{bx1},{by+12}" fill="none" stroke="{STAR}" stroke-width="3"/>'
          + T("57 cm object band (was about 70)", (bx0+bx1)/2, by-12, 22, 700, STAR, "middle"))
    # dimension lines
    def dim_h(x0, x1, y, lab):
        return (f'<path d="M{x0},{y-8} L{x0},{y+8} M{x1},{y-8} L{x1},{y+8} M{x0},{y} L{x1},{y}" stroke="{CREAM}" stroke-width="2"/>'
                + chip(lab, (x0+x1)/2, y+8, 19, 600, "middle"))
    def dim_v(x, y0, y1, lab, side=1):
        return (f'<path d="M{x-8},{y0} L{x+8},{y0} M{x-8},{y1} L{x+8},{y1} M{x},{y0} L{x},{y1}" stroke="{CREAM}" stroke-width="2"/>'
                + chip(lab, x+side*14, (y0+y1)/2+7, 19, 600, "start" if side > 0 else "end"))
    b += dim_h(X(-60), X(60), Y(80)-34, "120 cm")
    b += dim_v(X(-60)-40, Y(80), Y(0), "80 cm", -1)
    b += dim_v(X(60)+40, Y(0), eye[1], "40 cm to the eye", 1)
    b += dim_v(X(-45), Y(0), Y(33), "d 33 (plate)", -1)
    # eye
    b += f'<circle cx="{eye[0]}" cy="{eye[1]}" r="11" fill="{CREAM}"/><circle cx="{eye[0]}" cy="{eye[1]}" r="4" fill="{DARK}"/>'
    b += T("eye: 45 cm above the top, looking at the plate", eye[0]+22, eye[1]+7, 19, 600, CREAM)
    b += chip("63.5° preview view: its footprint on the tabletop", X(-60)+12, Y(0)+160, 19, 600)
    # legend / title
    b += title("Table layout, top view, to scale", "120 × 80 cm, d = distance from the near edge, x = right of centre. Grid 10 cm.")
    b += chip("≥ 4 cm clear between objects", X(60)+30, Y(60), 19, 600)
    write("01-layout-top.svg", svgdoc(1600, 1000, b))

# ================================================================ 02 seat layout
def seat_layout():
    co = ""
    for name, lab, dx, dy in [("plate", "plate · d 33", 0, -120), ("apple", "apple · x −21", -60, -110), ("cup", "cup · d 39", -40, -140),
                              ("bowl", "bowl · x 24.5", 40, -130), ("spoon", "spoon · d 13", 70, 60)]:
        x, d = HOME[name]; sx, sy, _ = Pd(x, d, HEIGHT[name]/2)
        co += callout(lab, sx, sy, sx+dx, sy+dy, 20, "middle")
    bx, by, _ = Pd(-32, 5, 2)
    co += callout("bean · x −32 · d 5", bx, by, bx+20, by-90, 20)
    rx, ry, _ = Pd(24, 6, 1)
    co += callout("Repeat, Slower, gear · d 6", rx, ry, rx-40, ry-110, 20, "middle")
    co += chip("eye 45 cm above, 40 cm back · looking at the plate · 63.5° view", 800, 880, 20, 600, "middle")
    board("02-layout-seat.svg", "From the seat: the new layout", "everything fits the preview view; on Specs you glance down for the bean and buttons", callouts=co)

# ================================================================ state boards
def bean_xy(h=3):
    x, y, _ = Pd(-32, 5, h); return x, y

def boards():
    px, py, _ = Pd(0, 33, 13)
    board("10-start.svg", "Start", "table and objects pop in, wordmark over the plate, bean idle",
          lens_extra=wordmark(),
          callouts=callout("wordmark 2.5 s, then fades", px+150, py-30, px+300, py-90, 20)
          + callout("bean idle 1 s, then order 1", *bean_xy(), bean_xy()[0]+40, bean_xy()[1]-140, 20)
          + callout("pop-in 0.6 s, staggered", *Pd(24.5, 29, 8)[:2], 1250, 300, 20))
    bx, by = bean_xy()
    board("11-order.svg", "Order playing", "the voice comes from the bean; grabbing is allowed while it talks",
          bean="speaking",
          callouts=callout("“Put the apple on the plate.” (audio only)", bx+30, by-40, bx+40, by-170, 20)
          + callout("Repeat or Slower restarts the clip", *Pd(19, 6, 1)[:2], 1000, 640, 20, "middle"))
    board("12-waiting.svg", "Waiting", "no timer, no score",
          callouts=callout("15 s with no grab → the order repeats once", bx+20, by-30, bx+40, by-150, 20, faint=True))
    # take right: apple lifted in the hand
    ax, ad = HOME["apple"]
    sx, sy, ppc = Pd(ax, ad, 14)
    hand = hand_holding(sx, sy-4*ppc, ppc)
    board("13-take-right.svg", "Take: right", "“Take the apple.” Done the moment it is grabbed",
          bean="praise", lift={"apple": 14},
          lens_extra=sparkle_at(ax, ad, 14, 30), over=hand,
          callouts=callout("chime + praise + sparkle while you hold it", sx+60, sy-40, sx+180, sy-170, 20)
          + callout("let go: glides home, next order 1 s later", sx+40, sy+60, sx+170, sy+200, 20)
          + callout("praise hop 1.2 s", *bean_xy(6), bean_xy()[0]+30, bean_xy()[1]-150, 20))
    board("14-put-right.svg", "Put: right", "“Put the apple on the plate.” Released within 11 cm of the plate centre",
          bean="praise", pos={"apple": (-4, 34)}, lift={"apple": 1.5},
          lens_extra=sparkle_at(-4, 34, 6, 30),
          callouts=callout("after 0.5 s everything glides home (0.8 s), then 0.8 s quiet", *Pd(-4, 34, 10)[:2], 900, 210, 20, "middle")
          + callout("praise: 1 of 3 clips, rotated", *bean_xy(6), bean_xy()[0]+30, bean_xy()[1]-150, 20))
    board("15-wrong.svg", "Wrong drop", "the apple lands beside the bowl; it stays there",
          pos={"apple": (37, 34)},
          callouts=chip("no feedback · wrong drops: 1", 1560, 140, 24, 700, "end")
          + callout("no buzz, no red, no score", *Pd(37, 34, 4)[:2], 1250, 250, 20))
    board("16-hint1-slower.svg", "Hint 1: slower", "2 wrong drops → the order replays slowly",
          bean="speaking", slow="pressed",
          callouts=callout("2 wrong → slow replay (separate take, about 0.75×)", bx+30, by-40, bx+40, by-170, 20)
          + callout("Slower lights as if pressed (it doesn't count as a hint when you press it)", *Pd(24, 6, 2)[:2], 1580, 610, 18, "end"))
    board("17-hint2-tags.svg", "Hint 2: word tags", "3 wrong → the order's nouns appear on the objects",
          lens_extra=tag("apple", "apple", -21, 27, 8, -10) + tag("plate", "plate", 0, 33, 4),
          callouts=callout("tag 5 cm tall, 2 cm above the object", *Pd(-27, 27, 13)[:2], 60, 420, 20)
          + callout("container gets a tag too", *Pd(0, 33, 9)[:2], 1050, 250, 20))
    board("18-hint3-glow.svg", "Hint 3: glow", "4 wrong → the apple glows, the plate gets a soft ring",
          lens_extra_back=ring_on(0, 33, 14),
          lens_extra=tag("apple", "apple", -21, 27, 8, -10) + tag("plate", "plate", 0, 33, 4) + glow_apple(-21, 27),
          callouts=callout("glow breathes 55–80 % over 1.6 s", *Pd(-27, 27, 2)[:2], 60, 560, 20)
          + callout("ring = the container", *Pd(14, 33, 0)[:2], 1250, 300, 20))
    cx, cy, _ = Pd(24.5, 29, 16)
    board("19-two-step.svg", "Two-step: step 1 done", "“Put the apple in the bowl, then the spoon on the plate.”",
          pos={"apple": (24.5, 29)}, lift={"apple": 3},
          lens_extra=chime_note(cx+60, cy-10, 1.4),
          callouts=callout("small step chime, no praise, objects stay", cx+90, cy-10, cx+120, cy-110, 20, "middle")
          + callout("bean listens for step 2 (idle)", *bean_xy(), bean_xy()[0]+40, bean_xy()[1]-150, 20)
          + chip("hints count per step", 800, 880, 20, 600, "middle")
          + chip("order wording: text to be checked", 42, 150, 18, 700, "start", fill=STAR))
    board("20-language.svg", "Language panel", "gear → panel; the bean is quiet and objects can't be grabbed",
          gear="pressed", lens_extra=lang_panel(), over=aim_ray(),
          callouts=chip("panel 24 × 17 cm, 18 cm above the buttons, tilted 30°", 1580, 140, 20, 600, "end")
          + chip("buttons 11 × 7 cm · English is the default", 1580, 178, 20, 600, "end")
          + chip("panel at x +18: inside the 63.5° view (at +30 it was 7 cm out)", 800, 880, 20, 700, "middle", fill=STAR))
    board("21-language-sl.svg", "After the switch: Slovenščina", "the current order replays in Slovene; hint state and tags carry over",
          bean="speaking",
          lens_extra=tag("jabolko", "apple", -21, 27, 8, -11) + tag("krožnik", "plate", 2, 33, 4),
          callouts=callout("“Daj jabolko na krožnik.”", bx+30, by-40, bx+40, by-170, 20)
          + chip("tags read the dictionary form from orders.ts", 1580, 140, 20, 600, "end")
          + chip("sentence: text to be checked (native speaker)", 1580, 178, 18, 700, "end", fill=STAR))
    board("22-recap.svg", "Recap", "after order 12: each hinted order once more, hints fresh",
          bean="speaking",
          callouts=callout("“Let's do the tricky ones again.”", bx+30, by-40, bx+40, by-170, 20)
          + chip("recap 2/3", 1560, 140, 26, 700, "end"))
    hop = {n: 4 for n in ("plate", "bowl", "cup", "apple", "spoon")}
    marks = "".join(hop_marks(*HOME[n]) for n in hop)
    board("23-end.svg", "End", "“Great, we're done.” The table stays; restart the lens to go again",
          bean="praise", lift=hop, lens_extra=wordmark(), over=marks,
          callouts=callout("every object does a small hop", *Pd(24.5, 29, 12)[:2], 1250, 300, 20)
          + callout("praise hop", *bean_xy(6), bean_xy()[0]+30, bean_xy()[1]-150, 20))

# ================================================================ thumbnails
CROP = "60 250 1500 650"   # the object band, from the seat
def thumb(body, x, y, w, crop=CROP):
    vx, vy, vw, vh = map(float, crop.split())
    h = w*vh/vw
    return (f'<rect x="{x-3}" y="{y-3}" width="{w+6}" height="{h+6}" rx="12" fill="{CREAM}" fill-opacity=".9"/>'
            f'<svg x="{x}" y="{y}" width="{w}" height="{h:.1f}" viewBox="{crop}" preserveAspectRatio="xMidYMid slice">{body}</svg>'), h

def flow():
    W, H = 2400, 700
    b = ""
    tw = 200
    ax, ad = HOME["apple"]
    sx, sy, ppc = Pd(ax, ad, 14)
    steps = [
        ("Start", "wordmark 2.5 s", scene(lens_extra=wordmark())),
        ("Order", "bean speaks", scene(bean="speaking")),
        ("Waiting", "15 s → repeat once", scene()),
        ("Wrong drop", "nothing happens", scene(pos={"apple": (37, 34)})),
        ("Hint 1", "2 wrong: slower", scene(bean="speaking", slow="pressed")),
        ("Hint 2", "3 wrong: word tags", scene(lens_extra=tag("apple", "apple", -21, 27, 8, -10)+tag("plate", "plate", 0, 33, 4))),
        ("Hint 3", "4 wrong: glow + ring", scene(lens_extra_back=ring_on(0, 33, 14), lens_extra=glow_apple(-21, 27))),
        ("Right", "chime, praise, sparkle", scene(bean="praise", pos={"apple": (-4, 34)}, lift={"apple": 1.5}, lens_extra=sparkle_at(-4, 34, 6, 30))),
        ("Recap", "hinted orders again", scene(bean="speaking")),
        ("End", "closing line, hops", scene(bean="praise", lens_extra=wordmark())),
    ]
    xs = [40 + i*236 for i in range(len(steps))]
    ty = 190
    for (nm, sub, body), x in zip(steps, xs):
        t, h = thumb(body, x, ty, tw)
        b += t + T(nm, x, ty+h+38, 26, 700, CREAM) + T(sub, x, ty+h+66, 18, 500, MUTED)
    th = tw*650/1500
    mid = ty + th/2
    for i in range(len(steps)-1):
        x0 = xs[i]+tw+6; x1 = xs[i+1]-8
        b += f'<path d="M{x0},{mid} L{x1-8},{mid}" stroke="{CREAM}" stroke-width="4"/><polygon points="{x1-12},{mid-8} {x1},{mid} {x1-12},{mid+8}" fill="{CREAM}"/>'
    # wrong-drop loop (wrong → wrong) and the hint ladder bracket
    wx = xs[3]+tw/2
    b += f'<path d="M{wx-40},{ty-6} C{wx-40},{ty-70} {wx+40},{ty-70} {wx+40},{ty-6}" fill="none" stroke="{STAR}" stroke-width="4"/><polygon points="{wx+32},{ty-16} {wx+40},{ty-4} {wx+48},{ty-16}" fill="{STAR}"/>'
    b += T("each release that doesn't finish = 1 wrong", wx, ty-80, 18, 600, STAR, "middle")
    hx0, hx1 = xs[4], xs[6]+tw
    b += f'<path d="M{hx0},{ty+th+86} L{hx0},{ty+th+100} L{hx1},{ty+th+100} L{hx1},{ty+th+86}" fill="none" stroke="{STAR}" stroke-width="3"/>'
    b += T("hint ladder, per order or step; clears when done", (hx0+hx1)/2, ty+th+128, 19, 600, STAR, "middle")
    # next-order loop: right → order, ×12
    rx0 = xs[7]+tw/2; ox = xs[1]+tw/2; ly = ty+th+170
    b += (f'<path d="M{rx0},{ty+th+80} L{rx0},{ly} L{ox},{ly} L{ox},{ty+th+80}" fill="none" stroke="{CREAM}" stroke-width="4"/>'
          f'<polygon points="{ox-9},{ty+th+92} {ox},{ty+th+78} {ox+9},{ty+th+92}" fill="{CREAM}"/>')
    b += chip("next order · ×12", (rx0+ox)/2, ly+8, 22, 700, "middle")
    # phases bar
    py = ly+70
    x0, x1 = xs[1], xs[7]+tw
    segs = [("orders 1–5: take", 5, PAL["rep"]["mid"]), ("orders 6–10: put (+ place)", 5, PAL["slow"]["mid"]), ("11–12: two-step", 2, PAL["gear"]["mid"])]
    cx = x0; tot = 12
    for lab, n, col in segs:
        w = (x1-x0)*n/tot
        b += f'<rect x="{cx+2:.1f}" y="{py}" width="{w-4:.1f}" height="40" rx="20" fill="{col}"/>' + T(lab, cx+w/2, py+28, 20, 700, "#FFFFFF", "middle")
        cx += w
    b += T("take: done on grab · put: done on release on/in the container · two-step: each step on its own", (x0+x1)/2, py+76, 19, 500, MUTED, "middle")
    b += chip("only if any order was hinted", xs[8]+tw/2, ty+th+100, 17, 600, "middle")
    b += title("A session, start to end", "about 12 orders, then a recap of the hinted ones; no score, no timer")
    write("03-flow.svg", svgdoc(W, H, b, DARK))

# ================================================================ 30 drop zones
def zones():
    W, H = 1600, 1000
    K = 9.0
    b = ""
    def apple_top(cx, cy, ok=None, lab=""):
        s = f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{4*K}" fill="{PAL["apple"]["mid"]}"/><circle cx="{cx-1.2*K:.1f}" cy="{cy-1.2*K:.1f}" r="{1.6*K}" fill="{PAL["apple"]["light"]}"/><circle cx="{cx:.1f}" cy="{cy:.1f}" r="4" fill="{CREAM}"/>'
        if ok is not None:
            col = "#6EE05A" if ok else "#FF8A6A"
            s += f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{4*K+6}" fill="none" stroke="{col}" stroke-width="4"/>'
            s += chip(lab, cx, cy+4*K+38, 20, 700, "middle", fill=col)
        return s
    def panel(x, y, w, h, ttl):
        return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="{G}"/>'
                + chip(ttl, x+18, y+40, 22, 700))
    # plate
    px, py = 60, 140; pw, ph = 700, 400
    b += panel(px, py, pw, ph, "On the plate: within 11 cm")
    c = (px+pw/2-40, py+ph/2-10)
    b += f'<circle cx="{c[0]}" cy="{c[1]}" r="{13*K}" fill="{PAL["plate"]["mid"]}"/><circle cx="{c[0]}" cy="{c[1]}" r="{8*K}" fill="{PAL["plate"]["light"]}"/>'
    b += f'<circle cx="{c[0]}" cy="{c[1]}" r="{11*K}" fill="{CREAM}" fill-opacity=".12" stroke="{CREAM}" stroke-width="3" stroke-dasharray="10 7"/>'
    b += f'<circle cx="{c[0]}" cy="{c[1]}" r="5" fill="{DARK}"/>'
    b += f'<path d="M{c[0]},{c[1]} L{c[0]-11*K*.7:.1f},{c[1]-11*K*.71:.1f}" stroke="{CREAM}" stroke-width="2.5"/>' + T("11 cm", c[0]-70, c[1]-40, 19, 700, CREAM, "end")
    b += apple_top(c[0]+10*K, c[1], True, "10 cm: counts ✓")
    b += apple_top(c[0]-12*K*.6, c[1]+12*K*.8, False, "12 cm: doesn't")
    b += T("plate radius 13 − 2 = 11, measured centre to centre in x, z", px+20, py+ph-18, 17, 500, CREAM)
    # bowl
    bx, by = 820, 140; bw, bh = 340, 400
    b += panel(bx, by, bw, bh, "In the bowl: 6.5 cm")
    c = (bx+bw/2, by+bh/2+20)
    b += f'<circle cx="{c[0]}" cy="{c[1]}" r="{7.5*K}" fill="{PAL["bowl"]["mid"]}"/><circle cx="{c[0]}" cy="{c[1]}" r="{6*K}" fill="{PAL["bowl"]["shadow"]}"/>'
    b += f'<circle cx="{c[0]}" cy="{c[1]}" r="{6.5*K}" fill="none" stroke="{CREAM}" stroke-width="3" stroke-dasharray="8 6"/><circle cx="{c[0]}" cy="{c[1]}" r="5" fill="{CREAM}"/>'
    b += T("snaps in, centred", c[0], by+bh-24, 19, 600, CREAM, "middle")
    # cup + spoon
    cx0, cy0 = 1200, 140; cw, chh = 340, 400
    b += panel(cx0, cy0, cw, chh, "Spoon in the cup: 6 cm")
    c = (cx0+cw/2, cy0+chh/2+10)
    b += f'<circle cx="{c[0]}" cy="{c[1]}" r="{4*K}" fill="{PAL["cup"]["mid"]}"/><circle cx="{c[0]}" cy="{c[1]}" r="{3*K}" fill="{DARK}" fill-opacity=".55"/>'
    b += f'<circle cx="{c[0]}" cy="{c[1]}" r="{6*K}" fill="none" stroke="{CREAM}" stroke-width="3" stroke-dasharray="8 6"/>'
    b += (f'<g transform="translate({c[0]+4*K},{c[1]+2*K}) rotate(-30)"><rect x="{-9*K}" y="{-.8*K}" width="{12*K}" height="{1.6*K}" rx="{.8*K}" fill="{PAL["spoon"]["mid"]}"/>'
          f'<ellipse cx="{5.5*K}" cy="0" rx="{3.5*K}" ry="{2.2*K}" fill="{PAL["spoon"]["mid"]}"/><circle cx="0" cy="0" r="5" fill="{CREAM}"/></g>')
    b += T("from the spoon's centre; stands at 20°", c[0], cy0+chh-24, 18, 600, CREAM, "middle")
    # off the table
    ox, oy = 60, 580; ow, oh = 1480, 360
    b += f'<rect x="{ox}" y="{oy}" width="{ow}" height="{oh}" rx="18" fill="#2A231B"/>'
    b += f'<rect x="{ox+40}" y="{oy+60}" width="{900}" height="{oh-100}" rx="8" fill="{G}"/>'
    b += chip("Off the table: glides home in 0.8 s", ox+18, oy+40, 22, 700)
    hx, hy = ox+520, oy+200
    b += apple_top(hx, hy)
    b += T("home", hx, hy+60, 18, 600, CREAM, "middle")
    dx, dy = ox+40+900+70, oy+140
    b += apple_top(dx, dy, False, "centre outside 120 × 80")
    b += f'<path d="M{dx-50},{dy+10} Q{(dx+hx)/2},{dy+90} {hx+50},{hy-10}" fill="none" stroke="{CREAM}" stroke-width="4" stroke-dasharray="3 10" stroke-linecap="round"/><polygon points="{hx+44},{hy-26} {hx+42},{hy-2} {hx+64},{hy-12}" fill="{CREAM}"/>'
    b += T("table edge", ox+40+900-10, oy+90, 18, 600, CREAM, "end")
    b += chip("other drops stay where they land · overlaps allowed, no pushing", ox+ow-20, oy+oh-30, 20, 600, "end")
    b += title("Drop zones, top view", "a drop counts when the released object's centre is within the circle (x, z only)")
    write("30-drop-zones.svg", svgdoc(W, H, b, DARK))

# ================================================================ 40 video storyboard
def video():
    W, H = 2400, 900
    b = ""
    ax, ad = HOME["apple"]
    sx, sy, ppc = Pd(ax, ad, 14)
    frames = [
        ("0:00–0:10", "Wordmark over the table", "“Naredim: learn a language by acting it out.”", scene(lens_extra=wordmark())),
        ("0:10–0:25", "Why glasses", "real-size objects, your hands, your kitchen; hear and act, not look and pick", scene(bean="praise", lift={"apple": 14}, over=hand_holding(sx, sy-4*ppc, ppc))),
        ("0:25–1:10", "English: 2 take, 2 put", "the rewards", scene(bean="praise", pos={"apple": (-4, 34)}, lift={"apple": 1.5}, lens_extra=sparkle_at(-4, 34, 6, 30))),
        ("1:10–1:40", "Wrong drops → hints", "nothing happens; slower, word tags, glow; success", scene(lens_extra_back=ring_on(0, 33, 14), lens_extra=tag("apple", "apple", -21, 27, 8, -10)+glow_apple(-21, 27))),
        ("1:40–2:05", "Gear → Slovenščina", "a Slovene order; success", scene(gear="pressed", lens_extra=lang_panel())),
        ("2:05–2:30", "Two-step, recap, close", "step chime; “Let's do the tricky ones again.”", scene(pos={"apple": (24.5, 29)}, lift={"apple": 3})),
        ("2:30–2:55", "How it was built", "CLAD, SIK, UI Kit, LEAF tests passing; what's next; the TPR caveat", None),
    ]
    tw = 316
    for i, (tc, hd, sub, body) in enumerate(frames):
        x = 40 + i*334; y = 200
        if body is not None:
            t, h = thumb(body, x, y, tw, "0 40 1600 860")
        else:
            h = tw*860/1600
            t = (f'<rect x="{x-3}" y="{y-3}" width="{tw+6}" height="{h+6}" rx="12" fill="{CREAM}" fill-opacity=".9"/><rect x="{x}" y="{y}" width="{tw}" height="{h}" fill="#2A231B"/>'
                 + T("CLAD · SIK · UI Kit", x+tw/2, y+h/2-24, 24, 700, CREAM, "middle")
                 + T("LEAF tests per criterion", x+tw/2, y+h/2+14, 22, 700, "#6EE05A", "middle")
                 + T("next: your real table", x+tw/2, y+h/2+50, 18, 500, MUTED, "middle"))
        b += t
        b += chip(tc, x+8, y-20, 22, 700, fill=STAR)
        b += T(hd, x, y+h+42, 24, 700, CREAM)
        # wrap sub into lines of ~34 chars
        words, line, lines = sub.split(), "", []
        for wd in words:
            if len(line)+len(wd)+1 > 32:
                lines.append(line); line = wd
            else:
                line = (line+" "+wd).strip()
        lines.append(line)
        for k, ln in enumerate(lines):
            b += T(ln, x, y+h+74+k*26, 18, 500, MUTED)
    b += f'<rect x="40" y="680" width="{7*334-18}" height="10" rx="5" fill="{CREAM}" fill-opacity=".15"/>'
    for sec in range(0, 181, 30):
        xx = 40 + (7*334-18)*sec/175
        if xx <= 40+7*334-18:
            b += f'<rect x="{xx-1:.1f}" y="672" width="2" height="26" fill="{CREAM}"/>' + T(f"{sec//60}:{sec%60:02d}", xx, 728, 17, 600, MUTED, "middle")
    b += title("Demo video, under 3 min", "Interactive Preview, 1080p screen capture, camera at the seat, the mouse as the hand")
    write("40-video.svg", svgdoc(W, H, b, DARK))

# ================================================================ 50 plan
def plan_gantt():
    W, H = 2400, 900
    days = ["Tue 25", "Wed 26", "Thu 27", "Fri 28", "Sat 29", "Sun 30", "Mon 1", "Tue 2", "Wed 3", "Thu 4", "Fri 5", "Sat 6", "Sun 7"]
    x0, x1 = 330, 2360
    dw = (x1-x0)/len(days)
    X = lambda i: x0 + i*dw
    b = ""
    top = 170
    for i, dname in enumerate(days):
        b += f'<rect x="{X(i)+1:.1f}" y="{top}" width="{dw-2:.1f}" height="560" fill="#FFFFFF" fill-opacity="{.05 if i % 2 else .02}"/>'
        b += T(dname, X(i)+dw/2, top-14, 20, 600, CREAM, "middle")
    b += T("Nov", X(0)+6, top-44, 18, 600, MUTED) + T("Dec", X(6)+6, top-44, 18, 600, MUTED)
    rows = [
        ("Chat 1 · basic flow", 0, 3, PAL["rep"]["mid"], "B1 B2 B4 → B3 B5 → B8 · LEAF green on placeholders"),
        ("Chat 2 · look", 3, 6, PAL["bean"]["mid"], "B7 → B6 · design system as source · LEAF re-run"),
        ("Chat 3 · polish", 6, 8, PAL["slow"]["mid"], "B9 + walkthrough fixes · TTS in"),
        ("Review fixes, video", 9, 12, PAL["gear"]["mid"], "fixes · record + edit · repo public · Devpost text"),
        ("Daniel, in parallel", 0, 8, "#6B5A46", "116 TTS clips · native check sl/pt/de · repo remote"),
    ]
    for k, (lab, a, z, col, note) in enumerate(rows):
        y = top + 40 + k*92
        b += T(lab, 40, y+34, 22, 700, CREAM)
        b += f'<rect x="{X(a)+4:.1f}" y="{y}" width="{X(z)-X(a)-8:.1f}" height="50" rx="25" fill="{col}"/>'
        b += T(note, X(a)+22, y+33, 19, 600, "#FFFFFF")
    # markers
    rx = X(8)+dw*0.6
    b += f'<line x1="{rx:.1f}" y1="{top}" x2="{rx:.1f}" y2="{top+560}" stroke="{STAR}" stroke-width="4"/>' + chip("Wed 3 Dec 12:00 ET (18:00 CET): live review", rx-6, top+530, 19, 700, "end", fill=STAR)
    sx = X(11)+dw*0.8
    b += f'<line x1="{sx:.1f}" y1="{top}" x2="{sx:.1f}" y2="{top+560}" stroke="{CREAM}" stroke-width="3" stroke-dasharray="6 6"/>' + chip("aim: submit Sat 6 evening", sx-6, top+490, 18, 600, "end")
    dx = X(12)+dw*0.96
    b += f'<line x1="{dx:.1f}" y1="{top}" x2="{dx:.1f}" y2="{top+560}" stroke="{PINK}" stroke-width="5"/>' + chip("Sun 7 Dec 23:00 CET: deadline", dx-6, top+30, 19, 700, "end", fill=PINK)
    # WP chips
    wps = [("B1", "S", 1), ("B2", "M", 1), ("B4", "S", 1), ("B3", "M", 1), ("B5", "M", 1), ("B8", "M", 1), ("B7", "L", 2), ("B6", "M", 2), ("B9", "S", 3)]
    chatcol = {1: PAL["rep"]["mid"], 2: PAL["bean"]["mid"], 3: PAL["slow"]["mid"]}
    wid = {"S": 90, "M": 150, "L": 260}
    y = 790; cx = 330
    b += T("Work packages (agent time: S under ½ day, M about 1 day, L about 2 days)", 40, y-14, 19, 600, MUTED)
    for wp, sz, ch in wps:
        w = wid[sz]
        b += f'<rect x="{cx}" y="{y}" width="{w}" height="46" rx="23" fill="{chatcol[ch]}"/>' + T(f"{wp} · {sz}", cx+w/2, y+31, 20, 700, "#FFFFFF", "middle")
        cx += w + 12
    b += T("in chat order; one Lens Studio scene, one writer at a time", cx+20, y+31, 19, 500, MUTED)
    b += title("Build plan, 25 Nov → 7 Dec", "three CLAD chats one after another; Daniel's track runs alongside")
    write("50-plan.svg", svgdoc(W, H, b, DARK))

# ================================================================ 50 plan (v2: PM + tech lead, maximum parallel; design.md §7)
def plan_gantt2():
    W, H = 2400, 900
    days = ["Tue 25", "Wed 26", "Thu 27", "Fri 28", "Sat 29", "Sun 30", "Mon 1", "Tue 2", "Wed 3", "Thu 4", "Fri 5", "Sat 6", "Sun 7"]
    x0, x1 = 300, 2370
    dw = (x1-x0)/len(days)
    X = lambda t: x0 + t*dw          # t in days from Tue 25 00:00
    b = ""
    gtop, gbot = 178, 790
    # wave bands
    waves = [(0, 1, "wave 0", .10), (1, 2, "wave 1", .06), (2, 5, "wave 2", .10), (5, 8, "wave 3", .06)]
    for a, z, lab, op in waves:
        b += f'<rect x="{X(a)+1:.1f}" y="{gtop-58}" width="{X(z)-X(a)-2:.1f}" height="{gbot-gtop+58}" rx="10" fill="{STAR}" fill-opacity="{op}"/>'
        b += T(lab, (X(a)+X(z))/2, gtop-34, 19, 700, STAR, "middle")
    b += f'<rect x="{X(8)+1:.1f}" y="{gtop-58}" width="{X(13)-X(8)-2:.1f}" height="{gbot-gtop+58}" rx="10" fill="#FFFFFF" fill-opacity=".03"/>'
    b += T("review, fixes, submit", (X(8)+X(13))/2, gtop-34, 19, 700, MUTED, "middle")
    for i, dn in enumerate(days):
        b += T(dn, X(i)+dw/2, gtop-8, 19, 600, CREAM, "middle")
        if i:
            b += f'<line x1="{X(i):.1f}" y1="{gtop}" x2="{X(i):.1f}" y2="{gbot}" stroke="#FFFFFF" stroke-opacity=".07" stroke-width="1.5"/>'
    def bar(a, z, y, h, col, lab="", tcol="#FFFFFF", fs=18, dashed=False, op=1):
        r = min(h/2, 14)
        if dashed:
            s_ = f'<rect x="{X(a)+3:.1f}" y="{y}" width="{X(z)-X(a)-6:.1f}" height="{h}" rx="{r}" fill="{col}" fill-opacity=".18" stroke="{col}" stroke-width="3" stroke-dasharray="9 7"/>'
        else:
            s_ = f'<rect x="{X(a)+3:.1f}" y="{y}" width="{X(z)-X(a)-6:.1f}" height="{h}" rx="{r}" fill="{col}" fill-opacity="{op}"/>'
        if lab:
            s_ += T(lab, X(a)+14, y+h/2+fs*.36, fs, 700, tcol)
        return s_
    LS, F, TL, PMc, DAN = PAL["rep"]["mid"], PAL["slow"]["mid"], PAL["gear"]["mid"], "#6B5A46", PAL["bean"]["mid"]
    lanes = []
    y = gtop + 12
    def lane(name, sub, h):
        nonlocal y, b
        top = y
        b += f'<rect x="24" y="{top}" width="{x1-24}" height="{h}" rx="12" fill="#FFFFFF" fill-opacity=".025"/>'
        b += T(name, 40, top+h/2+(0 if sub else 8), 22, 700, CREAM)
        if sub:
            b += T(sub, 40, top+h/2+26, 15, 500, MUTED)
        y += h + 10
        return top
    # tech lead
    t = lane("Tech lead", "opus", 56)
    b += bar(0, .95, t+10, 36, TL, "T0 contracts · S", fs=16)
    b += bar(.95, 10.6, t+19, 18, TL, op=.45) + T("rulings: design notes, final commits OK'd", X(1)+14, t+33, 16, 600, CREAM)
    # PM
    t = lane("PM", "sonnet", 40)
    b += bar(0, 13, t+13, 14, PMc) + T("dispatch · landings · dashboard", X(4)+14, t+11, 15, 600, MUTED)
    # LS lane
    t = lane("LS lane", "the one scene writer", 64)
    for a, z, lab in [(0, .5, "T1 spike"), (.5, 1, "W1"), (1.4, 2.4, "L1 grab + drop"), (2.4, 3, "L2 UI"), (3, 4, "L3 toon look"), (4, 5, "L4 hints + reward"), (5, 8, "wave 3: LEAF runs, fixes, polish, draft video"), (9, 10.6, "review fixes, final video")]:
        b += bar(a, z, t+10, 44, LS, lab, fs=17, op=1 if a < 9 else .6)
    # LS lane 2 (conditional)
    t = lane("LS lane 2", "if T1 says yes", 64)
    b += bar(1.4, 2.2, t+10, 44, PAL["rep"]["light"], "L3 prefab", CREAM, 17, dashed=True)
    b += bar(2.2, 3, t+10, 44, PAL["rep"]["light"], "L4 prefab", CREAM, 17, dashed=True)
    b += T("only if T1 spike says yes: L3 + L4 built as prefabs in parallel, placed by the integrator", X(3)+14, t+40, 17, 600, PAL["rep"]["rim"])
    # file lanes
    fl = [("F1 engine · M", 1), ("F2 drop resolver · S", .5), ("F3 orders.ts · S", .5), ("F4 audio · S", .5), ("F5 LEAF scenarios · M", 1), ("F6 meshes · M", 1), ("F7 docs, Devpost · S", .5)]
    t = lane("File lanes", "no Lens Studio, jj workspaces", 7*25+14)
    for k, (lab, size) in enumerate(fl):
        b += bar(1, 2, t+8+k*25, 21, F, lab, fs=14, op=1 if size == 1 else .7)
    b += T("wave 1: all seven in parallel as soon as T0 lands; Node tests, no editor", X(3)+14, t+96, 18, 600, PAL["slow"]["rim"])
    # Daniel
    t = lane("Daniel", "in parallel", 92)
    for dday in [.3, .8, 1.3, 1.6, 1.9, 2.4, 2.9, 3.9, 4.9, 6.5, 7.5, 9.5, 10.4]:
        cx, cy = X(dday), t+18
        b += f'<polygon points="{cx:.1f},{cy-9} {cx+9:.1f},{cy} {cx:.1f},{cy+9} {cx-9:.1f},{cy}" fill="{DAN}"/>'
    b += T("◆ = landing grant (slug + commit id): the pace-setter", X(10.7), t+24, 15, 600, DAN) if False else T("diamonds = landing grants (slug + commit id): the pace-setter", X(5)+14, t+80, 15, 600, DAN)
    b += bar(1, 8, t+34, 24, DAN, "real TTS clips (116, same names)", fs=15, op=.75)
    b += bar(1, 5, t+62, 24, DAN, "native check sl / pt / de", fs=15, op=.55)
    b += bar(9, 10, t+62, 24, DAN, "repo remote", fs=15, op=.55)
    # milestones
    def flag(tday, lab, col, ly, anchor="start"):
        xx = X(tday)
        out = f'<line x1="{xx:.1f}" y1="{gtop}" x2="{xx:.1f}" y2="{ly-6}" stroke="{col}" stroke-width="4"/>'
        out += f'<polygon points="{xx:.1f},{ly-30} {xx+22:.1f},{ly-22} {xx:.1f},{ly-14}" fill="{col}"/>'
        out += chip(lab, xx+(28 if anchor == "start" else -8), ly-12, 19, 700, anchor, fill=col)
        return out
    fy = gbot + 46
    b += flag(3, "Thu 27: basic flow + LEAF 1–5", "#6EE05A", fy, "end")
    b += flag(8+18/24, "Wed 3 Dec 18:00 CET: live review", STAR, fy, "end")
    b += flag(11, "Fri 5: submit", "#FFFFFF", fy, "end")
    b += flag(12+23/24, "Sun 7 23:00: deadline", PINK, fy, "end")
    # buffer bracket
    bx0, bx1, by = X(11), X(12+23/24), gtop+4
    b += (f'<path d="M{bx0:.1f},{by+14} L{bx0:.1f},{by} L{bx1:.1f},{by} L{bx1:.1f},{by+14}" fill="none" stroke="{CREAM}" stroke-width="3"/>')
    b += chip("2 days buffer", (bx0+bx1)/2, by+40, 18, 700, "middle")
    b += T("Bottleneck = one Lens Studio scene writer; everything else runs in parallel", 40, H-22, 22, 700, STAR)
    b += title("Build plan: PM + tech lead, maximum parallel", "25 Nov → 7 Dec · waves 0–3 · Daniel grants each landing on local main")
    write("50-plan.svg", svgdoc(W, H, b, DARK))

if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[2] == "plan":
        plan_gantt2()
    else:
        plan(); seat_layout(); boards(); flow(); zones(); video(); plan_gantt2()
