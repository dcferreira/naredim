#!/usr/bin/env python3
"""Generator for the 'inked' (Milkline Toons) round-2 mockups.

Writes start.html, hint.html, reward.html, language.html, objects.html and
logo.svg into the parent folder. Run: python3 src/gen.py
"""
import os

OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---------------------------------------------------------------- palette
INK = "#FFF3D6"      # milk-cream outline (the "light ink")
INK2 = "#FFFDF4"     # brightest highlight
SUN = "#FFB000"; SUN_L = "#FFD21A"; SUN_S = "#F06000"
RED = "#E0141E"; RED_L = "#FF4A1A"; RED_S = "#B0105A"
LEAF = "#20B030"; LEAF_S = "#008A50"
BLUE = "#1A50E8"; BLUE_L = "#2A86FF"; BLUE_S = "#3A20C8"
LIL = "#7A2CE8"; LIL_L = "#A25CFF"; LIL_S = "#5A18C0"
BUT = "#E88400"; BUT_L = "#FFAE10"; BUT_S = "#C84010"   # plate (marmalade)
TEAL = "#00A878"; TEAL_L = "#10D89A"; TEAL_S = "#007CA0"
GRN = "#10A040"; GRN_L = "#30D050"; GRN_S = "#008070"
PINK = "#F0207A"
HOLE = "#000000"     # adds no light: reads as a hole on the glasses

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
         'family=Chewy&family=Baloo+2:wght@500;700;800&display=swap">')

# ---------------------------------------------------------------- defs
DEFS = f"""<defs>
  <filter id="wob" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="1" seed="3">
      <animate attributeName="seed" values="3;8;13" dur="0.9s" calcMode="discrete" repeatCount="indefinite"/>
    </feTurbulence>
    <feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="wobBig" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="1" seed="5">
      <animate attributeName="seed" values="5;9;2" dur="0.9s" calcMode="discrete" repeatCount="indefinite"/>
    </feTurbulence>
    <feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="soft6" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="soft14" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="14"/></filter>
  <radialGradient id="haloSun"><stop offset="0" stop-color="{SUN}" stop-opacity=".9"/><stop offset=".5" stop-color="{SUN}" stop-opacity=".35"/><stop offset="1" stop-color="{SUN}" stop-opacity="0"/></radialGradient>
  <radialGradient id="haloInk"><stop offset="0" stop-color="{INK}" stop-opacity=".55"/><stop offset="1" stop-color="{INK}" stop-opacity="0"/></radialGradient>
  <radialGradient id="haloGlow"><stop offset="0" stop-color="{SUN_L}" stop-opacity=".95"/><stop offset=".45" stop-color="{SUN}" stop-opacity=".5"/><stop offset="1" stop-color="{SUN_S}" stop-opacity="0"/></radialGradient>
</defs>"""

CSS = """
@keyframes boing{0%,100%{transform:scale(1,1)}30%{transform:scale(.9,1.12)}60%{transform:scale(1.08,.92)}}
@keyframes hop{0%,100%{transform:translateY(0) scale(1,1)}40%{transform:translateY(-10px) scale(.92,1.1)}75%{transform:translateY(0) scale(1.1,.9)}}
@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(1.12)}}
@keyframes twinkle{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.6;transform:scale(.8)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes spin{to{transform:rotate(360deg)}}
.boing{transform-box:fill-box;transform-origin:50% 100%;animation:boing 1.1s ease-in-out infinite}
.hop{transform-box:fill-box;transform-origin:50% 100%;animation:hop 1.2s ease-in-out infinite}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 1.1s ease-in-out infinite}
.twinkle{transform-box:fill-box;transform-origin:center;animation:twinkle 1.3s ease-in-out infinite}
.bob{animation:bob 2.6s ease-in-out infinite}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 30s linear infinite}
"""

SHELL_HEAD = """<!doctype html><html><head><meta charset="utf-8"><title>{title}</title>
{fonts}
<style>html,body{{margin:0;background:#000}}
.frame{{position:relative;width:1600px;height:900px;overflow:hidden;transform-origin:0 0}}
.frame>img.room{{position:absolute;inset:0;width:100%;height:100%}}
.lens{{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}}
.lens svg{{position:absolute;inset:0}}
{css}
</style></head><body><div class="frame"><img class="room" src="../../shared/backdrop.svg" alt=""><div class="lens">
<svg width="1600" height="900" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">
{defs}
"""
SHELL_TAIL = """</svg></div></div>
<script>const f=document.querySelector('.frame');const fit=()=>{const s=Math.min(innerWidth/1600,innerHeight/900);f.style.transform=`scale(${s})`};addEventListener('resize',fit);fit();</script></body></html>
"""

_cid = [0]


def cid():
    _cid[0] += 1
    return f"c{_cid[0]}"


def hull(d, w=4, col=INK, filt="wob", extra=""):
    """Inverted-hull outline: the shape, grown by w, in light ink, wobbly."""
    return (f'<path d="{d}" fill="{col}" stroke="{col}" stroke-width="{2*w}" '
            f'stroke-linejoin="round" filter="url(#{filt})" {extra}/>')


def ground(rx, ry, op=0.35, dy=0):
    """Faint light ring for grounding (no dark contact shadow possible)."""
    return (f'<ellipse cx="0" cy="{dy}" rx="{rx}" ry="{ry}" fill="url(#haloInk)" opacity="{op}"/>'
            f'<path d="M{-rx*0.8:.1f},{dy+ry*0.55:.1f} Q0,{dy+ry*1.15:.1f} {rx*0.8:.1f},{dy+ry*0.55:.1f}" '
            f'fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round" opacity="{op*1.2:.2f}" filter="url(#wob)"/>')


# ---------------------------------------------------------------- objects
APPLE_D = ("M0,-17 C8,-26 27,-22 27,-2 C27,16 14,26 6,24 C3,23 -3,23 -6,24 "
           "C-14,26 -27,16 -27,-2 C-27,-22 -8,-26 0,-17 Z")


def apple(sx=1.0, sy=1.0, label=False, glow=False, ring=True):
    c = cid()
    s = []
    if ring:
        s.append(ground(30, 9, dy=25))
    if glow:
        s.append(glow_fx(34))
    s.append(f'<g transform="scale({sx} {sy}) translate(0 -1)">')
    leaf = "M2,-25 Q12,-38 24,-30 Q14,-21 2,-25 Z"
    stem = "M0,-17 Q0,-26 5,-32"
    s.append(f'<clipPath id="{c}"><path d="{APPLE_D}"/></clipPath>')
    # hull
    s.append(hull(APPLE_D, 4.2))
    s.append(hull(leaf, 3.6))
    s.append(f'<path d="{stem}" fill="none" stroke="{INK}" stroke-width="10" stroke-linecap="round" filter="url(#wob)"/>')
    # bands
    s.append(f'<path d="{APPLE_D}" fill="{RED}"/>')
    s.append(f'<g clip-path="url(#{c})"><circle cx="15" cy="14" r="25" fill="{RED_S}"/>'
             f'<ellipse cx="-11" cy="-7" rx="12" ry="11" fill="{RED_L}"/></g>')
    # hand-painted marks
    s.append(f'<ellipse cx="-13" cy="-10" rx="4.5" ry="3" fill="{INK2}" transform="rotate(-35 -13 -10)"/>')
    s.append(f'<circle cx="-5" cy="-14" r="1.6" fill="{INK2}"/>')
    s.append(f'<path d="M20,4 Q19,12 13,17" fill="none" stroke="{RED_L}" stroke-width="2" stroke-linecap="round" opacity=".8"/>')
    s.append(f'<path d="{leaf}" fill="{LEAF}"/><path d="M4,-25 Q13,-29 22,-30" fill="none" stroke="{LEAF_S}" stroke-width="2" stroke-linecap="round"/>')
    s.append(f'<path d="{stem}" fill="none" stroke="#E9B864" stroke-width="3.5" stroke-linecap="round"/>')
    s.append('</g>')
    if label:
        s.append(word_card(label, 0, -58, RED))
    return "".join(s)


def cup():
    c = cid()
    body = "M-19,-22 L19,-22 L16,21 Q15,27 9,27 L-9,27 Q-15,27 -16,21 Z"
    handle = "M17,-11 C33,-13 33,13 15,11"
    s = [ground(32, 9, dy=27)]
    s.append(f'<clipPath id="{c}"><path d="{body}"/></clipPath>')
    s.append(f'<path d="{handle}" fill="none" stroke="{INK}" stroke-width="16" stroke-linecap="round" filter="url(#wob)"/>')
    s.append(hull(body, 4.2))
    s.append(f'<ellipse cx="0" cy="-22" rx="23" ry="7.5" fill="{INK}" filter="url(#wob)"/>')
    s.append(f'<path d="{handle}" fill="none" stroke="{BLUE_S}" stroke-width="7" stroke-linecap="round"/>')
    s.append(f'<path d="M18,-10 C29,-11 29,0 27,3" fill="none" stroke="{BLUE_L}" stroke-width="2.4" stroke-linecap="round"/>')
    s.append(f'<path d="{body}" fill="{BLUE}"/>')
    s.append(f'<g clip-path="url(#{c})"><rect x="6" y="-30" width="20" height="62" fill="{BLUE_S}" transform="skewX(-4)"/>'
             f'<rect x="-16" y="-30" width="7" height="62" fill="{BLUE_L}"/>'
             f'<rect x="-22" y="-5" width="44" height="7" fill="{INK}"/></g>')
    # little hand-painted dots on the band
    for x in (-11, -3, 5, 12):
        s.append(f'<circle cx="{x}" cy="-1.5" r="1.6" fill="{PINK}"/>')
    s.append(f'<ellipse cx="0" cy="-22" rx="19" ry="5" fill="{BLUE_L}"/>')
    s.append(f'<ellipse cx="0" cy="-21.5" rx="15.5" ry="3.4" fill="{HOLE}"/>')
    s.append(f'<path d="M-13,-15 L-13,10" stroke="{INK2}" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>')
    return "".join(s)


def spoon():
    handle = "M-52,24 Q-14,18 22,-6"
    bowl_t = "translate(37 -15) rotate(-28)"
    s = [f'<g opacity=".9">{ground(55, 12, op=.25, dy=10)}</g>']
    s.append(f'<path d="{handle}" fill="none" stroke="{INK}" stroke-width="15" stroke-linecap="round" filter="url(#wob)"/>')
    s.append(f'<g transform="{bowl_t}"><ellipse rx="20" ry="14" fill="{INK}" filter="url(#wob)"/></g>')
    s.append(f'<path d="{handle}" fill="none" stroke="{LIL}" stroke-width="7" stroke-linecap="round"/>')
    s.append(f'<path d="M-50,22.5 Q-14,16 20,-8" fill="none" stroke="{LIL_L}" stroke-width="2.4" stroke-linecap="round"/>')
    s.append(f'<g transform="{bowl_t}"><ellipse rx="16" ry="10.5" fill="{LIL}"/>'
             f'<ellipse cx="1.5" cy="1.5" rx="11" ry="6.5" fill="{LIL_S}"/>'
             f'<ellipse cx="-5" cy="-4" rx="5" ry="2.4" fill="{INK2}"/></g>')
    s.append(f'<circle cx="-50" cy="23" r="2" fill="{INK2}"/>')
    return "".join(s)


def plate(label=False):
    c = cid()
    s = [ground(96, 30, op=.3, dy=6)]
    s.append(f'<clipPath id="{c}"><ellipse cx="0" cy="0" rx="82" ry="29"/></clipPath>')
    s.append(f'<ellipse cx="0" cy="3" rx="82" ry="30" fill="{INK}" stroke="{INK}" stroke-width="8" filter="url(#wobBig)"/>')
    s.append(f'<ellipse cx="0" cy="3" rx="82" ry="29" fill="{BUT_S}"/>')   # thickness band
    s.append(f'<ellipse cx="0" cy="0" rx="82" ry="29" fill="{BUT}"/>')
    s.append(f'<g clip-path="url(#{c})"><ellipse cx="-14" cy="-10" rx="62" ry="17" fill="{BUT_L}"/></g>')
    s.append(f'<ellipse cx="0" cy="1" rx="57" ry="18.5" fill="{BUT_S}" opacity=".85"/>')
    s.append(f'<ellipse cx="0" cy="2.5" rx="55" ry="17" fill="{BUT}"/>')
    s.append(f'<ellipse cx="-8" cy="-1" rx="38" ry="10" fill="{BUT_L}"/>')
    # painted dashes on the rim
    import math
    for i in range(14):
        a = i / 14 * 2 * math.pi + 0.2
        x, y = 70 * math.cos(a), 24.5 * math.sin(a)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2" fill="{INK2}"/>')
    s.append(f'<path d="M-60,-12 Q-40,-22 -6,-24" fill="none" stroke="{INK2}" stroke-width="3" stroke-linecap="round"/>')
    if label:
        s.append(word_card(label, 0, -62, BUT_S))
    return "".join(s)


def bowl():
    c = cid()
    body = "M-47,-9 C-47,30 47,30 47,-9 Z"
    s = [ground(56, 14, dy=26)]
    s.append(f'<clipPath id="{c}"><path d="{body}"/></clipPath>')
    s.append(hull(body + " M-47,-9 A47,12 0 0 1 47,-9", 4.5))
    s.append(f'<ellipse cx="0" cy="-9" rx="51" ry="16" fill="{INK}" filter="url(#wob)"/>')
    s.append(f'<path d="M-14,22 L-16,29 Q0,33 16,29 L14,22 Z" fill="{INK}" stroke="{INK}" stroke-width="7" stroke-linejoin="round" filter="url(#wob)"/>')
    s.append(f'<path d="M-14,22 L-16,29 Q0,33 16,29 L14,22 Z" fill="{TEAL_S}"/>')
    s.append(f'<path d="{body}" fill="{TEAL}"/>')
    s.append(f'<g clip-path="url(#{c})"><ellipse cx="22" cy="18" rx="40" ry="22" fill="{TEAL_S}"/>'
             f'<ellipse cx="-30" cy="0" rx="10" ry="30" fill="{TEAL_L}"/></g>')
    s.append(f'<ellipse cx="0" cy="-9" rx="47" ry="12" fill="{TEAL_L}"/>')
    s.append(f'<ellipse cx="0" cy="-8" rx="41" ry="9" fill="{TEAL_S}"/>')
    s.append(f'<ellipse cx="4" cy="-6.5" rx="33" ry="6" fill="{TEAL}"/>')
    # painted cream wave band
    s.append(f'<path d="M-40,6 q6,-5 12,0 t12,0 t12,0 t12,0 t12,0 t12,0" fill="none" stroke="{INK2}" stroke-width="2.6" stroke-linecap="round" clip-path="url(#{c})"/>')
    s.append(f'<path d="M-36,-14 Q-20,-20 -2,-20.5" fill="none" stroke="{INK2}" stroke-width="2.4" stroke-linecap="round"/>')
    return "".join(s)


# ---------------------------------------------------------------- tutor
def tutor(state="idle"):
    """Sun-bean tutor: ~30 px round bean, big dot eyes (holes), rays as nubs."""
    s = []
    halo_r = 44 if state == "idle" else 60
    s.append(f'<circle r="{halo_r}" fill="url(#haloSun)" opacity="{.55 if state=="idle" else .8}" class="{"pulse" if state!="idle" else ""}"/>')
    s.append(ground(24, 6, op=.35, dy=17))
    if state == "speak":
        # cartoon sound puffs: bold wobbly light arcs, both sides
        for side in (-1, 1):
            for i, r in enumerate((30, 42, 54)):
                op = (1.0, .75, .5)[i]
                x0 = side * r * 0.55
                s.append(f'<path d="M{side*r*0.6:.1f},{-r*0.62:.1f} Q{side*r:.1f},0 {side*r*0.6:.1f},{r*0.62:.1f}" fill="none" '
                         f'stroke="{INK}" stroke-width="{5.5-i}" stroke-linecap="round" opacity="{op}" filter="url(#wob)" '
                         f'class="pulse" style="animation-delay:{i*0.15}s"/>')
        body_t = "translate(0 1) scale(.94 1.1)"
    elif state == "praise":
        body_t = "translate(0 -12) scale(.92 1.12)"
    else:
        body_t = "scale(1.04 .96)"
    s.append(f'<g transform="{body_t}">')
    # rays: soft rounded nubs (cartoon sun)
    import math
    rays = []
    for i in range(8):
        a = i / 8 * 2 * math.pi + math.pi / 8
        x, y = 19 * math.cos(a), 18 * math.sin(a)
        rays.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.6"/>')
    s.append(f'<g fill="{INK}" filter="url(#wob)">' + "".join(
        r.replace('r="4.6"', 'r="7.4"') for r in rays) + '</g>')
    s.append(f'<g fill="{SUN_S}">' + "".join(rays) + '</g>')
    bean = "M0,-16 C11,-16 17,-8 17,1 C17,11 9,16 0,16 C-9,16 -17,11 -17,1 C-17,-8 -11,-16 0,-16 Z"
    s.append(hull(bean, 3.4))
    s.append(f'<path d="{bean}" fill="{SUN}"/>')
    s.append(f'<path d="M6,15 C13,12 17,6 17,0 C13,8 7,12 -2,13 Z" fill="{SUN_S}"/>')
    s.append(f'<ellipse cx="-6" cy="-9" rx="6" ry="3.6" fill="{SUN_L}" transform="rotate(-25 -6 -9)"/>')
    if state == "praise":
        for x in (-6, 6):
            s.append(f'<path d="M{x-4},-1 Q{x},-6 {x+4},-1" fill="none" stroke="{HOLE}" stroke-width="2.8" stroke-linecap="round"/>')
        s.append(f'<path d="M-6,5 Q0,12 6,5 Z" fill="{HOLE}"/>')
    else:
        for x in (-6, 6):
            s.append(f'<ellipse cx="{x}" cy="-2" rx="3.4" ry="4.8" fill="{HOLE}"/>'
                     f'<circle cx="{x+1.2}" cy="-4" r="1.3" fill="{INK2}"/>')
        if state == "speak":
            s.append(f'<ellipse cx="0" cy="8" rx="3.6" ry="4" fill="{HOLE}"/>')
        else:
            s.append(f'<path d="M-3.5,7 Q0,10 3.5,7" fill="none" stroke="{HOLE}" stroke-width="2.2" stroke-linecap="round"/>')
    s.append(f'<circle cx="-11" cy="5" r="2.6" fill="{PINK}" opacity=".9"/><circle cx="11" cy="5" r="2.6" fill="{PINK}" opacity=".9"/>')
    s.append('</g>')
    if state == "praise":
        s.append(f'<g transform="translate(0 -52)">{star(10, SUN_L, cls="twinkle")}</g>')
        s.append(f'<g transform="translate(-26 -40)">{star(5, PINK, cls="twinkle")}</g>')
        s.append(f'<g transform="translate(25 -38)">{star(6, INK2, cls="twinkle")}</g>')
        # little hop lines under
        s.append(f'<path d="M-10,22 L-14,28 M0,23 L0,30 M10,22 L14,28" stroke="{INK}" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>')
    inner = "".join(s)
    cls = {"speak": "boing", "praise": "hop"}.get(state, "bob")
    return f'<g class="{cls}">{inner}</g>'


# ---------------------------------------------------------------- fx
def star(r, col=SUN_L, cls="", rot=0):
    k = r * 0.32
    d = (f"M0,{-r} Q{k},{-k} {r},0 Q{k},{k} 0,{r} Q{-k},{k} {-r},0 Q{-k},{-k} 0,{-r} Z")
    return (f'<g transform="rotate({rot})" class="{cls}"><path d="{d}" fill="{INK}" stroke="{INK}" stroke-width="{max(2.5,r*0.35):.1f}" stroke-linejoin="round" filter="url(#wob)"/>'
            f'<path d="{d}" fill="{col}"/></g>')


def sparkle(cx=0, cy=0, scale=1.0):
    s = [f'<g transform="translate({cx} {cy}) scale({scale})">']
    s.append(f'<circle r="46" fill="url(#haloInk)" opacity=".7"/>')
    # cartoon pop lines
    import math
    for i in range(10):
        a = i / 10 * 2 * math.pi + 0.15
        r1, r2 = 38, 52 if i % 2 else 58
        s.append(f'<line x1="{r1*math.cos(a):.1f}" y1="{r1*math.sin(a)*0.8:.1f}" x2="{r2*math.cos(a):.1f}" y2="{r2*math.sin(a)*0.8:.1f}" '
                 f'stroke="{INK}" stroke-width="3.6" stroke-linecap="round" filter="url(#wob)"/>')
    for (x, y, r, col, rot) in [(-34, -36, 13, SUN_L, 0), (40, -30, 9, PINK, 15), (-48, 2, 7, INK2, -10),
                                (46, 10, 11, SUN_L, 8), (6, -58, 8, PINK, 0), (-20, -56, 5, INK2, 20), (28, -50, 5, SUN_L, 0)]:
        s.append(f'<g transform="translate({x} {y})">{star(r, col, cls="twinkle", rot=rot)}</g>')
    for (x, y, col) in [(-12, -44, PINK), (20, -64, INK2), (-56, -20, SUN_L), (58, -12, INK2)]:
        s.append(f'<circle cx="{x}" cy="{y}" r="3" fill="{col}"/>')
    s.append('</g>')
    return "".join(s)


def glow_fx(r):
    """Hint step 3: object glows. Sunny halo + a second, bigger yellow hull boil + shine ticks."""
    import math
    s = [f'<circle r="{r*2.1:.0f}" fill="url(#haloGlow)" class="pulse"/>']
    s.append(f'<circle r="{r*1.05:.0f}" fill="none" stroke="{SUN_L}" stroke-width="5" filter="url(#wobBig)" opacity=".95"/>')
    s.append(f'<circle r="{r*1.3:.0f}" fill="none" stroke="{SUN}" stroke-width="2.5" stroke-dasharray="10 9" stroke-linecap="round" filter="url(#wob)" class="spin"/>')
    for i in range(8):
        a = i / 8 * 2 * math.pi
        r1, r2 = r * 1.5, r * 1.85
        s.append(f'<line x1="{r1*math.cos(a):.1f}" y1="{r1*math.sin(a):.1f}" x2="{r2*math.cos(a):.1f}" y2="{r2*math.sin(a):.1f}" '
                 f'stroke="{SUN_L}" stroke-width="4" stroke-linecap="round" filter="url(#wob)"/>')
    return "".join(s)


def word_card(word, x, y, accent):
    """Hint label: hand-lettered light word on an EMPTY bubble frame (light ink, no fill)."""
    w = 22 + len(word) * 17
    h = 44
    d = (f"M{x-w/2+12},{y-h/2} L{x+w/2-12},{y-h/2} Q{x+w/2},{y-h/2} {x+w/2},{y-h/2+12} L{x+w/2},{y+h/2-12} "
         f"Q{x+w/2},{y+h/2} {x+w/2-12},{y+h/2} L{x+8},{y+h/2} L{x},{y+h/2+11} L{x-8},{y+h/2} "
         f"L{x-w/2+12},{y+h/2} Q{x-w/2},{y+h/2} {x-w/2},{y+h/2-12} L{x-w/2},{y-h/2+12} Q{x-w/2},{y-h/2} {x-w/2+12},{y-h/2} Z")
    return (f'<g class="bob"><path d="{d}" fill="{accent}" opacity=".22"/>'
            f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="4" stroke-linejoin="round" filter="url(#wob)"/>'
            f'<text x="{x}" y="{y+11}" text-anchor="middle" font-family="Chewy" font-size="32" fill="{INK2}" '
            f'letter-spacing="1">{word}</text></g>')


# ---------------------------------------------------------------- buttons
def puck(rx, col, col_l, col_s, icon, state="idle"):
    """Toon jelly button: a squat puck seen from above, light-ink hull."""
    ry = rx * 0.62
    th = {"idle": rx * 0.3, "aimed": rx * 0.42, "pressed": rx * 0.1}[state]
    lift = {"idle": 0, "aimed": -5, "pressed": 3}[state]
    sx = {"idle": 1, "aimed": 1, "pressed": 1.08}[state]
    s = []
    if state == "aimed":
        s.append(f'<ellipse cy="{th}" rx="{rx*1.45:.1f}" ry="{ry*1.45:.1f}" fill="url(#haloInk)" opacity=".9"/>')
        s.append(f'<ellipse cy="{th*0.8:.1f}" rx="{rx*1.28:.1f}" ry="{ry*1.3:.1f}" fill="none" stroke="{SUN_L}" stroke-width="3.5" filter="url(#wobBig)"/>')
    else:
        s.append(f'<ellipse cy="{th+2:.1f}" rx="{rx*1.2:.1f}" ry="{ry*1.1:.1f}" fill="url(#haloInk)" opacity=".35"/>')
    s.append(f'<g transform="translate(0 {lift}) scale({sx} {2-sx})">')
    side = (f"M{-rx},0 L{-rx},{th:.1f} A{rx},{ry:.1f} 0 0 0 {rx},{th:.1f} L{rx},0 Z")
    ow = 5.5 if state == "aimed" else 4
    s.append(f'<g filter="url(#wob)" fill="{INK}" stroke="{INK}" stroke-width="{2*ow}" stroke-linejoin="round">'
             f'<path d="{side}"/><ellipse rx="{rx}" ry="{ry:.1f}"/></g>')
    s.append(f'<path d="{side}" fill="{col_s}"/>')
    s.append(f'<ellipse rx="{rx}" ry="{ry:.1f}" fill="{col}"/>')
    s.append(f'<ellipse cx="{-rx*0.18:.1f}" cy="{-ry*0.18:.1f}" rx="{rx*0.72:.1f}" ry="{ry*0.62:.1f}" fill="{col_l}"/>')
    s.append(f'<path d="M{-rx*0.7:.1f},{-ry*0.35:.1f} Q{-rx*0.55:.1f},{-ry*0.75:.1f} {-rx*0.2:.1f},{-ry*0.85:.1f}" fill="none" stroke="{INK2}" stroke-width="2.6" stroke-linecap="round"/>')
    ic = icon(rx)
    edge = ic.replace(INK2, INK).replace('stroke-width="', 'data-w="')
    s.append(f'<g transform="scale(1 .72)"><g stroke="{INK}" stroke-width="{rx*0.28:.1f}" filter="url(#wob)">{edge}</g>{ic.replace(INK2, HOLE)}</g>')
    s.append('</g>')
    return "".join(s)


def ico_repeat(rx):
    r = rx * 0.42
    return (f'<path d="M{r*0.9:.1f},{-r*0.45:.1f} A{r},{r} 0 1 0 {r*0.85:.1f},{r*0.55:.1f}" fill="none" stroke="{INK2}" stroke-width="{rx*0.15:.1f}" stroke-linecap="round"/>'
            f'<path d="M{r*1.3:.1f},{-r*1.05:.1f} L{r*1.05:.1f},{-r*0.15:.1f} L{r*0.2:.1f},{-r*0.6:.1f} Z" fill="{INK2}" stroke="{INK2}" stroke-width="3" stroke-linejoin="round"/>')


def ico_snail(rx):
    k = rx / 35
    return (f'<g transform="scale({k:.3f})" fill="none" stroke="{INK2}" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="M-22,10 L18,10 Q24,10 24,4" stroke-width="5"/>'
            f'<path d="M-2,8 A13,13 0 1 1 10,-6 A8,8 0 1 1 -2,2 A3,3 0 1 1 2,-2" stroke-width="4.5"/>'
            f'<path d="M-16,10 L-19,-8 M-12,10 L-11,-9" stroke-width="3.5"/>'
            f'<circle cx="-19" cy="-9" r="2.5" fill="{INK2}"/><circle cx="-11" cy="-10" r="2.5" fill="{INK2}"/></g>')


def ico_gear(rx):
    import math
    pts = []
    n = 8
    for i in range(n * 2):
        a = i / (n * 2) * 2 * math.pi
        r = rx * (0.62 if i % 2 == 0 else 0.46)
        pts.append(f"{r*math.cos(a):.1f},{r*math.sin(a):.1f}")
    return (f'<polygon points="{" ".join(pts)}" fill="{INK2}" stroke="{INK2}" stroke-width="3" stroke-linejoin="round"/>'
            f'<circle r="{rx*0.2:.1f}" fill="{INK2}"/>')


def btn_repeat(state="idle"):
    return puck(35, BLUE, BLUE_L, BLUE_S, ico_repeat, state)


def btn_slower(state="idle"):
    return puck(35, GRN, GRN_L, GRN_S, ico_snail, state)


def btn_gear(state="idle"):
    return puck(22.5, LIL, LIL_L, LIL_S, ico_gear, state)


# ---------------------------------------------------------------- language panel
def lang_panel(cx=1360, cy=520, hover=1):
    w, h = 280, 180
    x0, y0 = cx - w / 2, cy - h / 2
    s = []
    # thread down to the gear
    s.append(f'<path d="M{cx+10},{y0+h} C{cx+30},{y0+h+80} {1370},{760} {1385},{815}" fill="none" stroke="{INK}" '
             f'stroke-width="4" stroke-dasharray="2 11" stroke-linecap="round" filter="url(#wob)"/>')
    for t in (0.35, 0.7):
        pass
    # frame: empty bubble with light-ink wobbly outline and a faint lilac tint
    s.append(f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="30" fill="{LIL}" opacity=".16"/>')
    s.append(f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="30" fill="none" stroke="{INK}" stroke-width="4.5" filter="url(#wobBig)"/>')
    langs = [("English", SUN, SUN_L, SUN_S), ("Slovenščina", BLUE, BLUE_L, BLUE_S),
             ("Português", GRN, GRN_L, GRN_S), ("Deutsch", RED, RED_L, RED_S)]
    bw, bh, gap = 122, 66, 12
    for i, (name, col, col_l, col_s) in enumerate(langs):
        bx = x0 + 11 + (i % 2) * (bw + gap)
        by = y0 + 17 + (i // 2) * (bh + gap)
        hov = (i == hover)
        cur = (i == 0)
        dy = -5 if hov else 0
        th = 9 if hov else 6
        g = [f'<g transform="translate({bx} {by+dy})">']
        if hov:
            g.append(f'<rect x="-6" y="-4" width="{bw+12}" height="{bh+th+10}" rx="24" fill="url(#haloInk)" opacity=".9"/>')
        ow = 5 if hov else 3.5
        tint = .32 if cur else (.4 if hov else .25)
        g.append(f'<rect x="0" y="{th}" width="{bw}" height="{bh}" rx="20" fill="{col_s}" opacity="{tint*0.7:.2f}"/>')
        g.append(f'<rect x="0" y="0" width="{bw}" height="{bh}" rx="20" fill="{col}" opacity="{tint}"/>')
        g.append(f'<rect x="0" y="0" width="{bw}" height="{bh}" rx="20" fill="none" stroke="{SUN_L if (hov or cur) else INK}" stroke-width="{ow}" filter="url(#wob)"/>')
        fs = 19 if len(name) > 9 else 24
        g.append(f'<text x="{bw/2}" y="{bh/2+9}" text-anchor="middle" font-family="&apos;Baloo 2&apos;" font-weight="800" font-size="{fs}" fill="{INK2}">{name}</text>')
        if cur:
            g.append(f'<g transform="translate({bw-6} 4)">{star(11, SUN_L)}</g>')
        if hov:
            g.append(f'<path d="M{bw-18},{bh-4} q8,10 18,8" fill="none" stroke="{SUN_L}" stroke-width="3" stroke-linecap="round"/>')
        g.append('</g>')
        s.append("".join(g))
    return "".join(s)


def hand_aim(x, y):
    """Hand-aim cue: a small light ring + ray (the IK cursor), light only."""
    return (f'<circle cx="{x}" cy="{y}" r="11" fill="none" stroke="{INK2}" stroke-width="3.5"/>'
            f'<circle cx="{x}" cy="{y}" r="3.5" fill="{INK2}"/>'
            f'<path d="M{x+14},{y+14} L{x+70},{y+150}" stroke="{INK}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9" opacity=".7"/>')


# ---------------------------------------------------------------- scene helpers
def at(x, y, inner, extra=""):
    return f'<g transform="translate({x} {y})" {extra}>{inner}</g>'


def controls(rep="idle", slow="idle", gear="idle"):
    return (at(1180, 835, btn_repeat(rep)) + at(1290, 835, btn_slower(slow)) + at(1385, 840, btn_gear(gear)))


def table(apple_at=True, apple_kw=None, plate_kw=None):
    s = []
    s.append(at(980, 670, plate(**(plate_kw or {}))))
    s.append(at(1160, 640, bowl()))
    s.append(at(670, 640, cup()))
    s.append(at(800, 735, spoon()))
    if apple_at:
        s.append(at(520, 690, apple(**(apple_kw or {}))))
    return "".join(s)


def page(name, title, body):
    html = SHELL_HEAD.format(title=title, fonts=FONTS, css=CSS, defs=DEFS) + body + SHELL_TAIL
    with open(os.path.join(OUT, name), "w") as fh:
        fh.write(html)


# ---------------------------------------------------------------- screens
page("start.html", "Milkline Toons · start",
     table() + at(300, 815, tutor("speak")) + controls())

page("hint.html", "Milkline Toons · hint",
     table(apple_kw=dict(label="apple", glow=True), plate_kw=dict(label="plate"))
     + at(300, 815, tutor("idle")) + controls())

reward_apple = at(980, 652, apple(sx=1.14, sy=0.86, ring=False))
boing = (f'<path d="M930,640 q-8,4 -14,2 M934,652 q-10,2 -16,-2 M1030,640 q8,4 14,2 M1026,652 q10,2 16,-2" '
         f'fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" filter="url(#wob)"/>')
page("reward.html", "Milkline Toons · reward",
     table(apple_at=False) + reward_apple + boing + sparkle(980, 640)
     + at(300, 815, tutor("praise")) + controls())

page("language.html", "Milkline Toons · language",
     table() + at(300, 815, tutor("idle")) + controls(gear="pressed")
     + lang_panel(hover=1) + hand_aim(1474, 512))


# ---------------------------------------------------------------- objects sheet
def sheet():
    W, H = 1600, 1500
    cells = []

    def cell(x, y, inner, cap, sub=""):
        cells.append(at(x, y, inner) +
                     f'<text x="{x}" y="{y+78}" text-anchor="middle" font-family="&apos;Baloo 2&apos;" font-weight="700" font-size="17" fill="{INK}">{cap}</text>'
                     + (f'<text x="{x}" y="{y+98}" text-anchor="middle" font-family="&apos;Baloo 2&apos;" font-size="14" fill="{INK}" opacity=".7">{sub}</text>' if sub else ""))

    def row(y, items, scale=1.8):
        n = len(items)
        for i, (fn, cap, sub) in enumerate(items):
            x = 1600 * (i + 0.5) / n
            cells.append(at(x, y, f'<g transform="scale({scale})">{fn()}</g>'))
            cells.append(f'<text x="{x}" y="{y+92}" text-anchor="middle" font-family="&apos;Baloo 2&apos;" font-weight="700" font-size="17" fill="{INK}">{cap}</text>')
            if sub:
                cells.append(f'<text x="{x}" y="{y+112}" text-anchor="middle" font-family="&apos;Baloo 2&apos;" font-size="14" fill="{INK}" opacity=".7">{sub}</text>')

    def heading(y, t):
        cells.append(f'<text x="60" y="{y}" font-family="Chewy" font-size="34" fill="{SUN_L}">{t}</text>')

    heading(70, "Objects · 3D toon, 2 cel bands, milk-line hull")
    row(200, [(apple, "apple", "8 cm · red"), (cup, "cup", "9 cm · blue"), (spoon, "spoon", "18 cm · lilac, a bit bendy"),
              (plate, "plate", "26 cm · butter"), (bowl, "bowl", "15 cm · teal")], scale=1.5)
    heading(380, "Tutor · sun-bean")
    row(490, [(lambda: tutor("idle"), "idle", "soft halo, slow bob"), (lambda: tutor("speak"), "speaking", "stretches, mouth open, sound puffs"),
              (lambda: tutor("praise"), "praise", "hops, happy eyes, star pops")], scale=1.8)
    heading(660, "Buttons · idle / aimed / pressed")
    items = []
    for f, nm in ((btn_repeat, "Repeat"), (btn_slower, "Slower"), (btn_gear, "gear")):
        for st in ("idle", "aimed", "pressed"):
            items.append(((lambda f=f, st=st: f(st)), f"{nm}", st))
    row(760, items, scale=1.1)
    heading(935, "Hints and reward")
    row(1070, [(lambda: apple(label="apple"), "hint 2: word card", "light word, empty frame"),
               (lambda: apple(glow=True), "hint 3: glow", "yellow hull + halo + shine"),
               (lambda: apple(sx=1.14, sy=.86), "landing squash", "apple squashes on drop"),
               (lambda: sparkle(0, -10, .9), "sparkle", "pop lines + toon stars")], scale=1.4)
    heading(1250, "Type")
    cells.append(f'<text x="60" y="1310" font-family="Chewy" font-size="64" fill="{INK2}">apple · jabolko · maçã · Apfel</text>')
    cells.append(f'<text x="60" y="1350" font-family="Chewy" font-size="20" fill="{INK}" opacity=".8">Chewy: hand-lettered display (word cards, logo)</text>')
    cells.append(f'<text x="60" y="1410" font-family="&apos;Baloo 2&apos;" font-weight="800" font-size="34" fill="{INK2}">English  Slovenščina  Português  Deutsch</text>')
    cells.append(f'<text x="60" y="1445" font-family="&apos;Baloo 2&apos;" font-weight="500" font-size="20" fill="{INK}" opacity=".8">Baloo 2 (500 / 700 / 800): readable body, language buttons</text>')
    return W, H, "".join(cells)


W, H, cells = sheet()
grey_strip = (table() + at(300, 815, tutor("speak")) + controls())
SHEET = f"""<!doctype html><html><head><meta charset="utf-8"><title>Milkline Toons · objects</title>
{FONTS}
<style>html,body{{margin:0;background:#1d1830;color:{INK};font-family:'Baloo 2',sans-serif}}
{CSS}
.wrap{{width:1600px;margin:0 auto}}
.grey{{position:relative;width:1600px;height:450px;background:#808080;overflow:hidden}}
.grey .lens{{position:absolute;inset:0;mix-blend-mode:plus-lighter;isolation:isolate}}
.grey .lens svg{{position:absolute;left:0;top:-470px}}
h2{{font-family:Chewy;font-weight:400;color:{SUN_L};font-size:34px;margin:28px 60px 10px}}
p{{margin:0 60px 14px;font-size:18px;max-width:1100px}}
</style></head><body><div class="wrap">
<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{DEFS}{cells}</svg>
<h2>Over mid-grey, additive (plus-lighter)</h2>
<p>The same table set added onto #808080, the way the glasses add light. Holes (eyes, cup opening, gear centre) show grey through; the milk-line hull keeps every silhouette.</p>
<div class="grey"><div class="lens"><svg width="1600" height="900" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">{DEFS}{grey_strip}</svg></div></div>
<div style="height:40px"></div>
</div></body></html>
"""
with open(os.path.join(OUT, "objects.html"), "w") as fh:
    fh.write(SHEET)


# ---------------------------------------------------------------- logo
def logo():
    letters = [
        ("M20,100 L22,26 L62,98 L64,24", RED, -3),
        ("M128,60 L128,100 M128,79 A20,21 0 1 0 88,79 A20,21 0 1 0 128,79", SUN, 3),
        ("M150,100 L150,58 M150,76 Q156,57 178,60", BLUE, -2),
        ("M192,80 L232,80 Q232,57 212,57 Q192,57 192,79 Q192,101 212,101 Q226,101 231,92", TEAL, 2),
        ("M286,79 A20,21 0 1 0 246,79 A20,21 0 1 0 286,79 M286,20 L286,100", LIL, -2),
        ("M322,60 L322,100", GRN, 0),
        ("M344,100 L344,58 M344,72 Q344,57 357,57 Q369,57 369,72 L369,100 M369,72 Q369,57 382,57 Q394,57 394,72 L394,100", PINK, 2),
    ]
    out = []
    for d, col, rot in letters:
        g = f'transform="rotate({rot} 200 70)"' if False else ""
        out.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="27" stroke-linecap="round" stroke-linejoin="round" filter="url(#wob)"/>')
    for d, col, rot in letters:
        out.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>')
        out.append(f'<path d="{d}" fill="none" stroke="{INK2}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" '
                   f'stroke-dasharray="7 400" transform="translate(-3 -3)" opacity=".9"/>')
    sun = tutor("idle").replace('class="bob"', '').replace('fill="url(#haloSun)"', 'fill="url(#haloSun)"')
    out.append(f'<g transform="translate(322 30) scale(1.0)">{sun}</g>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="840" height="280" viewBox="-10 -20 420 140">'
           f'{DEFS.replace("<animate", "<!--a").replace("/>\n    </feTurbulence>", "-->\n    </feTurbulence>")}'
           + "".join(out) + '</svg>\n')
    with open(os.path.join(OUT, "logo.svg"), "w") as fh:
        fh.write(svg)


logo()
print("ok")
