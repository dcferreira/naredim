/* Naredim "Lit Clay" direction: shared SVG builders.
   All colours are ADDED light (the lens layer uses plus-lighter).
   Mid-tone values on purpose: added to the real wood they land as pastels;
   the brightest top-left areas clip toward white, which reads as light on matte clay. */

const MAT = {
  apple: { hi: '#a04a34', mid: '#5c1c10', lo: '#220804', rim: '#ffc8ac' },
  cup:   { hi: '#4a68c4', mid: '#16348e', lo: '#060c34', rim: '#c8d8ff' },
  spoon: { hi: '#86702a', mid: '#4e400a', lo: '#1c1602', rim: '#fff0b0' },
  plate: { hi: '#3e8a64', mid: '#0e5432', lo: '#041e10', rim: '#c8ffe4' },
  bowl:  { hi: '#7454b4', mid: '#3e1e80', lo: '#14082e', rim: '#e8d8ff' },
  dot:   { hi: '#fff4dc', mid: '#ff9c5a', lo: '#5a240c', rim: '#ffffff' },
  btn:   { hi: '#62549e', mid: '#2e2466', lo: '#0e0a24', rim: '#ddd2ff' },
  btnA:  { hi: '#7c6cc8', mid: '#3a2e8c', lo: '#14103a', rim: '#ffffff' },
  btnP:  { hi: '#8a5434', mid: '#4e200c', lo: '#1e0a04', rim: '#fff0dc' },
  glow:  { hi: '#d88456', mid: '#86321a', lo: '#3a1208', rim: '#fff0d8' },
};
const CREAM = '#fff4e4';

function defs() {
  let s = '<defs>';
  for (const [k, m] of Object.entries(MAT)) {
    s += `<radialGradient id="g-${k}" cx=".42" cy=".36" r=".78" fx=".32" fy=".22">
      <stop offset="0" stop-color="${m.hi}"/><stop offset=".5" stop-color="${m.mid}"/><stop offset="1" stop-color="${m.lo}"/></radialGradient>
    <linearGradient id="gx-${k}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${m.mid}"/><stop offset=".3" stop-color="${m.hi}"/><stop offset=".62" stop-color="${m.mid}"/><stop offset="1" stop-color="${m.lo}"/></linearGradient>
    <linearGradient id="rim-${k}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${m.rim}" stop-opacity=".8"/><stop offset=".45" stop-color="${m.rim}" stop-opacity="0"/></linearGradient>`;
  }
  s += `
    <radialGradient id="pool"><stop offset="0" stop-color="#fff0d8" stop-opacity=".34"/><stop offset="1" stop-color="#fff0d8" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo-dot"><stop offset="0" stop-color="#ffb070" stop-opacity=".85"/><stop offset=".45" stop-color="#ff8a50" stop-opacity=".28"/><stop offset="1" stop-color="#ff8a50" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo-honey"><stop offset="0" stop-color="#ffd890" stop-opacity=".55"/><stop offset=".5" stop-color="#ffb060" stop-opacity=".28"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo-lilac"><stop offset="0" stop-color="#cbb8ff" stop-opacity=".6"/><stop offset="1" stop-color="#cbb8ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="flash"><stop offset="0" stop-color="#ffffff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff2d8" stop-opacity=".22"/><stop offset="1" stop-color="#fff2d8" stop-opacity="0"/></radialGradient>
    <radialGradient id="spec"><stop offset="0" stop-color="#ffffff" stop-opacity=".38"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
    <linearGradient id="slab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2450"/><stop offset="1" stop-color="#120e24"/></linearGradient>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
    <filter id="softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
    <filter id="matte" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .9  0 0 0 .09 0" result="g"/>
      <feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge>
    </filter>
  </defs>`;
  return s;
}

const pool = (x, y, rx, ry, k = 1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx * k}" ry="${ry * k}" fill="url(#pool)"/>`;
const spec = (x, y, rx, ry) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#spec)"/>`;

/* ---------- objects (drawn around local 0,0) ---------- */
function apple(x, y, o = {}) {
  const m = o.glow ? 'glow' : 'apple';
  const body = 'M0,-17 C8,-26 26,-22 26,-2 C26,16 14,26 0,24 C-14,26 -26,16 -26,-2 C-26,-22 -8,-26 0,-17Z';
  return `<g transform="translate(${x},${y}) scale(${o.s || 1})">
    ${o.glow ? `<circle r="62" fill="url(#halo-honey)"/>` : ''}
    ${pool(0, 24, 30, 7, o.glow ? 1.6 : 1)}
    <g filter="url(#matte)">
      <path d="${body}" fill="url(#g-${m})"/>
      <path d="${body}" fill="none" stroke="url(#rim-${m})" stroke-width="2.6"/>
      ${spec(-9, -8, 8, 6)}
      <path d="M0,-18 C1,-24 3,-28 5,-31" stroke="#8a5a34" stroke-width="4.5" stroke-linecap="round" fill="none"/>
      <path d="M4,-25 C10,-34 20,-33 23,-29 C17,-22 9,-21 4,-25Z" fill="url(#g-plate)"/>
    </g>
    ${o.glow ? `<path d="${body}" fill="none" stroke="#ffe6b8" stroke-width="3" opacity=".9" filter="url(#soft)"/>` : ''}
  </g>`;
}

function cup(x, y, o = {}) {
  return `<g transform="translate(${x},${y}) scale(${o.s || 1})">
    ${pool(0, 26, 30, 7)}
    <g filter="url(#matte)">
      <path d="M20,-14 C36,-16 36,12 18,9" stroke="url(#g-cup)" stroke-width="7.5" stroke-linecap="round" fill="none"/>
      <path d="M20,-14 C36,-16 36,12 18,9" stroke="${MAT.cup.rim}" stroke-opacity=".35" stroke-width="2" stroke-linecap="round" fill="none" transform="translate(0,-2)"/>
      <path d="M-21,-24 L-19,17 C-18,28 18,28 19,17 L21,-24Z" fill="url(#gx-cup)"/>
      <ellipse cx="0" cy="-24" rx="21" ry="6.5" fill="url(#g-cup)"/>
      <ellipse cx="0" cy="-23.5" rx="16.5" ry="4.3" fill="${MAT.cup.lo}"/>
      <ellipse cx="0" cy="-24" rx="21" ry="6.5" fill="none" stroke="${MAT.cup.rim}" stroke-opacity=".7" stroke-width="2"/>
      ${spec(-9, -6, 5, 12)}
    </g>
  </g>`;
}

function spoon(x, y, o = {}) {
  return `<g transform="translate(${x},${y}) rotate(-26) scale(${o.s || 1})">
    ${pool(0, 8, 62, 12)}
    <g filter="url(#matte)">
      <rect x="-22" y="-4.5" width="78" height="9" rx="4.5" fill="url(#g-spoon)"/>
      <rect x="-22" y="-4.5" width="78" height="9" rx="4.5" fill="none" stroke="url(#rim-spoon)" stroke-width="2"/>
      <ellipse cx="56" cy="0" rx="7" ry="6.5" fill="url(#g-spoon)"/>
      <ellipse cx="-36" cy="0" rx="19" ry="13" fill="url(#g-spoon)"/>
      <ellipse cx="-37" cy="1" rx="13.5" ry="8.5" fill="${MAT.spoon.lo}" opacity=".85"/>
      <ellipse cx="-33" cy="3" rx="6" ry="3" fill="url(#spec)"/>
      <ellipse cx="-36" cy="0" rx="19" ry="13" fill="none" stroke="url(#rim-spoon)" stroke-width="2.4"/>
    </g>
  </g>`;
}

function plate(x, y, o = {}) {
  return `<g transform="translate(${x},${y}) scale(${o.s || 1})">
    ${pool(0, 8, 96, 36)}
    <g filter="url(#matte)">
      <ellipse cx="0" cy="5" rx="82" ry="30" fill="${MAT.plate.lo}"/>
      <ellipse cx="0" cy="0" rx="82" ry="30" fill="url(#g-plate)"/>
      <ellipse cx="0" cy="3" rx="57" ry="19" fill="${MAT.plate.mid}" opacity=".9"/>
      <ellipse cx="0" cy="5" rx="54" ry="16" fill="${MAT.plate.lo}" opacity=".35"/>
      <ellipse cx="0" cy="0" rx="82" ry="30" fill="none" stroke="url(#rim-plate)" stroke-width="3"/>
      <ellipse cx="0" cy="3" rx="57" ry="19" fill="none" stroke="${MAT.plate.rim}" stroke-opacity=".28" stroke-width="2"/>
      ${spec(-40, -12, 22, 6)}
    </g>
    ${o.label ? label(0, -44, o.label) : ''}
  </g>`;
}

function bowl(x, y, o = {}) {
  return `<g transform="translate(${x},${y}) scale(${o.s || 1})">
    ${pool(0, 32, 54, 11)}
    <g filter="url(#matte)">
      <ellipse cx="0" cy="33" rx="19" ry="5" fill="${MAT.bowl.lo}"/>
      <path d="M-47,-14 C-47,18 -24,34 0,34 C24,34 47,18 47,-14Z" fill="url(#gx-bowl)"/>
      <ellipse cx="0" cy="-14" rx="47" ry="14" fill="url(#g-bowl)"/>
      <ellipse cx="0" cy="-12.5" rx="40" ry="10.5" fill="${MAT.bowl.lo}"/>
      <path d="M-38,-15 C-30,-22 30,-22 38,-15" stroke="${MAT.bowl.mid}" stroke-width="5" fill="none" opacity=".8"/>
      <ellipse cx="0" cy="-14" rx="47" ry="14" fill="none" stroke="${MAT.bowl.rim}" stroke-opacity=".75" stroke-width="2.4"/>
      ${spec(-22, 6, 9, 13)}
    </g>
  </g>`;
}

/* ---------- tutor pebble ---------- */
function pebble(x, y, state = 'idle') {
  let s = `<g transform="translate(${x},${y})">`;
  if (state === 'speaking') {
    s += `<circle r="52" fill="url(#halo-dot)"/>`;
    [[30, 6, .75], [46, 5, .5], [64, 4, .28]].forEach(([r, w, op]) => {
      s += `<ellipse cx="0" cy="6" rx="${r}" ry="${r * .42}" fill="none" stroke="#ffb27a" stroke-opacity="${op}" stroke-width="${w}"/>`;
    });
    s += `<ellipse cx="0" cy="0" rx="15" ry="12.5" fill="url(#g-dot)"/>`;
  } else if (state === 'praise') {
    s += `<circle r="64" fill="url(#halo-dot)"/>`;
    const beads = [['apple', -34, -26], ['spoon', -16, -42], ['plate', 6, -48], ['cup', 27, -38], ['bowl', 40, -20]];
    beads.forEach(([k, bx, by], i) => {
      s += `<circle cx="${bx}" cy="${by}" r="${5.5 - (i % 2)}" fill="url(#g-${k})"/><circle cx="${bx - 1.5}" cy="${by - 1.5}" r="1.6" fill="#fff" opacity=".7"/>`;
    });
    s += `<ellipse cx="0" cy="-3" rx="14" ry="15.5" fill="url(#g-dot)"/>`;
    s += `<ellipse cx="0" cy="12" rx="22" ry="5" fill="#ffd2a8" opacity=".35"/>`;
  } else {
    s += `<circle r="32" fill="url(#halo-dot)" opacity=".6"/>`;
    s += `<ellipse cx="0" cy="0" rx="14" ry="11.5" fill="url(#g-dot)" opacity=".85"/>`;
  }
  s += `<ellipse cx="-4" cy="${state === 'praise' ? -9 : -4}" rx="5" ry="3.5" fill="#fff" opacity=".75" filter="url(#soft)"/></g>`;
  return s;
}

/* ---------- buttons: clay discs ---------- */
const ICON = {
  repeat: `<path d="M-9.5,0 A9.5,9.5 0 1 0 0,-9.5" fill="none" stroke="${CREAM}" stroke-width="4.2" stroke-linecap="round"/>
           <path d="M5,-14.5 L0,-9.5 L5,-4.5" fill="none" stroke="${CREAM}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  slower: `<circle cx="2" cy="-2" r="8.5" fill="none" stroke="${CREAM}" stroke-width="3.8"/>
           <path d="M2,-2 m0,-3.5 a3.5,3.5 0 1 1 -3.5,3.5" fill="none" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>
           <path d="M-13,8 H13 Q15,8 14,5" fill="none" stroke="${CREAM}" stroke-width="3.8" stroke-linecap="round"/>
           <path d="M-12,8 Q-14,1 -12,-6 M-12,-6 L-14,-11 M-12,-6 L-9,-10" fill="none" stroke="${CREAM}" stroke-width="2.8" stroke-linecap="round"/>`,
  gear: (() => {
    let g = `<circle r="7.5" fill="none" stroke="${CREAM}" stroke-width="4.2"/>`;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
      g += `<line x1="${(9 * c).toFixed(1)}" y1="${(9 * s).toFixed(1)}" x2="${(12.5 * c).toFixed(1)}" y2="${(12.5 * s).toFixed(1)}" stroke="${CREAM}" stroke-width="4.6" stroke-linecap="round"/>`;
    }
    return g;
  })(),
};

function disc(x, y, d, icon, state = 'idle') {
  const r = d / 2, ry = r * .74;
  const m = state === 'aimed' ? 'btnA' : state === 'pressed' ? 'btnP' : 'btn';
  const t = state === 'pressed' ? 2 : 7;
  const lift = state === 'aimed' ? -4 : state === 'pressed' ? 3 : 0;
  let s = `<g transform="translate(${x},${y})">${pool(0, t + 2, r + 10, ry + 6)}`;
  if (state === 'aimed') s += `<ellipse cx="0" cy="${lift}" rx="${r + 11}" ry="${ry + 9}" fill="none" stroke="#e4d8ff" stroke-opacity=".8" stroke-width="3.5"/><ellipse cx="0" cy="${lift}" rx="${r + 22}" ry="${ry + 18}" fill="url(#halo-lilac)"/>`;
  if (state === 'pressed') s += `<ellipse cx="0" cy="${lift}" rx="${r + 26}" ry="${ry + 20}" fill="url(#flash)" opacity=".7"/>`;
  s += `<g transform="translate(0,${lift})" filter="url(#matte)">
    <ellipse cx="0" cy="${t}" rx="${r}" ry="${ry}" fill="${MAT[m].lo}"/>
    <rect x="${-r}" y="0" width="${d}" height="${t}" fill="${MAT[m].lo}"/>
    <ellipse cx="0" cy="0" rx="${r}" ry="${ry}" fill="url(#g-${m})"/>
    <ellipse cx="0" cy="0" rx="${r}" ry="${ry}" fill="none" stroke="url(#rim-${m})" stroke-width="2.6"/>
    <g transform="scale(${(r / 24).toFixed(3)},${(ry / 24 * 1.05).toFixed(3)})">${ICON[icon]}</g>
  </g></g>`;
  return s;
}

function controls(st = {}) {
  return disc(1180, 835, 70, 'repeat', st.repeat) + disc(1290, 835, 70, 'slower', st.slower) + disc(1385, 840, 45, 'gear', st.gear);
}

/* ---------- hint label: bright word on a faint clay tag ---------- */
function label(x, y, text) {
  const w = text.length * 15 + 40;
  return `<g transform="translate(${x},${y})">
    <rect x="${-w / 2}" y="-21" width="${w}" height="42" rx="21" fill="url(#slab)" opacity=".45"/>
    <rect x="${-w / 2}" y="-21" width="${w}" height="42" rx="21" fill="none" stroke="#e8deff" stroke-opacity=".55" stroke-width="2"/>
    <circle cx="0" cy="27" r="3.5" fill="#e8deff" opacity=".7"/>
    <text x="0" y="9" text-anchor="middle" font-family="Nunito" font-weight="800" font-size="27" fill="${CREAM}" style="letter-spacing:.5px">${text}</text>
  </g>`;
}

/* ---------- sparkle: clay beads + soft rounded stars ---------- */
function star(x, y, r, fill, op = 1) {
  const k = r * .22;
  return `<path transform="translate(${x},${y})" d="M0,${-r} Q${k},${-k} ${r},0 Q${k},${k} 0,${r} Q${-k},${k} ${-r},0 Q${-k},${-k} 0,${-r}Z" fill="${fill}" opacity="${op}"/>`;
}
function sparkle(x, y) {
  let s = `<g transform="translate(${x},${y})"><circle r="70" fill="url(#flash)"/>`;
  s += star(0, -46, 15, '#fff8ec') + star(-58, -18, 10, '#ffe2c8') + star(62, -24, 11, '#e4dcff') + star(34, -60, 7, '#d8fff0', .9) + star(-30, -56, 6, '#fff2b8', .9);
  [['apple', -44, -40, 4.5], ['cup', 48, -50, 4], ['spoon', 70, 2, 3.5], ['bowl', -70, 4, 3.5], ['plate', 14, -72, 3.5]].forEach(([k, bx, by, r]) => {
    s += `<circle cx="${bx}" cy="${by}" r="${r}" fill="url(#g-${k})"/><circle cx="${bx - 1}" cy="${by - 1.2}" r="1.3" fill="#fff" opacity=".8"/>`;
  });
  return s + '</g>';
}

/* ---------- language panel ---------- */
function langPanel(cur = 'English', hover = 'Slovenščina') {
  const X = 1120, Y = 500, W = 360, H = 220;
  let s = `<g>
    <ellipse cx="${X + W / 2}" cy="${Y + H / 2}" rx="${W * .62}" ry="${H * .7}" fill="url(#halo-lilac)" opacity=".35"/>
    <rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="34" fill="url(#slab)" opacity=".95"/>
    <rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="34" fill="none" stroke="url(#rim-btnA)" stroke-width="3"/>
    <circle cx="1385" cy="${Y + H + 14}" r="5" fill="#d8ccff" opacity=".6"/><circle cx="1385" cy="${Y + H + 32}" r="3.5" fill="#d8ccff" opacity=".45"/>`;
  const langs = ['English', 'Slovenščina', 'Português', 'Deutsch'];
  langs.forEach((L, i) => {
    const bx = X + 18 + (i % 2) * 166, by = Y + 18 + Math.floor(i / 2) * 96, bw = 158, bh = 86;
    const isCur = L === cur, isHov = L === hover;
    const m = isCur ? 'plate' : isHov ? 'btnA' : 'btn';
    const lift = isHov ? -4 : 0;
    if (isHov) s += `<rect x="${bx - 7}" y="${by - 7 + lift}" width="${bw + 14}" height="${bh + 14}" rx="50" fill="none" stroke="#efe6ff" stroke-opacity=".85" stroke-width="3.5"/>`;
    s += `<g transform="translate(0,${lift})">
      <rect x="${bx}" y="${by + 6}" width="${bw}" height="${bh}" rx="43" fill="${MAT[m].lo}"/>
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="43" fill="url(#g-${m})" filter="url(#matte)"/>
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="43" fill="none" stroke="url(#rim-${m})" stroke-width="2.6"/>
      <text x="${bx + bw / 2 + (isCur ? 9 : 0)}" y="${by + bh / 2 + 8}" text-anchor="middle" font-family="Nunito" font-weight="800" font-size="${L.length > 9 ? 21 : 24}" fill="${CREAM}">${L}</text>
      ${isCur ? `<circle cx="${bx + 22}" cy="${by + bh / 2}" r="6.5" fill="${CREAM}"/>` : ''}
    </g>`;
  });
  return s + '</g>';
}

/* ---------- compose a wearer's-view scene ---------- */
function table(o = {}) {
  let s = '';
  s += plate(980, 670, { label: o.plateLabel });
  s += bowl(1160, 640);
  s += cup(670, 640);
  s += spoon(800, 735);
  if (!o.appleOnPlate) s += apple(520, 690, { glow: o.appleGlow });
  else s += apple(985, 652);
  if (o.appleLabel) s += label(520, 628, o.appleLabel);
  if (o.sparkle) s += sparkle(985, 652);
  s += pebble(300, 815, o.dot || 'idle');
  s += controls(o.controls || {});
  if (o.lang) s += langPanel();
  return s;
}

function mount(o) {
  document.querySelector('.lens').innerHTML =
    `<svg width="1600" height="900" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">${defs()}${table(o)}</svg>`;
}
