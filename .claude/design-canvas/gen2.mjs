import { readFileSync, writeFileSync } from 'node:fs';
import { board, W, H } from './board.mjs';
const items = [
  ['AgentRef', 'R', 'Ta référence', '822c0081df03d06c02f6fe72b77dcb81', 'L\'image générée : chauve, lunettes rondes noires, sourire en coin, deux mains levées. Le personnage marche très bien. En petit, les doigts deviennent une bouillie : il faut simplifier pour l\'icône.'],
  ['Agent1', '1', 'Deux mains', '6168d5ac0ac3bd1ade05beb2abf15049', 'La plus proche de ta référence, redessinée en aplats avec contours épais. Les mains encadrent le visage : parfait en grand, trop chargé en 16 px.'],
  ['Agent2', '2', 'Une main', '2c04a7e1106b47114d7a905c08d3fa53', 'Une seule main levée : le visage respire et le geste STOP reste clair. Bon compromis pour l\'icône de l\'extension (48 et 128 px).'],
  ['Agent3', '3', 'Non non non', 'c5d4200c0057924a7f8b1ab8da740714', 'Le doigt qui fait non, avec les petits traits de mouvement : c\'est la blague du nom. Le doigt reste lisible jusqu\'à 32 px.'],
  ['Agent4', '4', 'Tête seule', 'bb0694d3a9ce1400be2e177caed2275a', 'Juste la tête, plus grosse, traits plus épais. La meilleure lisibilité en 16 et 32 px : candidat pour le favicon et l\'icône de barre d\'outils.'],
  ['Agent5', '5', 'Agent', 'ff64703d428c5e69b54d75ef6b6c61ae', 'Costume, cravate et oreillette : on assume le côté agent secret / garde du corps. Pas de geste, donc plutôt une variante d\'ambiance.'],
  ['Agent6', '6', 'Bloqué', 'd5ac18200277660f9dbb537e93048d9d', 'Illustration de l\'écran de blocage : il brandit le panneau STOP, on ne voit plus que ses lunettes. Sans fond carré, pour se poser sur la carte.'],
  ['Agent7', '7', 'Tout va bien', '7b6fefae24ae77b1cb13a13c18f74f3c', 'Illustration « tout va bien » : grand sourire, pouce levé, coche verte. Pour la popup ou les réglages quand rien n\'est bloqué.'],
];
const c = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const k of Object.keys(c.boards)) c.boards[k].page = 'police';
c.notes.t.page = 'police';
c.pages = [{ id: 'agent', name: 'Piste agent' }, { id: 'police', name: 'Pistes policier' }];
c.launch = { view: 'canvas', page: 'agent' };
items.forEach((it, i) => {
  const path = `${it[0]}.dc.html`;
  c.boards[path] = { x: (i % 4) * (W + 80), y: Math.floor(i / 4) * (H + 120), w: W, h: H, title: `${it[1]} - ${it[2]}`, page: 'agent' };
  c.order.push(path);
  writeFileSync(`project/${path}`, board(it));
});
c.notes.agent = { x: 0, y: -300, text: 'Piste agent : variantes', kind: 'title1', maxW: 4 * W + 240, page: 'agent' };
writeFileSync('project/canvas.json', JSON.stringify(c, null, 1));
