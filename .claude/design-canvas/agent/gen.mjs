import { writeFileSync } from 'node:fs';
const OUT = process.argv[2];
const INK = '#111111', SKIN = '#ffc9a8', YEL = '#ffd43b', RED = '#fa5252', W = '#ffffff', GREEN = '#8ce99a';
const SW = 4;
const st = (w = SW) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
// union outline: stroke layer then fill layer
const merged = (shapes, fill, w = SW) => `<g fill="${INK}" stroke="${INK}" stroke-width="${w * 2}" stroke-linejoin="round">${shapes}</g><g fill="${fill}">${shapes}</g>`;
const star = (cx, cy, R, r) => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R; p.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`); }
  return `<polygon points="${p.join(' ')}" fill="${YEL}" ${st(2)}/>`;
};
const place = (x, y, s, mirror, body) => `<g transform="translate(${x} ${y}) scale(${mirror ? -s : s} ${s})">${body}</g>`;
// open palm, fingers up, thumb toward +x, origin = wrist bottom center
const palm = () => {
  const fingers = [-54, -59, -57, -50].map((top, i) => { const cx = -11.25 + i * 7.5; return `<rect x="${cx - 3.3}" y="${top}" width="6.6" height="${-16 - top}" rx="3.3"/>`; }).join('');
  const shapes = `${fingers}<rect x="-15" y="-32" width="30" height="30" rx="10"/><rect x="-4" y="-22" width="8.5" height="22" rx="4.25" transform="translate(12 -10) rotate(42)"/><rect x="-11" y="-6" width="22" height="14" rx="2"/>`;
  return merged(shapes, SKIN);
};
// fist with index finger up
const index = () => {
  const shapes = `<rect x="-8" y="-60" width="8.5" height="40" rx="4.25"/><rect x="-15" y="-32" width="30" height="28" rx="9"/><rect x="-11" y="-6" width="22" height="14" rx="2"/>`;
  return merged(shapes, SKIN) + `<path d="M2 -27 H11 M2 -19 H11 M-12 -14 Q-2 -10 6 -14" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
};
// fist with thumb up
const thumbUp = () => {
  const shapes = `<rect x="-14" y="-58" width="9" height="30" rx="4.5"/><rect x="-15" y="-34" width="30" height="30" rx="9"/><rect x="-11" y="-8" width="22" height="16" rx="2"/>`;
  return merged(shapes, SKIN) + `<path d="M-4 -27 H12 M-4 -19 H12 M-4 -11 H10" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
};
const wiggle = (x, y, dir = 1) => `<path d="M${x} ${y} q${4 * dir} 5 0 10 M${x + 6 * dir} ${y - 4} q${5 * dir} 7 0 14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
const sleeve = (x, y, s = 1) => `<rect x="${x - 13 * s}" y="${y}" width="${26 * s}" height="40" rx="3" fill="${INK}" ${st()}/>`;
const body = (cx, cy, tie = false) => `<rect x="${cx - 9}" y="${cy + 20}" width="18" height="16" fill="${SKIN}" ${st()}/>
  <path d="M${cx - 50} 140 L${cx - 42} ${cy + 46} Q${cx - 34} ${cy + 33} ${cx - 15} ${cy + 31} L${cx + 15} ${cy + 31} Q${cx + 34} ${cy + 33} ${cx + 42} ${cy + 46} L${cx + 50} 140 Z" fill="${INK}" ${st()}/>
  <path d="M${cx - 13} ${cy + 31} L${cx} ${cy + 50} L${cx + 13} ${cy + 31} Z" fill="${W}" ${st(2.5)}/>
  ${tie ? `<path d="M${cx - 3} ${cy + 35} L${cx + 3} ${cy + 35} L${cx + 4} ${cy + 48} L${cx} ${cy + 52} L${cx - 4} ${cy + 48} Z" fill="${INK}"/>` : ''}
  ${star(cx + 26, cy + 48, 5.5, 2.5)}`;
const head = (cx, cy, mood = 'smug') => {
  const mouth = {
    smug: `<path d="M${cx - 11} ${cy + 19} Q${cx + 1} ${cy + 26} ${cx + 12} ${cy + 15}" fill="none" ${st(3.5)}/><path d="M${cx + 10} ${cy + 13} L${cx + 14} ${cy + 17}" ${st(2.5)}/>`,
    happy: `<path d="M${cx - 12} ${cy + 16} Q${cx} ${cy + 30} ${cx + 12} ${cy + 16} Z" fill="${W}" ${st(3)}/>`,
    hidden: '',
  }[mood];
  const brows = mood === 'happy'
    ? `<path d="M${cx - 20} ${cy - 11} Q${cx - 13} ${cy - 16} ${cx - 6} ${cy - 12} M${cx + 20} ${cy - 11} Q${cx + 13} ${cy - 16} ${cx + 6} ${cy - 12}" fill="none" ${st(4)}/>`
    : `<path d="M${cx - 21} ${cy - 14} L${cx - 7} ${cy - 9} M${cx + 21} ${cy - 14} L${cx + 7} ${cy - 9}" ${st(4.5)}/>`;
  return `<ellipse cx="${cx - 30}" cy="${cy + 3}" rx="6" ry="8" fill="${SKIN}" ${st()}/><ellipse cx="${cx + 30}" cy="${cy + 3}" rx="6" ry="8" fill="${SKIN}" ${st()}/>
  <ellipse cx="${cx}" cy="${cy}" rx="30" ry="32" fill="${SKIN}" ${st()}/>
  <path d="M${cx - 18} ${cy - 18} Q${cx - 12} ${cy - 26} ${cx - 3} ${cy - 27}" fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round"/>
  ${brows}
  <path d="M${cx - 20} ${cy - 1} L${cx - 29} ${cy - 3} M${cx + 20} ${cy - 1} L${cx + 29} ${cy - 3} M${cx - 4} ${cy - 1} Q${cx} ${cy - 4} ${cx + 4} ${cy - 1}" fill="none" ${st(3)}/>
  <circle cx="${cx - 12}" cy="${cy}" r="8.5" fill="${INK}"/><circle cx="${cx + 12}" cy="${cy}" r="8.5" fill="${INK}"/>
  <circle cx="${cx - 15}" cy="${cy - 3}" r="2" fill="${W}"/><circle cx="${cx + 9}" cy="${cy - 3}" r="2" fill="${W}"/>
  <ellipse cx="${cx}" cy="${cy + 11}" rx="5" ry="4" fill="${SKIN}" ${st(3)}/>
  ${mouth}`;
};
const tile = (fill, inner) => `<defs><clipPath id="c"><rect x="6" y="6" width="116" height="116" rx="16"/></clipPath></defs>
  <rect x="4" y="4" width="120" height="120" rx="18" fill="${fill}"/><g clip-path="url(#c)">${inner}</g>
  <rect x="4" y="4" width="120" height="120" rx="18" fill="none" ${st()}/>`;
const svg = (b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">${b}</svg>`;
const oct = (cx, cy, R) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 4; return `${(cx + R * Math.cos(a)).toFixed(1)},${(cy + R * Math.sin(a)).toFixed(1)}`; }).join(' ');

const out = {};
out['1-deux-mains'] = svg(tile(YEL, `${body(64, 56)}${head(64, 56)}${sleeve(23, 124)}${sleeve(105, 124)}${place(23, 126, 0.95, false, palm())}${place(105, 126, 0.95, true, palm())}${wiggle(10, 64, -1)}${wiggle(118, 64, 1)}`));
out['2-une-main'] = svg(tile(YEL, `${body(54, 58)}${head(54, 58)}${sleeve(97, 122)}${place(97, 124, 1.05, true, palm())}${wiggle(112, 60, 1)}`));
out['3-non-non-non'] = svg(tile(YEL, `${body(54, 58)}${head(54, 58)}${sleeve(101, 122)}<g transform="rotate(-6 101 122)">${place(101, 124, 1.05, true, index())}</g>${wiggle(86, 54, -1)}${wiggle(112, 52, 1)}`));
out['4-tete'] = svg(tile(YEL, `<g transform="translate(64 60) scale(1.32) translate(-64 -58)">${body(64, 58, true)}${head(64, 58)}</g>`));
out['5-agent'] = svg(tile(YEL, `${body(64, 56, true)}${head(64, 56)}<path d="M96 62 q-6 6 -2 12 q4 6 -2 12 q-6 6 -2 12" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round"/><path d="M96 62 q-6 6 -2 12 q4 6 -2 12 q-6 6 -2 12" fill="none" ${st(2)}/><circle cx="95" cy="59" r="3.5" fill="${INK}"/>`));
out['6-bloque'] = svg(`${body(64, 52)}${head(64, 52, 'hidden')}<polygon points="${oct(64, 94, 31)}" fill="${RED}" ${st()}/><polygon points="${oct(64, 94, 25)}" fill="none" stroke="${W}" stroke-width="2.5"/><text x="64" y="100.5" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="16" fill="${W}">STOP</text>${merged('<rect x="26" y="78" width="12" height="20" rx="6"/><rect x="90" y="78" width="12" height="20" rx="6"/>', SKIN)}`);
out['7-tout-va-bien'] = svg(`${body(56, 56)}${head(56, 56, 'happy')}${sleeve(101, 122)}${place(101, 124, 1.05, false, thumbUp())}<circle cx="106" cy="24" r="14" fill="${GREEN}" ${st()}/><path d="M99 24 L104 29 L113 19" fill="none" ${st(4)}/>`);
for (const [k, v] of Object.entries(out)) writeFileSync(`${OUT}/${k}.svg`, v);
