import { readFileSync, writeFileSync } from 'node:fs';
const items = [
  ['Final1', 'Logo - la montre', 'a39711a78ba92b242c271d6454ca61be', '816656a30f0eb8b79aa2a304fb1f144a'],
  ['Final2', 'Tout va bien - il dort', '218992c75c4ac1fb0be5fcc84ae0a23c', '95b3869e80f1a6ebdedb745c2311a3ce'],
  ['Final3', 'Blocage - les mains', '80047626a6599c64ef398dbfeae1cd06', '2f60a3dd6071fd860f2856b7c2dad891'],
  ['Final4', 'Onboarding - le doigt en l\'air', 'b1985cf47dc822d8f5448381378d2705', '9d3e75da2698d1925f4f282c60c6d17a'],
];
const W = 1160, H = 560;
const col = (label, src, alt) => `<div style="display: flex; flex-direction: column; gap: 12px; flex: 1 1 0; min-width: 0">
<p style="margin: 0; font-size: 14px; font-weight: 700; color: #4a4a4a">${label}</p>
<div style="height: 440px; display: flex; align-items: center; justify-content: center; background: #f1f1f1; border: 2px solid #111111; border-radius: 12px">
<img src="/_blob/${src}" alt="${alt}" style="max-width: 500px; max-height: 410px; width: 100%; height: 100%; object-fit: contain; display: block">
</div>
</div>`;
const board = ([file, name, ref, mine]) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${name}</title>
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
<div style="width: ${W}px; height: ${H}px; box-sizing: border-box; padding: 32px; display: flex; gap: 32px; background: #ffffff; color: #111111; font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif">
${col('Ta référence', ref, `Référence : ${name}`)}
${col('Version SVG', mine, `Mascotte : ${name}`)}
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
const c = JSON.parse(readFileSync(process.argv[2], 'utf8'));
c.pages = [{ id: 'finale', name: 'Personnage final' }, ...c.pages.filter((p) => p.id !== 'finale')];
c.launch = { view: 'canvas', page: 'finale' };
items.forEach((it, i) => {
  const path = `${it[0]}.dc.html`;
  c.boards[path] = { x: (i % 2) * (W + 80), y: Math.floor(i / 2) * (H + 120), w: W, h: H, title: it[1], page: 'finale' };
  if (!c.order.includes(path)) c.order.push(path);
  writeFileSync(`project/${path}`, board(it));
});
c.notes.finale = { x: 0, y: -300, text: 'Personnage final : 4 poses', kind: 'title1', maxW: 2 * W + 80, page: 'finale' };
writeFileSync('project/canvas.json', JSON.stringify(c, null, 1));
