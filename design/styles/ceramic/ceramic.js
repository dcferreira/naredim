// Ceramic direction: shared SVG drawing for all mockup pages.
// Every shape is light added to the room (pages put it under mix-blend-mode: plus-lighter).
const C = {
  line: '#FFF3DF',      // warm-white line UI
  porcelain: '#F3ECDD', // plate, cup glaze
  celadon: '#BFE6CE',   // spoon, current-language tile
  ash: '#BCD7EA',       // bowl glaze
  blush: '#F7B9A3',     // apple glaze
  oat: '#E8D2AE',       // unglazed stoneware foot
  honey: '#FFD394',     // tutor bead
  ember: '#FFF6E0',     // bead inner light
};

function defs() {
  return `<defs>
  <radialGradient id="gApple" cx="0.36" cy="0.32" r="0.75">
    <stop offset="0" stop-color="#FFEFE6"/><stop offset="0.35" stop-color="${C.blush}"/>
    <stop offset="0.8" stop-color="#C77A66"/><stop offset="1" stop-color="#7A3F35"/></radialGradient>
  <radialGradient id="gAppleLit" cx="0.36" cy="0.32" r="0.8">
    <stop offset="0" stop-color="#FFF8F2"/><stop offset="0.45" stop-color="#FFCDBA"/>
    <stop offset="1" stop-color="#E2917C"/></radialGradient>
  <linearGradient id="gCup" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#8F887C"/><stop offset="0.3" stop-color="${C.porcelain}"/>
    <stop offset="0.55" stop-color="#E4DCCB"/><stop offset="1" stop-color="#6F695F"/></linearGradient>
  <linearGradient id="gFoot" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#6E5E46"/><stop offset="0.35" stop-color="${C.oat}"/><stop offset="1" stop-color="#5C4E3A"/></linearGradient>
  <radialGradient id="gCupIn" cx="0.5" cy="0.8" r="0.8">
    <stop offset="0" stop-color="#E9E1D0"/><stop offset="1" stop-color="#4A463F"/></radialGradient>
  <linearGradient id="gSpoon" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#F0FFF5"/><stop offset="0.45" stop-color="${C.celadon}"/><stop offset="1" stop-color="#5E8A72"/></linearGradient>
  <radialGradient id="gSpoonBowl" cx="0.62" cy="0.62" r="0.7">
    <stop offset="0" stop-color="#EFFFF4"/><stop offset="0.6" stop-color="${C.celadon}"/><stop offset="1" stop-color="#6E9A80"/></radialGradient>
  <radialGradient id="gPlate" cx="0.42" cy="0.35" r="0.75">
    <stop offset="0" stop-color="#FFFBF3"/><stop offset="0.6" stop-color="${C.porcelain}"/><stop offset="1" stop-color="#B8AF9F"/></radialGradient>
  <radialGradient id="gWell" cx="0.5" cy="0.62" r="0.6">
    <stop offset="0" stop-color="#F6F0E4"/><stop offset="1" stop-color="#CFC6B5"/></radialGradient>
  <linearGradient id="gBowl" x1="0" y1="0" x2="1" y2="0.4">
    <stop offset="0" stop-color="#6F8799"/><stop offset="0.3" stop-color="${C.ash}"/>
    <stop offset="0.5" stop-color="#E6F2FA"/><stop offset="1" stop-color="#5D7383"/></linearGradient>
  <radialGradient id="gBowlIn" cx="0.5" cy="0.85" r="0.85">
    <stop offset="0" stop-color="#E8F3FA"/><stop offset="0.6" stop-color="#9FB9CB"/><stop offset="1" stop-color="#4F6473"/></radialGradient>
  <radialGradient id="gBead" cx="0.42" cy="0.38" r="0.65">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.3" stop-color="${C.ember}"/>
    <stop offset="0.7" stop-color="${C.honey}"/><stop offset="1" stop-color="#C98A45"/></radialGradient>
  <radialGradient id="gHalo"><stop offset="0" stop-color="${C.honey}" stop-opacity="0.75"/>
    <stop offset="0.4" stop-color="${C.honey}" stop-opacity="0.25"/><stop offset="1" stop-color="${C.honey}" stop-opacity="0"/></radialGradient>
  <radialGradient id="gHaloBlush"><stop offset="0" stop-color="${C.blush}" stop-opacity="0.85"/>
    <stop offset="0.45" stop-color="${C.blush}" stop-opacity="0.3"/><stop offset="1" stop-color="${C.blush}" stop-opacity="0"/></radialGradient>
  <radialGradient id="gHaloLine"><stop offset="0" stop-color="${C.line}" stop-opacity="0.55"/>
    <stop offset="1" stop-color="${C.line}" stop-opacity="0"/></radialGradient>
  <radialGradient id="gPool"><stop offset="0" stop-color="${C.line}" stop-opacity="0.16"/>
    <stop offset="1" stop-color="${C.line}" stop-opacity="0"/></radialGradient>
  <filter id="glaze" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="2.2"/>
    <feComponentTransfer><feFuncR type="linear" slope="0.5"/><feFuncG type="linear" slope="0.5"/><feFuncB type="linear" slope="0.56"/></feComponentTransfer></filter>
  <filter id="glazeLit" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="1.8"/>
    <feComponentTransfer><feFuncR type="linear" slope="0.78"/><feFuncG type="linear" slope="0.5"/><feFuncB type="linear" slope="0.5"/></feComponentTransfer></filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>
  <filter id="bloom" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="bigblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>`;
}

// faint light pool on the table instead of a (impossible) dark contact shadow
const pool = (rx, ry) => `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="url(#gPool)"/>
  <ellipse cx="0" cy="0" rx="${rx * 0.82}" ry="${ry * 0.82}" fill="none" stroke="${C.line}" stroke-opacity="0.22" stroke-width="1.2"/>`;

function apple(x, y, o = {}) {
  const lit = o.glow;
  return `<g transform="translate(${x},${y})">
  ${lit ? `<ellipse cx="0" cy="0" rx="70" ry="66" fill="url(#gHaloBlush)"/>
           <ellipse cx="0" cy="24" rx="44" ry="13" fill="none" stroke="${C.blush}" stroke-opacity="0.75" stroke-width="2"/>
           <ellipse cx="0" cy="24" rx="58" ry="17" fill="none" stroke="${C.blush}" stroke-opacity="0.35" stroke-width="1.4"/>` : ''}
  <g transform="translate(0,23)">${pool(32, 9)}</g>
  <g filter="url(#${lit ? 'glazeLit' : 'glaze'})">
  <path d="M0,-15 C10,-25 27,-19 26,-1 C25,16 12,25 0,22 C-12,25 -25,16 -26,-1 C-27,-19 -10,-25 0,-15 Z" fill="url(#${lit ? 'gAppleLit' : 'gApple'})"/>
  <path d="M-20,8 C-14,19 -4,22 0,21 C6,22 15,18 20,8" fill="none" stroke="#FFD8CA" stroke-opacity="0.35" stroke-width="1.6"/>
  <ellipse cx="-11" cy="-8" rx="5" ry="3.2" transform="rotate(-30 -11 -8)" fill="#FFFFFF" opacity="0.85" filter="url(#soft)"/>
  <circle cx="9" cy="-11" r="1.6" fill="#FFFFFF" opacity="0.6"/>
  <path d="M0,-15 Q1,-22 3,-27" stroke="${C.oat}" stroke-width="3" stroke-linecap="round" fill="none"/>
  <path d="M3,-24 C8,-32 17,-31 19,-27 C14,-22 8,-21 3,-24 Z" fill="${C.celadon}" opacity="0.9"/>
  </g></g>`;
}

function cup(x, y) {
  return `<g transform="translate(${x},${y})" filter="url(#glaze)">
  <g transform="translate(0,27)">${pool(34, 9)}</g>
  <path d="M21,-14 C36,-14 36,10 19,10" fill="none" stroke="#D9D0BE" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M21,-14 C33,-13 33,8 19,8" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="1.4"/>
  <path d="M-23,-25 L-19,18 Q0,25 19,18 L23,-25 Z" fill="url(#gCup)"/>
  <path d="M-19.6,12 L-19,18 Q0,25 19,18 L19.6,12 Q0,19 -19.6,12 Z" fill="url(#gFoot)"/>
  <path d="M-19.6,12 Q0,19 19.6,12" fill="none" stroke="${C.line}" stroke-opacity="0.45" stroke-width="1"/>
  <ellipse cx="0" cy="-25" rx="23" ry="8" fill="url(#gCupIn)"/>
  <ellipse cx="0" cy="-25" rx="23" ry="8" fill="none" stroke="${C.line}" stroke-width="1.8"/>
  <path d="M-14,-12 L-12,8" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="3" stroke-linecap="round" filter="url(#soft)"/>
  </g>`;
}

function spoon(x, y) {
  return `<g transform="translate(${x},${y})" filter="url(#glaze)">
  <g transform="translate(0,8)">${pool(58, 12)}</g>
  <g transform="rotate(-24)">
    <ellipse cx="-38" cy="0" rx="18" ry="11" fill="url(#gSpoonBowl)"/>
    <ellipse cx="-38" cy="0" rx="18" ry="11" fill="none" stroke="${C.line}" stroke-opacity="0.6" stroke-width="1.2"/>
    <path d="M-21,-2.2 C0,-3 30,-4.5 52,-4.2 Q58,0 52,4.2 C30,4.5 0,3 -21,2.2 Z" fill="url(#gSpoon)"/>
    <path d="M-10,-1.6 L46,-2.6" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.2" stroke-linecap="round"/>
    <ellipse cx="-43" cy="-4" rx="5" ry="2.4" fill="#FFFFFF" opacity="0.8" filter="url(#soft)"/>
  </g></g>`;
}

function plate(x, y, o = {}) {
  return `<g transform="translate(${x},${y})" filter="url(#glaze)">
  <ellipse cx="0" cy="8" rx="96" ry="34" fill="url(#gPool)"/>
  <ellipse cx="0" cy="4" rx="82" ry="30" fill="#8E8576" opacity="0.6"/>
  <ellipse cx="0" cy="0" rx="82" ry="29" fill="url(#gPlate)"/>
  <ellipse cx="0" cy="0" rx="73" ry="25.5" fill="none" stroke="${C.ash}" stroke-width="2.2" stroke-opacity="0.95"/>
  <ellipse cx="0" cy="2" rx="54" ry="18" fill="url(#gWell)"/>
  <ellipse cx="0" cy="2" rx="54" ry="18" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="1"/>
  <path d="M-62,-14 Q-30,-27 10,-27" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.85" filter="url(#soft)"/>
  <ellipse cx="0" cy="0" rx="82" ry="29" fill="none" stroke="${C.line}" stroke-width="1.4"/>
  </g>`;
}

function bowl(x, y) {
  return `<g transform="translate(${x},${y})" filter="url(#glaze)">
  <g transform="translate(0,30)">${pool(46, 11)}</g>
  <path d="M-47,-18 C-46,12 -24,28 0,28 C24,28 46,12 47,-18 Z" fill="url(#gBowl)"/>
  <path d="M-17,25 Q0,31 17,25 L15,30 Q0,35 -15,30 Z" fill="url(#gFoot)"/>
  <ellipse cx="0" cy="-18" rx="47" ry="16" fill="url(#gBowlIn)"/>
  <ellipse cx="0" cy="-18" rx="47" ry="16" fill="none" stroke="${C.oat}" stroke-width="2.4"/>
  <ellipse cx="0" cy="-18" rx="47" ry="16" fill="none" stroke="${C.line}" stroke-width="0.9" stroke-opacity="0.8"/>
  <path d="M-36,-6 C-33,8 -22,17 -10,20" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.7" filter="url(#soft)"/>
  <path d="M18,-27 Q32,-24 38,-18" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
  </g>`;
}

// Tutor bead. state: idle | speak | praise
function dot(x, y, state = 'idle', anim = true) {
  const a = anim ? 'class="ring"' : '';
  let extra = '';
  if (state === 'speak') {
    extra = [0, 1, 2].map(i => `<ellipse ${a} style="animation-delay:${-i * 0.8 - 0.6}s" cx="0" cy="7" rx="${30 + i * 17}" ry="${(30 + i * 17) * 0.36}" fill="none" stroke="${C.line}" stroke-width="${2.4 - i * 0.4}" stroke-opacity="${0.95 - i * 0.22}"/>`).join('');
  }
  if (state === 'praise') {
    const cols = [C.blush, C.celadon, C.ash, C.porcelain, C.honey, C.celadon, C.blush, C.ash];
    extra = `<ellipse cx="0" cy="7" rx="46" ry="16.5" fill="none" stroke="${C.line}" stroke-width="1.3" stroke-opacity="0.55"/>` +
      cols.map((c, i) => { const t = i / cols.length * Math.PI * 2 - Math.PI / 2; const s = 1 + 0.25 * Math.sin(t);
        return `<circle cx="${(46 * Math.cos(t)).toFixed(1)}" cy="${(7 + 16.5 * Math.sin(t)).toFixed(1)}" r="${(4.2 * s).toFixed(1)}" fill="${c}" filter="url(#bloom)"/>`; }).join('');
  }
  const halo = state === 'idle' ? 0.55 : 1;
  return `<g transform="translate(${x},${y})">
  <circle r="${state === 'idle' ? 44 : 64}" fill="url(#gHalo)" opacity="${halo}"/>
  ${extra}
  <ellipse cx="0" cy="12" rx="18" ry="5" fill="${C.honey}" opacity="0.35" filter="url(#soft)"/>
  <circle r="14" fill="url(#gBead)"/>
  <circle r="${state === 'idle' ? 5 : 7}" cx="-1" cy="1" fill="#FFFFFF" filter="url(#bloom)" ${anim && state !== 'idle' ? 'class="beat"' : ''}/>
  <ellipse cx="-5" cy="-6" rx="3.6" ry="2.2" transform="rotate(-30 -5 -6)" fill="#FFFFFF" opacity="0.95"/>
  <circle r="14" fill="none" stroke="${C.line}" stroke-opacity="0.6" stroke-width="1"/>
  </g>`;
}

const ICON = {
  repeat: `<path d="M13,-6 A14,14 0 1 0 14,4" fill="none" stroke="${C.line}" stroke-width="2.8" stroke-linecap="round"/>
           <path d="M15,-15 L14,-4 L4,-6" fill="none" stroke="${C.line}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  slower: `<path d="M-21,11 L19,11" stroke="${C.line}" stroke-width="2.6" stroke-linecap="round"/>
           <path d="M-14,11 Q-19,9 -18,1 M-18,1 L-22,-6 M-17,1 L-13,-6" fill="none" stroke="${C.line}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
           <circle cx="4" cy="-1" r="11.5" fill="none" stroke="${C.line}" stroke-width="2.6"/>
           <path d="M4,-1 m3,0 a3,3 0 1 0 -3,3" fill="none" stroke="${C.line}" stroke-width="2.2" stroke-linecap="round" transform="translate(0,0)"/>
           <path d="M4,2 a3,3 0 0 1 0,-6 a6.5,6.5 0 0 1 0,13" fill="none" stroke="${C.line}" stroke-width="2.2" stroke-linecap="round"/>`,
  gear: `<circle r="10" fill="none" stroke="${C.line}" stroke-width="5" stroke-dasharray="4.2 3.65"/>
         <circle r="8" fill="none" stroke="${C.line}" stroke-width="2.4"/><circle r="3.2" fill="none" stroke="${C.line}" stroke-width="2.2"/>`,
};

// Button: a thrown porcelain tile with a foot ring. state idle | aim | press
function btn(kind, x, y, r, state = 'idle') {
  const s = state === 'press' ? 0.93 : 1;
  const k = r / 35;
  const fill = state === 'press' ? `<circle r="${r}" fill="${C.celadon}" opacity="0.22"/>` :
    `<circle r="${r}" fill="${C.porcelain}" opacity="${state === 'aim' ? 0.1 : 0.09}"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})">
  ${state === 'aim' ? `<circle r="${r * 1.9}" fill="url(#gHaloLine)" opacity="0.42"/><circle r="${r + 7}" fill="none" stroke="${C.line}" stroke-width="1.4" stroke-opacity="0.55"/>` : ''}
  ${state === 'press' ? `<circle r="${r * 1.5}" fill="url(#gHaloLine)" opacity="0.28"/>` : ''}
  ${fill}
  <circle r="${r}" fill="none" stroke="${C.line}" stroke-width="${state === 'idle' ? 2 : 2.8}" stroke-opacity="${state === 'idle' ? 0.85 : 1}"/>
  <circle r="${r - 5}" fill="none" stroke="${C.line}" stroke-width="1" stroke-opacity="${state === 'press' ? 0.7 : 0.3}"/>
  <path d="M${-r * 0.62},${-r * 0.55} A${r * 0.84},${r * 0.84} 0 0 1 ${-r * 0.1},${-r * 0.83}" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
  <g transform="scale(${(kind === 'gear' ? r / 22.5 * 0.85 : k).toFixed(3)})" opacity="${state === 'idle' ? 0.92 : 1}">${ICON[kind]}</g>
  </g>`;
}

function controls(states = {}) {
  return btn('repeat', 1180, 835, 35, states.repeat || 'idle') +
         btn('slower', 1290, 835, 35, states.slower || 'idle') +
         btn('gear', 1385, 840, 22.5, states.gear || 'idle');
}

// Hint word: light letters with a fine tether line, no backing plate (a plate would just wash the text out).
function label(text, x, y, tx, ty, col = C.line) {
  return `<g>
  <line x1="${x}" y1="${y + 12}" x2="${tx}" y2="${ty}" stroke="${col}" stroke-width="1.4" stroke-opacity="0.55"/>
  <circle cx="${tx}" cy="${ty}" r="2.6" fill="${col}"/>
  <text x="${x}" y="${y}" text-anchor="middle" font-family="Albert Sans" font-weight="500" font-size="34" letter-spacing="1" fill="${col}" opacity="0.5" filter="url(#bigblur)">${text}</text>
  <text x="${x}" y="${y}" text-anchor="middle" font-family="Albert Sans" font-weight="500" font-size="34" letter-spacing="1" fill="${col}">${text}</text>
  <path d="M${x - 34},${y + 12} Q${x},${y + 16} ${x + 34},${y + 12}" fill="none" stroke="${col}" stroke-width="1.4" stroke-opacity="0.6"/>
  </g>`;
}

function star(x, y, s, c = C.line, o = 1) {
  return `<path transform="translate(${x},${y}) scale(${s})" d="M0,-10 Q1,-1 10,0 Q1,1 0,10 Q-1,1 -10,0 Q-1,-1 0,-10 Z" fill="${c}" opacity="${o}" filter="url(#bloom)"/>`;
}

function sparkle(x, y) {
  return `<g>
  <circle cx="${x}" cy="${y}" r="62" fill="url(#gHaloLine)" opacity="0.7"/>
  <ellipse cx="${x}" cy="${y + 28}" rx="70" ry="22" fill="none" stroke="${C.honey}" stroke-width="1.6" stroke-opacity="0.7"/>
  ${star(x - 34, y - 30, 1.5, '#FFFFFF')}${star(x + 30, y - 40, 1.1, C.honey)}${star(x + 44, y - 4, 0.8, C.celadon)}
  ${star(x - 46, y + 6, 0.75, C.blush)}${star(x + 6, y - 58, 0.7, C.ash)}${star(x + 18, y - 22, 0.55, '#FFFFFF')}
  <circle cx="${x - 14}" cy="${y - 46}" r="2.2" fill="${C.honey}"/><circle cx="${x + 56}" cy="${y - 26}" r="1.8" fill="${C.line}"/>
  <circle cx="${x - 58}" cy="${y - 18}" r="1.6" fill="${C.celadon}"/><circle cx="${x + 36}" cy="${y + 18}" r="1.8" fill="${C.blush}"/>
  </g>`;
}

const PAGE_CSS = `@keyframes ring{0%{transform:scale(.7);opacity:0}25%{opacity:1}100%{transform:scale(1.25);opacity:0}}
.ring{transform-box:fill-box;transform-origin:center;animation:ring 2.4s ease-out infinite}
@keyframes beat{0%,100%{opacity:.75}50%{opacity:1}} .beat{animation:beat 1.2s ease-in-out infinite}`;

function lensSVG(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900"><style>${PAGE_CSS}</style>${defs()}${inner}</svg>`;
}

function mount(inner) {
  document.querySelector('.lens').innerHTML = lensSVG(inner);
  const f = document.querySelector('.frame');
  const fit = () => { const s = Math.min(innerWidth / 1600, innerHeight / 900); f.style.transform = `scale(${s})`; };
  addEventListener('resize', fit); fit();
}

// Language panel: a fine warm-white outline (no dark plate) holding four glazed tiles, 2 x 2.
function langPanel(current = 0, hover = 3) {
  const L = ['English', 'Slovenščina', 'Português', 'Deutsch'];
  const x0 = 1120, y0 = 500, w = 360, h = 220, bw = 162, bh = 92, g = 12;
  const tiles = L.map((name, i) => {
    const bx = x0 + 12 + (i % 2) * (bw + g), by = y0 + 12 + Math.floor(i / 2) * (bh + g);
    const cx = bx + bw / 2, cy = by + bh / 2;
    const cur = i === current, hov = i === hover;
    return `<g>
      ${hov ? `<rect x="${bx - 10}" y="${by - 10}" width="${bw + 20}" height="${bh + 20}" rx="30" fill="url(#gHaloLine)" opacity="0.7"/>
               <rect x="${bx - 5}" y="${by - 5}" width="${bw + 10}" height="${bh + 10}" rx="25" fill="none" stroke="${C.line}" stroke-width="1.3" stroke-opacity="0.6"/>` : ''}
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="20" fill="${cur ? C.celadon : C.porcelain}" opacity="${cur ? 0.16 : hov ? 0.14 : 0.06}"/>
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="20" fill="none" stroke="${C.line}" stroke-width="${hov || cur ? 2.6 : 1.6}" stroke-opacity="${hov || cur ? 1 : 0.7}"/>
      <path d="M${bx + 14},${by + 26} Q${bx + 18},${by + 10} ${bx + 40},${by + 9}" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
      ${cur ? `<circle cx="${cx}" cy="${by + bh - 16}" r="4" fill="${C.honey}" filter="url(#bloom)"/>` : ''}
      <text x="${cx}" y="${cy + (cur ? 4 : 9)}" text-anchor="middle" font-family="Albert Sans" font-weight="${cur || hov ? 500 : 400}" font-size="${name.length > 9 ? 25 : 27}" fill="${C.line}">${name}</text>
    </g>`;
  }).join('');
  return `<g>
  <rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="30" fill="${C.porcelain}" opacity="0.05"/>
  <rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="30" fill="none" stroke="${C.line}" stroke-width="1.4" stroke-opacity="0.55"/>
  <line x1="1385" y1="${y0 + h + 6}" x2="1385" y2="808" stroke="${C.line}" stroke-width="1.4" stroke-opacity="0.5" stroke-dasharray="2 6" stroke-linecap="round"/>
  ${tiles}
  </g>`;
}

// Hand-aim cursor stand-in for mockups: a soft fingertip ring (the real hand does the aiming).
function aimRay(x, y) {
  return `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${C.line}" stroke-width="2" stroke-opacity="0.9"/>
  <circle cx="${x}" cy="${y}" r="3" fill="${C.line}"/>`;
}
