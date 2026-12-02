import { writeFileSync } from 'node:fs';
const OUT = process.argv[2];
const INK = '#111111', SKIN = '#f2aa84', YEL = '#ffd43b', SUIT = '#3d434c', W = '#ffffff', GREY = '#9aa0a6';
const SW = 2.6;
const st = (w = SW) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const line = (d, w = SW) => `<path d="${d}" fill="none" ${st(w)}/>`;
const shape = (d, fill = SKIN, w = SW) => `<path d="${d}" fill="${fill}" ${st(w)}/>`;
const merged = (shapes, fill = SKIN, w = SW) => `<g fill="${INK}" stroke="${INK}" stroke-width="${w * 2}" stroke-linejoin="round">${shapes}</g><g fill="${fill}">${shapes}</g>`;
const g = (t, body) => `<g transform="${t}">${body}</g>`;

// ---------- head ----------
const ear = (x, y, side) => { // side -1 left, +1 right; x,y = attachment center
  const s = side;
  return shape(`M${x} ${y - 9} C${x + s * 11} ${y - 12} ${x + s * 12} ${y + 10} ${x} ${y + 9}`) + line(`M${x + s * 2} ${y - 4} C${x + s * 7} ${y - 4} ${x + s * 7} ${y + 4} ${x + s * 2} ${y + 3}`, 2);
};
const head = ({ cx, cy, rx = 33, ry = 34, brows = 'smug', mouth = 'smug', ears = 'both', face = 0, sleep = false }) => {
  const f = cx + face; // face center (shifted for 3/4 views)
  let s = '';
  if (ears !== 'right') s += ear(cx - rx + 2, cy + 4, -1);
  if (ears !== 'left') s += ear(cx + rx - 2, cy + 4, 1);
  s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${SKIN}" ${st()}/>`;
  s += line(`M${f - 5} ${cy - 22} Q${f} ${cy - 24} ${f + 5} ${cy - 22}`, 1.8);
  const ey = cy + (sleep ? 6 : 1), lx = f - 13.5, rxx = f + 13.5;
  // brows
  if (brows === 'smug') s += line(`M${lx - 9} ${ey - 15} Q${lx - 2} ${ey - 15} ${lx + 6} ${ey - 10}`, 2.4) + line(`M${rxx - 5} ${ey - 14} Q${rxx + 2} ${ey - 20} ${rxx + 9} ${ey - 15}`, 2.4);
  if (brows === 'stern') s += line(`M${lx - 9} ${ey - 17} L${lx + 7} ${ey - 11}`, 2.6) + line(`M${rxx - 6} ${ey - 12} Q${rxx + 1} ${ey - 18} ${rxx + 9} ${ey - 15}`, 2.4) + line(`M${f - 1} ${ey - 14} v3`, 1.6);
  if (brows === 'sleep') s += line(`M${lx - 8} ${ey - 15} Q${lx} ${ey - 19} ${lx + 6} ${ey - 16}`, 2.2) + line(`M${rxx - 6} ${ey - 16} Q${rxx} ${ey - 19} ${rxx + 8} ${ey - 15}`, 2.2)
    + line(`M${lx - 6} ${ey - 8} Q${lx} ${ey - 5} ${lx + 6} ${ey - 8}`, 2.2) + line(`M${rxx - 6} ${ey - 8} Q${rxx} ${ey - 5} ${rxx + 6} ${ey - 8}`, 2.2);
  // glasses
  const temples = (ears !== 'right' ? `M${lx - 10} ${ey - 1} L${cx - rx + 2} ${ey - 3}` : '') + (ears !== 'left' ? ` M${rxx + 10} ${ey - 1} L${cx + rx - 2} ${ey - 3}` : '');
  s += line(temples, 2) + line(`M${lx + 8} ${ey - 2} Q${f} ${ey - 5} ${rxx - 8} ${ey - 2}`, 2);
  if (sleep) s += `<path d="M${lx - 9} ${ey - 2} H${lx + 9} Q${lx + 9} ${ey + 8} ${lx} ${ey + 8} Q${lx - 9} ${ey + 8} ${lx - 9} ${ey - 2} Z M${rxx - 9} ${ey - 2} H${rxx + 9} Q${rxx + 9} ${ey + 8} ${rxx} ${ey + 8} Q${rxx - 9} ${ey + 8} ${rxx - 9} ${ey - 2} Z" fill="${INK}"/>`;
  else s += `<circle cx="${lx}" cy="${ey}" r="10" fill="${INK}"/><circle cx="${rxx}" cy="${ey}" r="10" fill="${INK}"/>`;
  // nose
  const ny = ey + (sleep ? 3 : 7);
  s += shape(`M${f - 3} ${ny - 4} C${f - 9} ${ny} ${f - 9} ${ny + 7} ${f - 3} ${ny + 7} C${f - 1} ${ny + 9} ${f + 1} ${ny + 9} ${f + 3} ${ny + 7} C${f + 9} ${ny + 7} ${f + 9} ${ny} ${f + 3} ${ny - 4}`, SKIN, 2.2);
  // mouth
  const my = cy + (sleep ? 22 : 22);
  if (mouth === 'smug') s += line(`M${f - 13} ${my - 1} Q${f + 1} ${my + 6} ${f + 15} ${my - 4}`, 2.4) + line(`M${f + 13} ${my - 7} Q${f + 17} ${my - 5} ${f + 17} ${my - 1}`, 1.8);
  if (mouth === 'stern') s += line(`M${f - 8} ${my} Q${f} ${my - 2} ${f + 9} ${my + 1}`, 2.4) + line(`M${f - 4} ${my + 5} Q${f} ${my + 6} ${f + 4} ${my + 5}`, 1.8);
  if (mouth === 'calm') s += line(`M${f - 6} ${my} Q${f} ${my + 2} ${f + 6} ${my}`, 2.2);
  return s;
};
// ---------- body ----------
const body = (cx, top, w = 52, badge = true) => shape(`M${cx - w} 150 L${cx - w + 4} ${top + 20} Q${cx - w + 10} ${top + 2} ${cx - 18} ${top} L${cx + 18} ${top} Q${cx + w - 10} ${top + 2} ${cx + w - 4} ${top + 20} L${cx + w} 150 Z`, SUIT)
  + `<path d="M${cx - 12} ${top} L${cx} ${top + 16} L${cx + 12} ${top} Z" fill="${INK}"/><path d="M${cx - 3} ${top + 6} L${cx + 3} ${top + 6} L${cx + 6} 150 L${cx - 6} 150 Z" fill="${INK}"/>`
  + (badge ? shape(`M${cx + 24} ${top + 14} h9 v7 q0 5 -4.5 7 q-4.5 -2 -4.5 -7 Z`, YEL, 1.8) : '');
// ---------- hands ----------
const palm = () => { // fingers up, thumb toward +x, origin = wrist
  const fingers = [[-12, -30, -16, 20], [-4.5, -33, -5, 26], [3.5, -33, 5, 27], [11, -30, 14, 23]].map(([x, y, r, l]) => `<rect x="-4.2" y="${-l}" width="8.4" height="${l + 4}" rx="4.2" transform="translate(${x} ${y}) rotate(${r})"/>`).join('');
  const shapes = `${fingers}<rect x="-16" y="-36" width="32" height="34" rx="12"/><rect x="-4.6" y="-22" width="9.2" height="24" rx="4.6" transform="translate(12 -14) rotate(38)"/><rect x="-11" y="-6" width="22" height="12" rx="3"/>`;
  return merged(shapes) + line('M-9 -14 Q-1 -9 7 -18', 1.8) + line('M6 -8 Q10 -12 12 -18', 1.6);
};
const sleeve = (x, y, w = 28, h = 40) => shape(`M${x - w / 2} ${y} h${w} v${h} h${-w} Z`, SUIT);
const wiggle = (x, y, d = 1) => line(`M${x} ${y} q${3 * d} 4 0 8 M${x + 5 * d} ${y - 3} q${4 * d} 6 0 13`, 2);
const frame = (Wd, Ht, inner) => `<defs><clipPath id="c"><rect x="5" y="5" width="${Wd - 10}" height="${Ht - 10}" rx="2"/></clipPath></defs>
<rect x="4" y="4" width="${Wd - 8}" height="${Ht - 8}" rx="3" fill="${YEL}"/><g clip-path="url(#c)">${inner}</g>
<rect x="4" y="4" width="${Wd - 8}" height="${Ht - 8}" rx="3" fill="none" ${st(4)}/>`;
const svg = (Wd, Ht, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${Ht}" width="${Wd * 2}" height="${Ht * 2}">${b}</svg>`;

const out = {};
// ===== 1. Logo: montre =====
{
  const cx = 64, cy = 48;
  const pointer = g('translate(50 104)', merged('<rect x="-11" y="-11" width="22" height="21" rx="8"/><rect x="2" y="-11" width="24" height="7.5" rx="3.75"/><rect x="-6" y="-15" width="15" height="7" rx="3.5" transform="rotate(-8)"/>') + line('M-6 -1 H6 M-6 5 H5', 1.6));
  const watchFist = g('translate(86 110)', merged('<rect x="-11" y="-10" width="22" height="22" rx="8"/>') + line('M-5 2 V11 M1 2 V11 M7 2 V9', 1.6));
  const watch = `<rect x="92" y="95" width="10" height="22" rx="2" fill="${GREY}" ${st(2)}/>` + line('M92 100 H102 M92 105 H102 M92 110 H102', 1.4) + `<circle cx="97" cy="103" r="7.5" fill="${W}" ${st(2.2)}/>` + line('M97 103 V98.5 M97 103 L100 104.5', 1.4);
  const armL = shape('M-4 86 Q26 82 44 92 L46 116 Q22 120 -4 140 Z', SUIT);
  const armR = shape('M132 82 Q110 84 96 94 L96 120 Q114 122 132 140 Z', SUIT);
  out['1-logo-montre'] = svg(128, 128, frame(128, 128, `${body(cx, 82, 56, false)}${head({ cx, cy, brows: 'stern', mouth: 'stern' })}${armR}${watchFist}${watch}${armL}${pointer}`));
}
// ===== 2. Dort: tout va bien =====
{
  const cx = 80, cy = 60;
  const arms = shape('M10 132 L14 106 Q30 92 64 94 L96 94 Q130 92 146 106 L150 132 Z', SUIT) + line('M30 112 Q50 106 66 108 M94 108 Q110 106 128 112', 2);
  const hand1 = g('translate(86 104)', merged('<rect x="-16" y="-7" width="30" height="15" rx="7"/>') + line('M-2 -6 V7 M4 -6 V7 M10 -5 V6', 1.6));
  const hand2 = g('translate(72 99) rotate(-6)', merged('<rect x="-14" y="-7" width="30" height="15" rx="7"/>') + line('M-8 -5 V6 M-2 -6 V7 M4 -6 V7', 1.6));
  out['2-dort-tout-va-bien'] = svg(160, 128, frame(160, 128, `${g(`rotate(-8 ${cx} ${cy + 30})`, head({ cx, cy, brows: 'sleep', mouth: 'calm', sleep: true }))}${arms}${hand1}${hand2}`));
}
// ===== 3. Stop: blocage =====
{
  const cx = 80, cy = 54;
  out['3-stop-blocage'] = svg(160, 128, frame(160, 128, `${body(cx, 86)}${head({ cx, cy })}${sleeve(40, 112)}${sleeve(120, 112)}${g('translate(42 116) rotate(-6) scale(1.08)', palm())}${g('translate(118 116) rotate(6) scale(-1.08 1.08)', palm())}${wiggle(20, 44, -1)}${wiggle(140, 44, 1)}`));
}
// ===== 4. Doigt en l'air: onboarding =====
{
  const cx = 98, cy = 54;
  const hand = g('translate(42 108) rotate(-8)', merged('<rect x="-11" y="-64" width="8.4" height="40" rx="4.2"/><rect x="-15" y="-32" width="28" height="28" rx="10"/><circle cx="12" cy="-26" r="5"/><circle cx="13" cy="-17" r="5"/><circle cx="11" cy="-9" r="4.5"/><rect x="-11" y="-6" width="22" height="14" rx="3"/>') + line('M-3 -22 Q6 -26 12 -21 M-13 -12 Q-4 -8 4 -12', 1.8));
  out['4-doigt-onboarding'] = svg(160, 128, frame(160, 128, `${body(cx + 8, 86, 56)}${head({ cx, cy, ears: 'right', face: -6 })}${sleeve(42, 110, 26)}${hand}${wiggle(22, 50, -1)}${wiggle(50, 40, 1)}`));
}
for (const [k, v] of Object.entries(out)) writeFileSync(`${OUT}/${k}.svg`, v);
