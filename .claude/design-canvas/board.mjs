import { writeFileSync } from 'node:fs';
export const W = 640, H = 560;
const sizes = [96, 48, 32, 16];
const strip = (bg, ink, label, src) => `<div style="display: flex; flex-direction: column; gap: 8px; flex: 1 1 0; min-width: 0">
<p style="margin: 0; font-size: 13px; font-weight: 600; color: #4a4a4a">${label}</p>
<div style="display: flex; align-items: flex-end; gap: 20px; padding: 16px; background: ${bg}; border: 2px solid #111111; border-radius: 8px">
${sizes.map((s) => `<img src="${src}" alt="" style="width: ${s}px; height: ${s}px; display: block; object-fit: contain">`).join('\n')}
</div>
</div>`;
export const board = ([file, n, name, id, desc]) => {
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
<img src="${src}" alt="Mascotte, piste ${n} : ${name}" style="width: 208px; height: 208px; display: block; object-fit: contain">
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
