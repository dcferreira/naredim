#!/usr/bin/env python3
"""Builds the 'Idrija Lace Light' mockups. Run: python3 build.py (writes into ../)."""
import math, os

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

IVORY = "#FFF6E6"
HONEY = "#FFCB6B"
SKY = "#7CCBFF"
TINT = {
    "apple": "#FF6F5E",
    "cup": "#5CBFFF",
    "spoon": "#B4BEFF",
    "plate": "#FFD27F",
    "bowl": "#5FE3A1",
    "honey": HONEY,
    "ivory": IVORY,
    "sky": "#7CCBFF",
}

FONTS = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
         'family=Atkinson+Hyperlegible:wght@400;700&family=Fraunces:opsz,wght,SOFT@9..144,600,100&display=swap">')


def f(x):
    return f"{x:.1f}".rstrip("0").rstrip(".")


# ---------------------------------------------------------------- defs
def defs():
    parts = ['<defs>',
             '<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>',
             '<filter id="halo" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>',
             '<filter id="wide" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="18"/></filter>']
    for k, c in TINT.items():
        # diamond net ground with a tiny knot at each crossing (Idrija lace "net" ground)
        parts.append(
            f'<pattern id="net-{k}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
            f'<path d="M0 0H7M0 0V7" stroke="{c}" stroke-width="0.8" stroke-opacity="0.75"/>'
            f'<circle cx="0" cy="0" r="1.1" fill="{c}"/></pattern>')
        parts.append(
            f'<radialGradient id="vol-{k}" cx="0.36" cy="0.3" r="0.8">'
            f'<stop offset="0" stop-color="{IVORY}" stop-opacity="0.3"/>'
            f'<stop offset="0.45" stop-color="{c}" stop-opacity="0.22"/>'
            f'<stop offset="1" stop-color="{c}" stop-opacity="0.06"/></radialGradient>')
        parts.append(
            f'<radialGradient id="glow-{k}"><stop offset="0" stop-color="{c}" stop-opacity="0.9"/>'
            f'<stop offset="0.5" stop-color="{c}" stop-opacity="0.3"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient>')
    parts.append('</defs>')
    return "".join(parts)


# ---------------------------------------------------------------- primitives
def tape(d, c, w=5.0, op=1.0):
    """Idrija 'ris': a narrow woven tape. Soft glow + tinted band + ivory cross-stitches."""
    return (f'<g opacity="{op}" fill="none" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="{d}" stroke="{c}" stroke-width="{f(w + 4)}" stroke-opacity=".35" filter="url(#soft)"/>'
            f'<path d="{d}" stroke="{c}" stroke-width="{f(w)}" stroke-opacity=".8"/>'
            f'<path d="{d}" stroke="{IVORY}" stroke-width="{f(w * 0.6)}" stroke-opacity=".85" stroke-dasharray="1.1 2.6" stroke-linecap="butt"/>'
            f'</g>')


def thread(d, c, w=1.1, op=0.9):
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-opacity="{op}" stroke-linecap="round"/>'


def body(d, k, net_op=0.55):
    return (f'<path d="{d}" fill="url(#vol-{k})"/>'
            f'<path d="{d}" fill="url(#net-{k})" opacity="{net_op}"/>')


def picots_ellipse(cx, cy, rx, ry, n, c, r=2.2, op=0.95, a0=0.0):
    out = []
    for i in range(n):
        a = a0 + 2 * math.pi * i / n
        out.append(f'<circle cx="{f(cx + rx * math.cos(a))}" cy="{f(cy + ry * math.sin(a))}" r="{r}" '
                   f'fill="none" stroke="{c}" stroke-width="1.3" stroke-opacity="{op}"/>')
    return "".join(out)


def ell(cx, cy, rx, ry):
    return (f"M{f(cx - rx)} {f(cy)}A{f(rx)} {f(ry)} 0 1 0 {f(cx + rx)} {f(cy)}"
            f"A{f(rx)} {f(ry)} 0 1 0 {f(cx - rx)} {f(cy)}Z")


def ground_ring(cx, cy, rx, ry, c, op=0.45):
    """No shadows on additive glass: ground each object with a faint ring of stitches instead."""
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="none" stroke="{c}" stroke-width="2.4" '
            f'stroke-dasharray="0.1 6" stroke-linecap="round" stroke-opacity="{op}"/>')


# ---------------------------------------------------------------- objects (local coords, centred)
def apple(k="apple", glow=False):
    c = TINT[k]
    d = "M0 -17C8 -26 26 -22 25 -4C24 14 12 25 0 22C-12 25 -24 14 -25 -4C-26 -22 -8 -26 0 -17Z"
    s = ""
    if glow:
        s += f'<ellipse cx="0" cy="0" rx="70" ry="66" fill="url(#glow-honey)" opacity=".85"/>'
        s += f'<ellipse cx="0" cy="0" rx="44" ry="42" fill="none" stroke="{HONEY}" stroke-width="10" stroke-opacity=".55" filter="url(#halo)"/>'
    s += ground_ring(0, 24, 30, 7, c)
    s += body(d, k)
    s += tape("M-14 3C-14 -9 -2 -11 0 -1C2 9 14 7 14 -4", c, 3.4)
    s += thread("M-18 -9Q-16 -16 -9 -18", IVORY, 2.2)
    s += tape(d, c, 5)
    s += thread("M0 -17Q1 -25 5 -30", c, 2.4)
    leaf = "M3 -25Q12 -34 20 -28Q11 -21 3 -25Z"
    s += body(leaf, "bowl", 0.8) + tape(leaf, TINT["bowl"], 2.6)
    if glow:
        s += picots_ellipse(0, 0, 38, 36, 18, HONEY, 2.6)
    return s


def cup(k="cup"):
    c = TINT[k]
    bd = "M-20 -22L-17 23Q0 30 17 23L20 -22Z"
    s = ground_ring(0, 27, 28, 6, c)
    s += body(bd, k)
    s += tape("M20 -12C35 -13 35 12 18 12", c, 4.2)
    s += f'<ellipse cx="0" cy="-22" rx="20" ry="6" fill="url(#net-{k})" opacity=".9"/>'
    for x in (-9, 0, 9):
        s += tape(ell(x, 2, 3.6, 3.6), c, 2.2)
    s += thread("M-18 9Q0 14 18 9", c, 1.1)
    s += thread("M-19 -5Q0 0 19 -5", c, 1.1)
    s += tape("M-20 -22L-17 23Q0 30 17 23L20 -22", c, 4.6)
    s += tape(ell(0, -22, 20, 6), c, 4.2)
    s += picots_ellipse(0, -22, 23, 8.5, 14, c, 1.8)
    return s


def spoon(k="spoon"):
    c = TINT[k]
    s = ground_ring(0, 12, 58, 8, c, 0.35)
    s += '<g transform="rotate(-20)">'
    bowl_d = ell(-37, 0, 17, 11)
    handle = "M-21 -2.5Q15 -5 54 -3.2Q59 0 54 3.2Q15 5 -21 2.5Z"
    s += body(bowl_d, k) + body(handle, k, 0.8)
    s += tape(ell(-38, -0.5, 9, 5.5), c, 2.2)
    s += thread("M-18 0Q16 -1 50 0", IVORY, 1.2)
    s += tape(handle, c, 3.4)
    s += tape(bowl_d, c, 4.4)
    s += tape(ell(52, 0, 3.5, 3.5), c, 1.8)
    s += '</g>'
    return s


def plate(k="plate", bright=1.0, inner=0.8):
    c = TINT[k]
    outer = ell(0, 0, 82, 30)
    inner = ell(0, 3, 56, 19)
    s = ground_ring(0, 7, 88, 32, c, 0.35)
    s += body(outer, k, 0.5 * bright)
    s += f'<path d="{inner}" fill="url(#vol-{k})" opacity="{inner}"/>'
    s += thread(ell(0, 1.5, 69, 24.5), c, 1.0)
    # little loops between the two rims (brides with picots)
    for i in range(16):
        a = 2 * math.pi * i / 16
        x, y = 69 * math.cos(a), 1.5 + 24.5 * math.sin(a)
        s += f'<circle cx="{f(x)}" cy="{f(y)}" r="3.2" fill="none" stroke="{c}" stroke-width="1.6"/>'
    s += tape(inner, c, 3.4)
    s += tape(outer, c, 5.2, bright)
    s += picots_ellipse(0, 0, 87, 33, 40, c, 2.0)
    return s


def bowl(k="bowl"):
    c = TINT[k]
    rim_y = -14
    bd = f"M-47 {rim_y}C-46 14 -26 30 0 30C26 30 46 14 47 {rim_y}Z"
    s = ground_ring(0, 32, 36, 7, c)
    s += body(bd, k)
    s += f'<ellipse cx="0" cy="{rim_y}" rx="42" ry="10" fill="url(#vol-{k})"/>'
    s += f'<ellipse cx="0" cy="{rim_y}" rx="42" ry="10" fill="url(#net-{k})" opacity=".5"/>'
    s += tape("M-38 5Q-28 -4 -19 5T0 5T19 5T38 5", c, 3.0)
    s += thread("M-30 17Q0 26 30 17", c, 1.1)
    s += tape(f"M-47 {rim_y}C-46 14 -26 30 0 30C26 30 46 14 47 {rim_y}", c, 4.8)
    s += tape(ell(0, rim_y, 47, 13), c, 4.6)
    s += tape(ell(0, 31, 15, 3.6), c, 2.2)
    s += picots_ellipse(0, rim_y, 51, 16.5, 26, c, 1.9)
    return s


# ---------------------------------------------------------------- tutor dot
def rosette(c_ring, c_petal, petals=8, pr=8.5, scale=1.0):
    s = f'<g transform="scale({scale})">'
    for i in range(petals):
        a = 360 * i / petals
        s += (f'<ellipse cx="0" cy="-{pr}" rx="3.6" ry="5.6" transform="rotate({a})" fill="{c_petal}" fill-opacity=".35" '
              f'stroke="{c_petal}" stroke-width="1.5"/>')
    s += tape(ell(0, 0, 14, 14), c_ring, 3.4)
    s += f'<circle r="3.6" fill="{IVORY}"/>'
    s += '</g>'
    return s


def dot(state="idle", animate=True):
    """state: idle | speaking | praise. Sits on the table: rings lie flat (ellipses)."""
    s = ""
    if state == "idle":
        s += f'<circle r="24" fill="url(#glow-ivory)" opacity=".25"/>'
        s += rosette(IVORY, SKY)
    elif state == "speaking":
        s += f'<circle r="30" fill="url(#glow-sky)" opacity=".35"/>'
        for i, (rx, op) in enumerate(((30, .95), (48, .65), (68, .38))):
            cls = ' class="ring"' if animate else ""
            st = f' style="animation-delay:{i * 0.6}s"' if animate else ""
            s += (f'<g transform="translate(0 10)"><g{cls}{st}><ellipse rx="{rx}" ry="{f(rx * .38)}" fill="none" stroke="{SKY}" '
                  f'stroke-width="3.6" stroke-dasharray="0.1 7" stroke-linecap="round" stroke-opacity="{op}"/>'
                  f'<ellipse rx="{rx}" ry="{f(rx * .38)}" fill="none" stroke="{SKY}" stroke-width="1" stroke-opacity="{op * .6}"/></g></g>')
        s += f'<g class="pulse">{rosette(IVORY, SKY, scale=1.12)}</g>'
    else:  # praise
        s += f'<circle r="44" fill="url(#glow-honey)" opacity=".45"/>'
        for i in range(12):
            a = math.radians(360 * i / 12)
            r1, r2 = 21, 34 if i % 2 == 0 else 28
            s += thread(f"M{f(r1 * math.cos(a))} {f(r1 * math.sin(a))}L{f(r2 * math.cos(a))} {f(r2 * math.sin(a))}", HONEY, 1.8)
            if i % 2 == 0:
                s += f'<circle cx="{f(38 * math.cos(a))}" cy="{f(38 * math.sin(a))}" r="2.4" fill="none" stroke="{HONEY}" stroke-width="1.4"/>'
        s += rosette(HONEY, HONEY, petals=10, pr=10.5, scale=1.15)
    return s


# ---------------------------------------------------------------- controls
ICON = {
    "repeat": ("M10.7 -9A14 14 0 1 0 13.6 3.5", "M5 -11L10.7 -9L12.6 -15"),
    "slower": ("M-1 -3A3 3 0 1 0 5 -3A6 6 0 1 0 -7 -3A9 9 0 1 0 11 -3", "M-17 10L13 10Q19 10 19 3L22 -6M15 6L17 -5"),
}


def button(kind, r=35, state="idle"):
    c = IVORY if state != "aimed" else HONEY
    s = ""
    sc = {"idle": 1, "aimed": 1.07, "pressed": 0.93}[state]
    s += f'<g transform="scale({sc})">'
    if state == "aimed":
        s += f'<circle r="{r + 18}" fill="url(#glow-honey)" opacity=".75"/>'
    if state == "pressed":
        s += f'<circle r="{r + 8}" fill="url(#glow-ivory)" opacity=".9"/>'
    d = ell(0, 0, r, r)
    s += f'<path d="{d}" fill="url(#vol-{"honey" if state == "aimed" else "ivory"})"/>'
    s += f'<path d="{d}" fill="url(#net-{"honey" if state == "aimed" else "ivory"})" opacity="{0.9 if state == "pressed" else 0.35}"/>'
    s += thread(ell(0, 0, r - 8, r - 8), c, 1.0, 0.7)
    s += tape(d, c, 5 if state != "aimed" else 6.5)
    s += picots_ellipse(0, 0, r + 6, r + 6, 18 if r > 30 else 12, c, 1.9)
    k = r / 35
    if kind in ICON:
        a, b = ICON[kind]
        s += f'<g transform="scale({f(k * 1.15)})">' + tape(a, c, 3.4) + tape(b, c, 3.0) + '</g>'
    else:  # gear as a small rosette with picot teeth
        s += f'<g transform="scale({f(k * 1.4)})">'
        for i in range(8):
            a = math.radians(45 * i)
            s += f'<circle cx="{f(12 * math.cos(a))}" cy="{f(12 * math.sin(a))}" r="2.6" fill="none" stroke="{c}" stroke-width="1.8"/>'
        s += tape(ell(0, 0, 8, 8), c, 3) + f'<circle r="2.6" fill="{c}"/>' + '</g>'
    s += '</g>'
    return s


def controls(aim=None, press=None):
    s = ""
    for kind, x, y, r in (("repeat", 1180, 835, 35), ("slower", 1290, 835, 35), ("gear", 1385, 840, 22)):
        st = "aimed" if aim == kind else "pressed" if press == kind else "idle"
        s += f'<g transform="translate({x} {y})">{button(kind, r, st)}</g>'
    return s


# ---------------------------------------------------------------- hint label, sparkle
def label(word, w=None, h=56, c=HONEY):
    w = w or (len(word) * 19 + 46)
    x0, y0 = -w / 2, -h / 2
    d = f"M{f(x0 + 18)} {f(y0)}H{f(-x0 - 18)}A18 18 0 0 1 {f(-x0)} {f(y0 + 18)}V{f(-y0 - 18)}A18 18 0 0 1 {f(-x0 - 18)} {f(-y0)}H{f(x0 + 18)}A18 18 0 0 1 {f(x0)} {f(-y0 - 18)}V{f(y0 + 18)}A18 18 0 0 1 {f(x0 + 18)} {f(y0)}Z"
    s = f'<path d="{d}" fill="url(#net-{"honey" if c == HONEY else "ivory"})" opacity=".35"/>'
    s += tape(d, c, 3.6)
    n = int(w / 14)
    for i in range(n + 1):
        x = x0 + 14 + (w - 28) * i / n
        s += f'<circle cx="{f(x)}" cy="{f(-y0 + 6)}" r="2" fill="none" stroke="{c}" stroke-width="1.3"/>'
    s += (f'<text x="0" y="12" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif" font-weight="700" '
          f'font-size="34" fill="{IVORY}" letter-spacing=".5">{word}</text>')
    return s


def star(x, y, r, c, op=1.0):
    s = f'<g transform="translate({f(x)} {f(y)})" opacity="{op}">'
    s += f'<circle r="{f(r * 1.3)}" fill="url(#glow-{"honey" if c == HONEY else "ivory"})"/>'
    for a in (0, 60, 120):
        s += f'<path d="M0 {-r}V{r}" transform="rotate({a})" stroke="{c}" stroke-width="{f(max(1.2, r / 6))}" stroke-linecap="round"/>'
    s += f'<circle r="{f(r * .28)}" fill="none" stroke="{IVORY}" stroke-width="1.4"/>'
    s += '</g>'
    return s


def sparkle(cx, cy, scale=1.0):
    pts = [(-62, -38, 13, HONEY), (58, -46, 15, IVORY), (-20, -70, 10, IVORY), (30, -82, 8, HONEY),
           (88, -10, 9, HONEY), (-92, -6, 8, IVORY), (-6, -96, 16, HONEY), (-44, -88, 6, HONEY), (70, -72, 6, IVORY)]
    s = f'<g transform="translate({cx} {cy}) scale({scale})">'
    s += f'<ellipse cx="0" cy="-30" rx="110" ry="70" fill="url(#glow-honey)" opacity=".22"/>'
    for x, y, r, c in pts:
        s += star(x, y, r, c)
    # a ring of picots blooming on the plate
    s += picots_ellipse(0, 8, 100, 38, 30, HONEY, 2.6)
    s += '</g>'
    return s


# ---------------------------------------------------------------- scene
POS = {"apple": (520, 690), "cup": (670, 640), "spoon": (800, 735), "plate": (980, 670), "bowl": (1160, 640)}


def place(fn_out, x, y, sc=1.0):
    return f'<g transform="translate({x} {y}) scale({sc})">{fn_out}</g>'


def scene(apple_at=None, apple_glow=False, plate_bright=1.0, plate_inner=0.8):
    ax, ay = apple_at or POS["apple"]
    s = place(plate(bright=plate_bright, inner=plate_inner), *POS["plate"])
    s += place(bowl(), *POS["bowl"])
    s += place(cup(), *POS["cup"])
    s += place(spoon(), *POS["spoon"])
    s += place(apple(glow=apple_glow), ax, ay)
    return s


CSS = """html,body{margin:0;background:#000}
.frame{position:relative;width:1600px;height:900px;overflow:hidden;transform-origin:0 0}
.frame>img.room{position:absolute;inset:0;width:100%;height:100%}
.lens{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}
.lens svg{position:absolute;inset:0}
@keyframes ring{0%,100%{opacity:1}50%{opacity:.45}}
.ring{transform-box:fill-box;transform-origin:center;animation:ring 1.8s ease-in-out infinite}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse .9s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.ring,.pulse{animation:none}}
"""

FIT = ("<script>const f=document.querySelector('.frame');const fit=()=>{const s=Math.min(innerWidth/1600,innerHeight/900);"
       "f.style.transform=`scale(${s})`};addEventListener('resize',fit);fit();</script>")


def page(title, lens_svg):
    return (f'<!doctype html><html><head><meta charset="utf-8"><title>{title}</title>{FONTS}'
            f'<meta name="viewport" content="width=device-width,initial-scale=1"><style>{CSS}</style></head><body>'
            f'<div class="frame"><img class="room" src="../../shared/backdrop.svg" alt="">'
            f'<div class="lens"><svg width="1600" height="900" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">'
            f'{defs()}{lens_svg}</svg></div></div>{FIT}</body></html>')


def write(name, text):
    with open(os.path.join(OUT, name), "w") as fh:
        fh.write(text)


def dot_at(state):
    return f'<g transform="translate(300 815)">{dot(state)}</g>'


# start
write("start.html", page("Naredim · Lace · Start", scene() + dot_at("speaking") + controls()))

# hint (steps 2+3): word on apple, apple glows, plate labelled
hint = scene(apple_glow=True)
hint += f'<g transform="translate(520 600)">{label("apple")}</g>' + thread("M520 628V655", HONEY, 1.4)
hint += f'<g transform="translate(980 585)">{label("plate", c=IVORY)}</g>' + thread("M980 613V636", IVORY, 1.2, .7)
hint += dot_at("speaking") + controls()
write("hint.html", page("Naredim · Lace · Hint", hint))

# reward: apple on the plate, sparkle, praise dot
rw = scene(plate_bright=1.0, plate_inner=0.15, apple_at=(-999, -999))
rw += sparkle(985, 664)
rw += place(apple(), 985, 640, 1.08)
rw += picots_ellipse(985, 642, 40, 38, 16, IVORY, 2.2, .8)
rw += dot_at("praise") + controls()
write("reward.html", page("Naredim · Lace · Reward", rw))


# language panel
def lang_panel(hover="Deutsch"):
    cx, cy = 1350, 522
    W, H = 360, 220
    x0, y0 = cx - W / 2, cy - H / 2
    rr = 26
    d = (f"M{x0 + rr} {y0}H{x0 + W - rr}A{rr} {rr} 0 0 1 {x0 + W} {y0 + rr}V{y0 + H - rr}A{rr} {rr} 0 0 1 {x0 + W - rr} {y0 + H}"
         f"H{x0 + rr}A{rr} {rr} 0 0 1 {x0} {y0 + H - rr}V{y0 + rr}A{rr} {rr} 0 0 1 {x0 + rr} {y0}Z")
    s = f'<path d="{d}" fill="url(#net-ivory)" opacity=".18"/>'
    s += thread(f'M1385 {y0 + H + 8}V812', IVORY, 1.4, .8)
    s += ''.join(f'<circle cx="1385" cy="{f(y0 + H + 18 + i * 16)}" r="2.2" fill="none" stroke="{IVORY}" stroke-width="1.3"/>' for i in range(10))
    s += tape(d, IVORY, 4.2, .85)
    for i in range(30):
        x = x0 + 20 + (W - 40) * i / 29
        s += f'<circle cx="{f(x)}" cy="{f(y0 - 6)}" r="2.1" fill="none" stroke="{IVORY}" stroke-width="1.3" stroke-opacity=".9"/>'
    names = [("English", 0, 0), ("Slovenščina", 1, 0), ("Português", 0, 1), ("Deutsch", 1, 1)]
    bw, bh, gap = 161, 88, 12
    for name, col, row in names:
        bx = x0 + 13 + col * (bw + gap) + bw / 2
        by = y0 + 13 + row * (bh + gap) + bh / 2
        cur, hov = name == "English", name == hover
        c = HONEY if cur else (SKY if hov else IVORY)
        k = "honey" if cur else ("cup" if hov else "ivory")
        sc = 1.05 if hov else 1
        g = f'<g transform="translate({f(bx)} {f(by)}) scale({sc})">'
        bd = (f"M{-bw / 2 + 20} {-bh / 2}H{bw / 2 - 20}A20 20 0 0 1 {bw / 2} {-bh / 2 + 20}V{bh / 2 - 20}A20 20 0 0 1 {bw / 2 - 20} {bh / 2}"
              f"H{-bw / 2 + 20}A20 20 0 0 1 {-bw / 2} {bh / 2 - 20}V{-bh / 2 + 20}A20 20 0 0 1 {-bw / 2 + 20} {-bh / 2}Z")
        if hov:
            g += f'<ellipse rx="{bw * .7}" ry="{bh * .8}" fill="url(#glow-cup)" opacity=".55"/>'
        g += f'<path d="{bd}" fill="url(#vol-{k})" opacity="{1 if (cur or hov) else .7}"/>'
        g += f'<path d="{bd}" fill="url(#net-{k})" opacity="{.55 if cur else .25}"/>'
        g += tape(bd, c, 5.5 if hov else 4)
        fs = 25 if len(name) > 9 else 30
        g += (f'<text x="0" y="{10 if not cur else 4}" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif" '
              f'font-weight="700" font-size="{fs}" fill="{IVORY}">{name}</text>')
        if cur:  # a small stitched rosette marks the current language
            g += f'<g transform="translate(0 30) scale(.55)">{rosette(HONEY, HONEY, petals=6, pr=7)}</g>'
        g += '</g>'
        s += g
    return s


lg = scene() + dot_at("idle") + lang_panel() + controls(press="gear")
write("language.html", page("Naredim · Lace · Language", lg))


# ---------------------------------------------------------------- logo
def logo_paths():
    return [
        "M20 100V32L70 100V32",                                   # N
        "M123 62V100M123 80C123 66 115 60 105 60C94 60 87 69 87 80C87 92 94 100 105 100C115 100 123 94 123 80",  # a
        "M142 100V60M142 78Q148 60 168 62",                       # r
        "M178 81H214C214 68 206 60 196 60C185 60 178 69 178 80C178 93 186 100 197 100C205 100 211 97 214 92",  # e
        "M262 32V100M262 80C262 66 254 60 244 60C233 60 226 69 226 80C226 92 233 100 244 100C254 100 262 94 262 80",  # d
        "M282 62V100",                                            # i
        "M302 100V60M302 76Q302 60 318 60Q333 60 333 76V100M333 76Q333 60 349 60Q364 60 364 76V100",  # m
    ]


def logo_svg():
    s = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 140" width="800" height="280">'
         '<title>Naredim</title>' + defs())
    for p in logo_paths():
        s += tape(p, HONEY, 9)
    s += f'<g transform="translate(282 40) scale(.62)">{rosette(IVORY, HONEY)}</g>'
    s += tape("M24 118Q200 132 376 118", IVORY, 4, .9)
    for i in range(24):
        x = 34 + 332 * i / 23
        y = 118 + 14 * math.sin(math.pi * (x - 24) / 352) * 0.9 + 9
        s += f'<circle cx="{f(x)}" cy="{f(y)}" r="2.2" fill="none" stroke="{IVORY}" stroke-width="1.4"/>'
    s += '</svg>'
    return s


write("logo.svg", logo_svg())


# ---------------------------------------------------------------- style sheet page
def tile(inner, w=200, h=150, vb=None, cap="", grey=False):
    vb = vb or f"{-w / 2} {-h / 2} {w} {h}"
    cls = "tile grey" if grey else "tile"
    return (f'<figure class="{cls}"><svg viewBox="{vb}" width="{w}" height="{h}" xmlns="http://www.w3.org/2000/svg">'
            f'{defs()}{inner}</svg><figcaption>{cap}</figcaption></figure>')


OBJS = [("apple", apple()), ("cup", cup()), ("spoon", spoon()), ("plate", plate()), ("bowl", bowl())]
SC = 2.0
row_dark = "".join(tile(f'<g transform="scale({1.4 if n == "plate" else SC})">{o}</g>', 260, 190, cap=n) for n, o in OBJS)
row_grey = "".join(tile(f'<g transform="scale({1.4 if n == "plate" else SC})">{o}</g>', 260, 190, cap=n + " · additive on grey", grey=True) for n, o in OBJS)
dots = "".join(tile(f'<g transform="scale(1.8)">{dot(s)}</g>', 260, 190, cap="dot · " + s, grey=g)
               for s, g in (("idle", False), ("speaking", False), ("praise", False), ("speaking", True)))
btns = ""
for kind, r in (("repeat", 35), ("slower", 35), ("gear", 22)):
    for st in ("idle", "aimed", "pressed"):
        btns += tile(f'<g transform="scale(1.6)">{button(kind, r, st)}</g>', 180, 170, cap=f"{kind} · {st}", grey=(st == "aimed"))
fx = (tile(f'<g transform="translate(0 30)">{label("apple")}</g><g transform="translate(0 -40)">{label("jabolko")}</g>', 300, 190, cap="hint label (honey = current word, ivory = target)")
      + tile(f'<g transform="translate(0 0) scale(1.6)">{apple(glow=True)}</g>', 300, 220, cap="hint glow")
      + tile(f'<g transform="translate(0 70) scale(.9)">{sparkle(0, 0)}</g>', 300, 220, cap="sparkle (stitch stars + picot bloom)")
      + tile(f'<g transform="translate(0 70) scale(.9)">{sparkle(0, 0)}</g>', 300, 220, cap="sparkle · additive on grey", grey=True))
sw = [(IVORY, "thread ivory · text, outlines, UI"), (HONEY, "honey · glow, praise, current, aim"), (SKY, "sky · speaking, hover"),
      (TINT["apple"], "apple coral"), (TINT["plate"], "plate linen"), (TINT["bowl"], "bowl mint"), (TINT["spoon"], "spoon silver")]
swatches = "".join(f'<div class="sw"><span style="background:{h}"></span><b>{h}</b><i>{u}</i></div>' for h, u in sw)

OBJ_CSS = """
body{margin:0;background:#12151c;color:#efe6d6;font-family:'Atkinson Hyperlegible',sans-serif;padding:32px 40px 60px}
h1{font-family:'Fraunces',serif;font-weight:600;font-size:44px;margin:0 0 4px;color:#FFCB6B}
h2{font-family:'Fraunces',serif;font-weight:600;font-size:24px;margin:34px 0 10px;color:#FFF6E6}
p.lead{max-width:880px;color:#c9bfae;font-size:17px;line-height:1.5;margin:6px 0 0}
.row{display:flex;flex-wrap:wrap;gap:14px}
.tile{margin:0;background:#000;border-radius:14px;padding:6px;display:flex;flex-direction:column;align-items:center}
.tile.grey{background:#7a7a7a}
.tile.grey svg{mix-blend-mode:plus-lighter}
.tile figcaption{font-size:13px;color:#cfc5b4;padding:4px 0 6px}
.tile.grey figcaption{color:#fff}
.sw{display:flex;align-items:center;gap:10px;width:330px;font-size:15px}
.sw span{width:38px;height:38px;border-radius:50%;display:block}
.sw i{color:#bfb5a4;font-style:normal}
.type{background:#000;border-radius:14px;padding:22px 28px;max-width:1100px}
.type .a{font-family:'Fraunces',serif;font-weight:600;font-size:56px;color:#FFCB6B}
.type .b{font-weight:700;font-size:40px;color:#FFF6E6}
.type .c{font-weight:400;font-size:22px;color:#FFF6E6}
.type small{display:block;color:#a99f8f;font-size:13px;margin-top:2px}
.logo{background:#000;border-radius:14px;padding:10px 20px;display:inline-block}
"""
objects_html = (
    f'<!doctype html><html><head><meta charset="utf-8"><title>Naredim · Lace · Style sheet</title>{FONTS}'
    f'<meta name="viewport" content="width=device-width,initial-scale=1"><style>{OBJ_CSS}</style></head><body>'
    '<h1>Idrija Lace Light</h1>'
    '<p class="lead">Every object is drawn as Idrija bobbin lace made of light. A woven tape (the "ris") traces the silhouette, '
    'a fine net fills the body, and picots edge each rim. The holes in the lace are the real table showing through, '
    'so the objects stay airy on an additive display and never hide your hands. Black tiles show the lens colours; '
    'grey tiles show the same art added onto mid-grey with plus-lighter.</p>'
    f'<h2>Objects</h2><div class="row">{row_dark}</div><div class="row" style="margin-top:14px">{row_grey}</div>'
    f'<h2>Tutor dot</h2><div class="row">{dots}</div>'
    f'<h2>Controls · Repeat · Slower · Gear</h2><div class="row">{btns}</div>'
    f'<h2>Hint label · glow · sparkle</h2><div class="row">{fx}</div>'
    '<h2>Type</h2><div class="type">'
    '<div class="a">Naredim</div><small>Fraunces 600, soft. Wordmark and titles only (never small text in the lens).</small>'
    '<div class="b">apple · jabolko · maçã · Apfel</div><small>Atkinson Hyperlegible Bold, 34 px+ in the lens: hint words, language buttons.</small>'
    '<div class="c">English · Slovenščina · Português · Deutsch</div><small>Atkinson Hyperlegible Regular: secondary text.</small></div>'
    f'<h2>Palette</h2><div class="row">{swatches}</div>'
    f'<h2>Wordmark</h2><div class="logo">{logo_svg()}</div>'
    '</body></html>')
write("objects.html", objects_html)
