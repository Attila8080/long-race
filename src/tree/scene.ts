// The picture behind the start screen and the game: a snowy square at night with the great tree on the right. Attila's Leonardo
// pictures (art/T1_tree*) are used when they are there; without them this one is painted. Also the tree that the ten answers hang on.
import { sceneUrl, type StartScene } from '../party/start';
import { TUNES } from './sound';
import { rnd } from './rnd';
type G2 = CanvasRenderingContext2D;
export const BULBS = ['#ffd76a', '#ff5a4d', '#4fc3ff', '#ff8ad0', '#6fe08d', '#ffa53d', '#b79bff', '#ff5a4d', '#4fc3ff', '#6fe08d'];

export function star(g: G2, x: number, y: number, r: number, c: string) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
/** a fir tree: layers of drooping branches, lit from the left, with fairy lights on their tips */
export function fir(g: G2, x: number, top: number, h: number, w: number, seed = 1) {
  const R = rnd(seed), layers = 11; g.fillStyle = '#3b2417'; g.fillRect(x - w * 0.05, top + h * 0.93, w * 0.1, h * 0.1);
  for (let l = layers - 1; l >= 0; l--) {
    const y0 = top + (l / layers) * h * 0.86, y1 = y0 + h * 0.19, half = (w / 2) * (0.14 + 0.86 * ((l + 1) / layers)), n = 7 + l * 2;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * 2 - 1, tx = x + u * half * (0.94 + R() * 0.12), ty = y1 - Math.abs(u) * h * 0.035 + R() * h * 0.018 - pass * h * 0.03, bx = x + u * half * 0.25, lit = 0.5 - u * 0.35 + R() * 0.2;
      g.fillStyle = `rgb(${Math.round(8 + lit * 20)},${Math.round(34 + lit * 52 + pass * 10)},${Math.round(34 + lit * 22)})`; const bw = half / n * 2.1;
      g.beginPath(); g.moveTo(bx - bw * 0.5, y0); g.quadraticCurveTo(tx - bw * 0.8, ty - h * 0.05, tx, ty); g.quadraticCurveTo(tx + bw * 0.8, ty - h * 0.05, bx + bw * 0.5, y0); g.fill();
      if (pass && R() < 0.5) { g.fillStyle = 'rgba(255,190,90,.22)'; g.beginPath(); g.arc(tx, ty - 5, 9, 0, 7); g.fill(); g.fillStyle = '#ffe3a0'; g.beginPath(); g.arc(tx, ty - 5, 2.8, 0, 7); g.fill(); }
    }
  }
}
function glow(g: G2, x: number, y: number, r: number, c: string, a = 1) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
function paint(g: G2, tree = true) {
  const R = rnd(7), sky = g.createLinearGradient(0, 0, 0, 900); sky.addColorStop(0, '#07122e'); sky.addColorStop(0.55, '#15356b'); sky.addColorStop(1, '#4a6fa5'); g.fillStyle = sky; g.fillRect(0, 0, 1920, 1080);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,250,235,${0.25 + R() * 0.7})`; const s = R() < 0.08 ? 2.6 : 1.3; g.beginPath(); g.arc(R() * 1920, R() * 620, s, 0, 7); g.fill(); }
  // far hills, then two rows of houses
  g.fillStyle = '#2b4c80'; g.beginPath(); g.moveTo(0, 700); g.bezierCurveTo(400, 560, 700, 690, 1000, 620); g.bezierCurveTo(1300, 560, 1600, 660, 1920, 580); g.lineTo(1920, 1080); g.lineTo(0, 1080); g.fill();
  for (let row = 0; row < 2; row++) for (let x = -40; x < 1960;) {
    const w = 110 + R() * 90, h = 90 + R() * 90 + row * 30, base = 800 + row * 70, dark = row ? '#152547' : '#1f3764'; g.fillStyle = dark; g.fillRect(x, base - h, w, h + 40);
    g.fillStyle = '#dfeaf8'; g.beginPath(); g.moveTo(x - 10, base - h + 4); g.lineTo(x + w / 2, base - h - 52 - R() * 30); g.lineTo(x + w + 10, base - h + 4); g.fill(); g.fillStyle = dark; g.beginPath(); g.moveTo(x + 6, base - h + 5); g.lineTo(x + w / 2, base - h - 34); g.lineTo(x + w - 6, base - h + 5); g.fill();
    for (let k = 0; k < Math.floor(w / 46); k++) for (let j = 0; j < 2; j++) if (R() < 0.75) { const wx = x + 16 + k * 44, wy = base - h + 20 + j * 48; glow(g, wx + 10, wy + 14, 40, 'rgba(255,190,90,.5)', 0.6); g.fillStyle = '#ffcf7a'; g.fillRect(wx, wy, 20, 28); g.fillStyle = dark; g.fillRect(wx + 9, wy, 2, 28); g.fillRect(wx, wy + 13, 20, 2); }
    x += w + 8 + R() * 26;
  }
  const sn = g.createLinearGradient(0, 860, 0, 1080); sn.addColorStop(0, '#dce9fa'); sn.addColorStop(1, '#8fb0d8'); g.fillStyle = sn; g.beginPath(); g.moveTo(0, 890); g.bezierCurveTo(500, 840, 900, 930, 1300, 880); g.bezierCurveTo(1600, 850, 1800, 890, 1920, 870); g.lineTo(1920, 1080); g.lineTo(0, 1080); g.fill();
  if (!tree) return;
  glow(g, 1400, 520, 620, 'rgba(255,205,110,.55)'); g.fillStyle = 'rgba(30,60,110,.35)'; g.beginPath(); g.ellipse(1400, 1004, 330, 34, 0, 0, 7); g.fill(); fir(g, 1400, 130, 850, 640, 3);
  for (let i = 0; i < 90; i++) { const v = 0.08 + R() * 0.8, x = 1400 + (R() * 2 - 1) * 285 * v, y = 150 + v * 790; glow(g, x, y, 15, 'rgba(255,225,150,.9)', 0.8); }
  for (let i = 1; i < 10; i++) { const y = 190 + i * 80, x = 1400 + (i % 2 ? 1 : -1) * i * 20; glow(g, x, y, 80, BULBS[i], 0.6); ball(g, x, y, 24 + i, BULBS[i]); }
  glow(g, 1400, 118, 240, 'rgba(255,225,130,.95)'); star(g, 1400, 118, 66, '#ffe08a'); star(g, 1400, 118, 40, '#fff6d8');
}
/** a glass bauble; c = '' is one that isn't lit */
export function ball(g: G2, x: number, y: number, r: number, c: string) {
  g.fillStyle = c || '#24406a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r); q.addColorStop(0, `rgba(255,255,255,${c ? 0.85 : 0.35})`); q.addColorStop(0.35, 'rgba(255,255,255,.08)'); q.addColorStop(1, 'rgba(0,0,30,.45)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = '#e7c46a'; g.fillRect(x - r * 0.2, y - r * 1.2, r * 0.4, r * 0.28);
}
export const SCENE: StartScene = {
  art: 'T1_tree', paint, music: TUNES.theme, snow: true,
  how: [['Pick a climber', 'Your side sees a category and secretly votes for who climbs. Everyone else predicts how high they get.'], ['Fill the top ten', 'Five right answers score, and more score more. One slip is forgiven. The second loses the lot.'], ['Stop or climb on', 'From five up you can stop and keep your points. Before that, teammates can help, or overrule you.'], ['Reach for the star', 'The others poach what you missed. The final is one list, everyone in turn. Miss and you are out.']],
};
/** behind the game: the town square between lists, and the empty side of the town while a list is on. Dimmed, so words are easy to read */
const ROOMS = { wide: ['T1_tree_square', 0.6], board: ['T1_tree_town', 0.6] } as const;
const ready = new Map<string, HTMLCanvasElement>();
export function backdrop(k: keyof typeof ROOMS): HTMLCanvasElement {
  let c = ready.get(k); if (c) return c; c = document.createElement('canvas'); c.width = 1920; c.height = 1080; ready.set(k, c);
  const g = c.getContext('2d')!, [art, a] = ROOMS[k], dim = () => { g.fillStyle = `rgba(6,16,42,${a})`; g.fillRect(0, 0, 1920, 1080); };
  g.fillStyle = '#0a1a3a'; g.fillRect(0, 0, 1920, 1080);
  const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, 1920, 1080); dim(); }; im.src = sceneUrl({ ...SCENE, art, paint: h => paint(h, false) }); return c;
}
/** a Santa hat, for someone whose badge is a circle of radius r */
export function hat(g: G2, x: number, y: number, r: number, wobble = 0) {
  g.save(); g.translate(x, y - r * 0.72); g.rotate(-0.12 + wobble); g.fillStyle = '#e8321f'; g.beginPath(); g.moveTo(-r * 0.72, 0); g.quadraticCurveTo(-r * 0.4, -r * 0.95, r * 0.25, -r * 0.92); g.quadraticCurveTo(r * 0.85, -r * 0.85, r * 0.98, -r * 0.2); g.quadraticCurveTo(r * 0.72, -r * 0.5, r * 0.6, -r * 0.42); g.lineTo(r * 0.72, 0); g.fill();
  g.fillStyle = '#fff8ec'; g.beginPath(); g.arc(r * 0.98, -r * 0.16, r * 0.17, 0, 7); g.fill(); g.beginPath(); const n = 9; for (let i = 0; i < n; i++) { const a = -r * 0.76 + (i * r * 1.52) / (n - 1); g.moveTo(a + r * 0.15, 0); g.arc(a, Math.sin(i * 1.9) * r * 0.02, r * 0.15, 0, 7); } g.fill(); g.restore();
}
