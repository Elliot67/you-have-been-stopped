import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const dir = process.argv[2];
const files = readdirSync(dir).filter((f) => /^\d.*\.svg$/.test(f)).sort();
let b = '';
files.forEach((f, i) => {
  const inner = readFileSync(`${dir}/${f}`, 'utf8').replace(/<svg[^>]*>/, '').replace('</svg>', '').replaceAll('id="c"', `id="c${i}"`).replaceAll('url(#c)', `url(#c${i})`);
  const x = (i % 4) * 290, y = Math.floor(i / 4) * 330;
  b += `<svg x="${x + 16}" y="${y + 16}" width="256" height="256" viewBox="0 0 128 128">${inner}</svg>`;
  [[48, 0], [32, 60], [16, 104]].forEach(([s, dx]) => {
    b += `<rect x="${x + 16 + dx}" y="${y + 280}" width="${s + 8}" height="${s + 8}" fill="#202124"/><svg x="${x + 20 + dx}" y="${y + 284}" width="${s}" height="${s}" viewBox="0 0 128 128">${inner}</svg>`;
    b += `<svg x="${x + 146 + dx}" y="${y + 284}" width="${s}" height="${s}" viewBox="0 0 128 128">${inner}</svg>`;
  });
});
writeFileSync(`${dir}/sheet.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="660"><rect width="1160" height="660" fill="#fff"/>${b}</svg>`);
