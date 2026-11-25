#!/usr/bin/env python3
"""Build design/lineup.html from design/styles/*/meta.json (Naredim style round)."""
import html, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent
ROUNDS = [("2", "styles2", ["storytoon", "chunky", "inked", "goofy"], "C2"),
          ("1", "styles", ["clay", "lightline", "paper", "real", "ceramic", "pop", "wild"], "")]
SCREENS = [("start", "Start: dot speaking"), ("hint", "Hint: word + glow"),
           ("reward", "Right drop"), ("language", "Language panel")]
ROUND = sys.argv[1] if len(sys.argv) > 1 else "1"

def e(s):
    return html.escape(str(s), quote=True)

metas = []
for rnd, sdir, order, prefix in ROUNDS:
    for i, key in enumerate(order):
        p = ROOT / sdir / key / "meta.json"
        if p.exists():
            m = json.loads(p.read_text())
            m["key"], m["dir"], m["round"] = key, sdir, rnd
            m["label"] = f"{rnd}{chr(65+i)}" if rnd == "2" else chr(65+i)
            metas.append(m)

nav = "".join(f'<a href="#{e(m["key"])}"><b>{e(m["label"])}</b> {e(m["name"])}</a>' for m in metas)
sections = []
prev_round = None
for m in metas:
    k = m["key"]; d = m["dir"]
    if m["round"] != prev_round:
        prev_round = m["round"]
        sections.append(f'<h2 class="round-h">Round {e(m["round"])}' + (' · cartoon variations on C' if m["round"] == "2" else ' · seven directions') + '</h2>')
    shots = "".join(
        f'<figure class="shot"><div class="shot-box"><iframe src="{d}/{k}/{s}.html" title="{e(m["name"])}: {e(label)}" loading="lazy" scrolling="no"></iframe></div>'
        f'<figcaption><span>{e(label)}</span><a href="{d}/{k}/{s}.html" target="_blank" rel="noopener">Open full size</a></figcaption></figure>'
        for s, label in SCREENS)
    sw = "".join(f'<li><span class="chip" style="background:{e(x["hex"])}"></span><code>{e(x["hex"])}</code><small>{e(x["use"])}</small></li>'
                 for x in m.get("swatches", []))
    notes = "".join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in m.get("notes", {}).items())
    sections.append(f'''
<section class="style" id="{e(k)}">
  <header class="style-head">
    <p class="eyebrow">Direction {e(m["label"])}</p>
    <h2>{e(m["name"])}</h2>
    <p class="pitch">{e(m.get("pitch",""))}</p>
  </header>
  <div class="screens">{shots}</div>
  <div class="meta">
    <div class="sheet">
      <div class="logo-box"><img class="logo" src="{d}/{k}/logo.svg" alt="Naredim wordmark, {e(m["name"])}"></div>
      <figure class="shot"><div class="sheet-box"><iframe src="{d}/{k}/objects.html" title="{e(m["name"])}: object sheet" loading="lazy"></iframe></div>
      <figcaption><span>Objects, dot, buttons, hint, glow, sparkle</span><a href="{d}/{k}/objects.html" target="_blank" rel="noopener">Open full size</a></figcaption></figure>
    </div>
    <div class="system">
      <h3>System</h3>
      <ul class="swatches">{sw}</ul>
      <p class="fonts"><b>Type:</b> {e(m.get("fonts",""))}</p>
      <p class="fonts"><b>In Lens Studio:</b> {e(m.get("build",""))}</p>
      <dl class="notes">{notes}</dl>
    </div>
  </div>
</section>''')

page = f'''<title>Naredim Style Lineup</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400&display=swap">
<style>
/* Layout: a quiet graphite light-table so seven styles can be compared; one wide column, screens first, system below. Deliberately single dark look, like a screening room for glasses footage. */
:root {{
  --bg: #16171a; --panel: #1f2125; --line: #33363c; --fg: #ecebe7; --muted: #9b9da3; --accent: #e9c46a;
  --f-display: "Fraunces", Georgia, serif; --f-body: "Inter", system-ui, -apple-system, sans-serif; --f-mono: "JetBrains Mono", ui-monospace, monospace;
  color-scheme: dark;
}}
* {{ box-sizing: border-box; }}
body {{ background: var(--bg); color: var(--fg); font-family: var(--f-body); font-size: 15px; line-height: 1.55; }}
.wrap {{ max-width: 1440px; margin: 0 auto; padding-block: 40px 80px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }}
h1, h2, h3 {{ font-family: var(--f-display); text-wrap: balance; margin: 0; font-weight: 600; }}
h1 {{ font-size: clamp(30px, 4vw, 48px); }}
.intro {{ display: grid; gap: 12px; max-width: 72ch; }}
.intro p {{ margin: 0; color: var(--muted); }}
.intro b {{ color: var(--fg); }}
.eyebrow {{ margin: 0; font-family: var(--f-mono); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: var(--accent); }}
nav.jump {{ position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; background: color-mix(in srgb, var(--bg) 92%, transparent); backdrop-filter: blur(8px); display: flex; flex-wrap: wrap; gap: 8px; padding-block: 12px; margin-block: 28px 8px; border-bottom: 1px solid var(--line); }}
body::before {{ content: ""; position: fixed; inset: 0 0 auto; height: env(safe-area-inset-top, 0px); z-index: 10; background: var(--bg); }}
nav.jump a {{ color: var(--fg); text-decoration: none; border: 1px solid var(--line); border-radius: 999px; padding: 6px 14px; font-size: 14px; }}
nav.jump a b {{ color: var(--accent); font-family: var(--f-mono); font-weight: 400; margin-right: 4px; }}
nav.jump a:hover, nav.jump a:focus-visible {{ border-color: var(--accent); outline: none; }}
.style {{ padding-block: 56px 28px; border-bottom: 1px solid var(--line); display: grid; gap: 22px; scroll-margin-top: 70px; }}
.style-head {{ display: grid; gap: 6px; }}
.style-head h2 {{ font-size: clamp(26px, 3vw, 38px); }}
.pitch {{ margin: 0; color: var(--muted); max-width: 75ch; font-size: 16px; }}
.screens {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 560px), 1fr)); gap: 16px; }}
.shot {{ margin: 0; display: grid; gap: 6px; min-width: 0; }}
.shot-box {{ aspect-ratio: 16 / 9; max-width: 100%; background: #000; border-radius: 6px; overflow: hidden; border: 1px solid var(--line); }}
.sheet-box {{ height: 460px; max-width: 100%; background: #000; border-radius: 6px; overflow: hidden; border: 1px solid var(--line); }}
.shot-box iframe, .sheet-box iframe {{ width: 100%; height: 100%; border: 0; display: block; }}
.shot figcaption {{ display: flex; justify-content: space-between; gap: 8px; font-size: 13px; color: var(--muted); }}
.shot figcaption a {{ color: var(--muted); }}
.shot figcaption a:hover {{ color: var(--accent); }}
.meta {{ display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 28px; margin-top: 6px; }}
@media (max-width: 900px) {{ .meta {{ grid-template-columns: minmax(0, 1fr); }} }}
.sheet {{ display: grid; gap: 14px; min-width: 0; align-content: start; }}
.logo-box {{ background: #6f6a63; border-radius: 6px; padding: 16px; display: grid; place-items: center; }}
.logo {{ max-height: 90px; max-width: 100%; mix-blend-mode: plus-lighter; }}
.system {{ min-width: 0; }}
.system h3 {{ font-family: var(--f-body); font-size: 13px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin-bottom: 10px; }}
.swatches {{ list-style: none; padding: 0; margin: 0 0 14px; display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 8px; }}
.swatches li {{ display: grid; grid-template-columns: 28px 1fr; column-gap: 8px; align-items: center; font-size: 12px; }}
.swatches .chip {{ width: 28px; height: 28px; border-radius: 4px; border: 1px solid var(--line); grid-row: span 2; }}
.swatches code {{ font-family: var(--f-mono); }}
.swatches small {{ color: var(--muted); line-height: 1.25; }}
.fonts {{ margin: 0 0 8px; font-size: 14px; color: var(--muted); }}
.fonts b {{ color: var(--fg); font-weight: 600; }}
.notes {{ margin: 14px 0 0; display: grid; gap: 10px; }}
.notes div {{ display: grid; grid-template-columns: 120px 1fr; gap: 10px; font-size: 14px; }}
.notes dt {{ color: var(--muted); }}
.notes dd {{ margin: 0; }}
@media (max-width: 520px) {{ .notes div {{ grid-template-columns: 1fr; gap: 0; }} }}
.round-h {{ font-size: clamp(22px, 2.4vw, 30px); padding-top: 48px; color: var(--accent); }}
.howto {{ margin-top: 48px; background: var(--panel); border-radius: 8px; padding: 24px; display: grid; gap: 8px; max-width: 80ch; }}
.howto p {{ margin: 0; color: var(--muted); }}
</style>
<div class="wrap">
  <header class="intro">
    <p class="eyebrow">Naredim · style round {e(ROUND)}</p>
    <h1>Pick a look for Naredim</h1>
    <p><b>Round 2: four cartoon variations on C.</b> You picked C (Pop-up Storybook) as closest and asked for something more cartoonish, with PEAK's art style as the main reference and R.V. There Yet? as a second one. The objects are now 3D toon shapes. The four go from 2A, the closest to C, to 2D, the most cartoonish. The language panel has moved up and right, so it no longer covers the bowl. Round 1 is still below.</p>
    <p><b>Same four moments in every direction.</b> Each one is drawn from your seat at the kitchen table: the start (the tutor speaking an order), hint steps 2 and 3 (the word on the apple, then the glow), a right drop, and the language panel.</p>
    <p><b>Shown as the glasses would show it.</b> The room is a drawn stand-in, and everything from the lens is added as light on top of it (<code>plus-lighter</code>). Black is see-through and nothing can be darker than the room, so faint or dark styles look faint here too. Dark panels and shadows just disappear.</p>
    <p>Below the screens, each direction has its Naredim wordmark, an object sheet, its colours and type, and how it would be made in Lens Studio.</p>
    <p>Tell me which variation you like, or a mix (for example "2A's tutor with 2B's objects"). I'll then turn it into the Naredim style guide and the screen designs.</p>
  </header>
  <nav class="jump" aria-label="Directions">{nav}</nav>
  {"".join(sections)}
  <aside class="howto">
    <h3>What happens next</h3>
    <p>After you pick, the chosen direction becomes the Naredim style guide: colour and type tokens, the object look and material notes, the dot, buttons, hint label, glow and sparkle. Then come the screen-by-screen design canvas and the build plan for CLAD.</p>
  </aside>
</div>
'''
(ROOT / "lineup.html").write_text(page)
print(f"wrote lineup.html with {len(metas)} directions: {[m['key'] for m in metas]}")
