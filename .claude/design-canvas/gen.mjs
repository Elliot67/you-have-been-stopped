import { writeFileSync } from 'node:fs';
const items = [
  ['Main', '1', 'Le gant', '2b08cffa35b57dca5636ec321d8056ec', 'Le geste du policier qui règle la circulation : paume levée, gant blanc. Compris immédiatement, et c\'est exactement le geste de l\'écran de blocage.'],
  ['Panneau', '2', 'Le panneau STOP', '9c1e17426aad3bb71f5fa1efecef6e09', 'Il brandit un panneau STOP qui lui cache le bas du visage. Le rouge ressort très bien en petit, mais le mot STOP devient illisible sous 32 px.'],
  ['NonNonNon', '3', 'Non non non', 'f0355c840a2cf2231be3f027a15458e7', 'Le doigt qui fait non, yeux fermés, sourire en coin : la référence directe au type qui refuse de répondre. Le plus « personnage » des six.'],
  ['Lunettes', '4', 'Lunettes miroir', '0ca26e6e4e17d8106db4aa20f1a873ae', 'Le flic impassible : casquette, lunettes miroir, moustache. Sans geste il dit moins de choses seul, mais c\'est une bonne tête de base à décliner.'],
  ['Sifflet', '5', 'Le sifflet', 'e9d9801c6cc574e841ea16137f7d2bf8', 'Il siffle à pleins poumons, yeux plissés. Très expressif pour l\'écran de blocage, un peu chargé pour une icône de 16 px.'],
  ['Insigne', '6', 'L\'insigne', 'ab755cd7ab6d6587df7fc2d9b068b414', 'Version logo : un écusson jaune avec seulement les yeux et la moustache. Le plus lisible en 16 px et sur fond sombre, mais moins « bonhomme ».'],
];
const W = 640, H = 560;
const sizes = [96, 48, 32, 16];
const strip = (bg, ink, label, src) => `<div style="display: flex; flex-direction: column; gap: 8px; flex: 1 1 0; min-width: 0">
<p style="margin: 0; font-size: 13px; font-weight: 600; color: #4a4a4a">${label}</p>
<div style="display: flex; align-items: flex-end; gap: 20px; padding: 16px; background: ${bg}; border: 2px solid #111111; border-radius: 8px">
${sizes.map((s) => `<img src="${src}" alt="" style="width: ${s}px; height: ${s}px; display: block">`).join('\n')}
</div>
</div>`;
const board = ([file, n, name, id, desc]) => {
  const src = `/_blob/${id}`;
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Piste ${n} - ${name}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
a{color:#4a4a4a}a:hover{color:#111111}
</style>
</helmet>
<div style="width: ${W}px; height: ${H}px; box-sizing: border-box; padding: 32px; display: flex; flex-direction: column; gap: 24px; background: #ffffff; color: #111111; font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif">
<div style="display: flex; gap: 24px; align-items: flex-start">
<div style="flex: 0 0 auto; width: 240px; height: 240px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; background: #ffffff; border: 2px solid #111111; border-radius: 12px; box-shadow: 4px 4px 0 #111111">
<img src="${src}" alt="Mascotte, piste ${n} : ${name}" style="width: 208px; height: 208px; display: block">
</div>
<div style="display: flex; flex-direction: column; gap: 12px; min-width: 0">
<div style="display: flex; align-items: center; gap: 12px">
<span style="display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; box-sizing: border-box; border: 2px solid #111111; border-radius: 6px; background: #ffd43b; font-weight: 800; font-size: 16px">${n}</span>
<h2 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.01em">${name}</h2>
</div>
<p style="margin: 0; font-size: 15px; line-height: 1.5; color: #4a4a4a">${desc}</p>
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 16px">
${strip('#f1f1f1', '#111111', 'Fond clair : 96, 48, 32, 16 px', src)}
${strip('#202124', '#efefef', 'Barre d\'outils sombre : 96, 48, 32, 16 px', src)}
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${W},"height":${H}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
};
const boards = {}, order = [];
items.forEach((it, i) => {
  const path = `${it[0]}.dc.html`;
  boards[path] = { x: (i % 3) * (W + 80), y: Math.floor(i / 3) * (H + 120), w: W, h: H, title: `${it[1]} - ${it[2]}` };
  order.push(path);
  writeFileSync(`project/${path}`, board(it));
});
writeFileSync('project/canvas.json', JSON.stringify({
  v: 3, createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z') },
  title: 'You Have Been Stopped - pistes de mascotte', launch: { view: 'canvas' }, pages: [], boards, order,
  notes: { t: { x: 0, y: -300, text: 'Mascotte : 6 pistes', kind: 'title1', maxW: 3 * W + 160 } }, designSystems: [],
}, null, 1));
