// Thin Ice's pictures: Attila's frozen lake at night, three ways. S5_thinice is the start screen, _shore stands behind the words between
// crossings and _last behind the last one. Without the files a plain one is painted. The lake the game is played on is always painted.
import { W, H, type G2 } from '../party/stage';
import { sceneUrl, type StartScene } from '../party/start';
import { TUNES } from './sound';
/** a steady "random" number for drawing, 0 to 1 */
export const rnd = (i: number, k = 0) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
const lin = (g: G2, y0: number, y1: number, ...c: string[]) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };

/** curtains of light: many thin strips, each fading upwards, along a wandering line */
function aurora(g: G2, y: number, tall: number, seed: number, rgb: string, from = 0, to = W, a = 0.5) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let x = from; x < to; x += 6) {
    const t = x / W, base = y + Math.sin(t * 5 + seed) * 46 + Math.sin(t * 13 + seed * 2) * 16, h = tall * (0.55 + 0.45 * Math.sin(t * 21 + seed * 3) * Math.sin(t * 7 + seed)), fade = Math.min(1, (x - from) / 260, (to - x) / 260), s = a * fade * (0.35 + 0.65 * Math.abs(Math.sin(t * 34 + seed) * Math.sin(t * 9 + seed * 1.7)));
    const q = g.createLinearGradient(0, base - h, 0, base + 26); q.addColorStop(0, `rgba(${rgb},0)`); q.addColorStop(0.75, `rgba(${rgb},${s * 0.55})`); q.addColorStop(0.95, `rgba(${rgb},${s})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x, base - h, 7, h + 26);
  } g.restore();
}
function stars(g: G2, n: number, h: number) { g.fillStyle = '#fff'; for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + rnd(i, 3) * 0.75; g.beginPath(); g.arc(rnd(i, 1) * W, rnd(i, 2) * h, 0.7 + rnd(i, 4) * rnd(i, 5) * 2.4, 0, 7); g.fill(); } g.globalAlpha = 1; }
function hills(g: G2, y: number, tall: number, seed: number, c: string) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 24) g.lineTo(x, y - tall * (0.5 + 0.3 * Math.sin(x / 210 + seed) + 0.16 * Math.sin(x / 71 + seed * 2) + 0.06 * Math.sin(x / 19 + seed))); g.lineTo(W, H); g.fill(); }
function pine(g: G2, x: number, y: number, s: number, c: string, snow = true) {
  for (let i = 0; i < 4; i++) { const w = s * (0.18 + i * 0.09), yy = y - s * (0.86 - i * 0.24); g.fillStyle = c; g.beginPath(); g.moveTo(x, yy - s * 0.2); g.lineTo(x + w, yy + s * 0.16); g.lineTo(x - w, yy + s * 0.16); g.fill(); if (snow) { g.fillStyle = 'rgba(222,240,255,.75)'; g.beginPath(); g.moveTo(x, yy - s * 0.2); g.lineTo(x - w * 0.72, yy + s * 0.07); g.lineTo(x - w * 0.2, yy + s * 0.01); g.lineTo(x + w * 0.1, yy + s * 0.06); g.fill(); } }
}
function glow(g: G2, x: number, y: number, r: number, rgb: string, a: number) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
function cabin(g: G2, x: number, y: number, s: number) {
  glow(g, x, y - s * 0.3, s * 2.6, '255,176,72', 0.5); g.fillStyle = '#3a2014'; g.fillRect(x - s * 0.6, y - s * 0.55, s * 1.2, s * 0.58); g.strokeStyle = '#22110a'; g.lineWidth = Math.max(1, s * 0.02); for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x - s * 0.6, y - s * 0.55 + i * s * 0.1); g.lineTo(x + s * 0.6, y - s * 0.55 + i * s * 0.1); g.stroke(); }
  g.fillStyle = '#5b3420'; g.fillRect(x + s * 0.28, y - s * 1.16, s * 0.16, s * 0.4); g.fillStyle = '#eaf5ff'; g.beginPath(); g.moveTo(x - s * 0.8, y - s * 0.5); g.lineTo(x, y - s * 1.1); g.lineTo(x + s * 0.8, y - s * 0.5); g.lineTo(x + s * 0.68, y - s * 0.44); g.lineTo(x, y - s * 0.94); g.lineTo(x - s * 0.68, y - s * 0.44); g.fill(); g.fillRect(x + s * 0.26, y - s * 1.2, s * 0.2, s * 0.07);
  g.fillStyle = '#3a2014'; g.beginPath(); g.moveTo(x - s * 0.62, y - s * 0.5); g.lineTo(x, y - s * 0.94); g.lineTo(x + s * 0.62, y - s * 0.5); g.fill();
  g.fillStyle = '#ffc861'; [[-0.44, -0.4, 0.24, 0.22], [0.2, -0.4, 0.24, 0.22], [-0.09, -0.74, 0.18, 0.14]].forEach(([a, b, w, h]) => { g.fillRect(x + a * s, y + b * s, w * s, h * s); g.fillStyle = '#3a2014'; g.fillRect(x + (a + w / 2) * s - s * 0.01, y + b * s, s * 0.02, h * s); g.fillStyle = '#ffc861'; }); g.fillStyle = '#ffe2a0'; g.fillRect(x - s * 0.1, y - s * 0.38, s * 0.2, s * 0.4);
  g.fillStyle = 'rgba(210,225,240,.13)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(x + s * (0.36 + i * 0.07 + Math.sin(i) * 0.05), y - s * (1.3 + i * 0.16), s * (0.07 + i * 0.022), 0, 7); g.fill(); }
}
/** one slab of ice, lying flat: its outline as points round the middle */
export function outline(seed: number, w: number, h: number): [number, number][] {
  return Array.from({ length: 13 }, (_, k) => { const a = (k / 13) * Math.PI * 2 + rnd(seed, k) * 0.22, c = Math.cos(a), s = Math.sin(a), r = 0.94 + rnd(seed, k + 40) * 0.09, q = Math.pow(Math.pow(Math.abs(c), 3.4) + Math.pow(Math.abs(s), 3.4), -1 / 3.4); return [c * q * r * w * 0.5, s * q * r * h * 0.5]; });
}
export function trace(g: G2, p: [number, number][], dx = 0, dy = 0, k = 1) { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * k + dx, y * k + dy) : g.moveTo(x * k + dx, y * k + dy))); g.closePath(); }
/** a crack wandering out from the middle, as far as grow (0 to 1) */
export function crack(g: G2, seed: number, w: number, h: number, grow: number) {
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + rnd(seed, i + 70) * 0.7; let x = 0, y = 0; g.moveTo(0, 0); for (let j = 1; j <= 5 && j <= grow * 5 + 0.99; j++) { const d = Math.min(j, grow * 5) / 5, b = a + (rnd(seed + i, j) - 0.5) * 0.7; x = Math.cos(b) * d * w * 0.46; y = Math.sin(b) * d * h * 0.46; g.lineTo(x, y); if (j === 3) { g.lineTo(x + Math.cos(b + 1) * w * 0.09, y + Math.sin(b + 1) * h * 0.12); g.moveTo(x, y); } } } g.stroke();
}

function paint(g: G2) {
  g.fillStyle = lin(g, 0, 640, '#030b1f', '#0a2446', '#1a4a68'); g.fillRect(0, 0, W, H); stars(g, 420, 600);
  aurora(g, 380, 330, 1.2, '70,255,190', -60, 1900, 0.5); aurora(g, 280, 250, 3.9, '90,170,255', 200, W + 80, 0.32); aurora(g, 450, 220, 5.6, '190,110,255', -80, 1300, 0.26);
  hills(g, 640, 190, 0.6, '#0f3048'); hills(g, 660, 110, 2.4, '#0a2438'); for (let i = 0; i < 46; i++) pine(g, rnd(i, 11) * W, 655 + rnd(i, 12) * 16, 50 + rnd(i, 13) * 74, i % 3 ? '#0a2b34' : '#0d3640');
  g.fillStyle = lin(g, 640, H, '#1d5a70', '#0c3450', '#04142a'); g.fillRect(0, 650, W, H - 650); cabin(g, 1560, 690, 170);
}
export const SCENE: StartScene = {
  art: 'S5_thinice', paint, music: TUNES.theme, snow: true,
  how: [['Cross the lake', 'Every floe has something written on it. If it\'s true, it holds. If it\'s a lie, it cracks.'], ['Call it from the shore', 'Everyone else secretly says "holds" or "cracks" at every step, and scores for being right.'], ['Get help', 'Ask the shore once a crossing. Send your side\'s one rescue sleigh to bring someone home with half the pot.'], ['The last crossing', 'Everybody at once. Three floes a row, and only one is true.']],
};

const ready = new Map<string, HTMLCanvasElement>();
/** one of the pictures, made dim enough to write on */
export function backdrop(name: '' | '_shore' | '_last', dim: number): HTMLCanvasElement {
  const k = name + dim; let c = ready.get(k); if (c) return c; c = document.createElement('canvas'); c.width = W; c.height = H; ready.set(k, c); const g = c.getContext('2d')!; g.fillStyle = '#06182c'; g.fillRect(0, 0, W, H);
  const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, W, H); g.fillStyle = `rgba(4,16,34,${dim})`; g.fillRect(0, 0, W, H); }; im.src = sceneUrl({ ...SCENE, art: SCENE.art + name }); return c;
}

let lake: HTMLCanvasElement | null = null;
/** what the game is played on: sky along the top, black water, and the two shores. Painted once */
export function water(): HTMLCanvasElement {
  if (lake) return lake; const c = (lake = document.createElement('canvas')); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = lin(g, 0, 150, '#040d22', '#12405a'); g.fillRect(0, 0, W, 170); stars(g, 150, 110); aurora(g, 118, 130, 2.2, '70,255,190', -40, W + 40, 0.42); aurora(g, 100, 100, 5, '140,120,255', 500, W + 40, 0.3); hills(g, 146, 34, 1.4, '#0a2a3c');
  g.fillStyle = lin(g, 140, H, '#0f4a60', '#0a3049', '#061c33', '#04122a'); g.fillRect(0, 142, W, H - 142);
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${i % 4 ? '80,235,195' : '130,140,255'},${0.02 + rnd(i, 23) * 0.05})`; g.beginPath(); g.ellipse(rnd(i, 24) * W, 150 + rnd(i, 21) * 930, 50 + rnd(i, 22) * 230, 2 + rnd(i, 25) * 4, 0, 0, 7); g.fill(); } g.restore();
  glow(g, W, 500, 620, '255,170,70', 0.3);
  // the shores: snow banks with an uneven edge
  [0, 1].forEach(n => { const X = (x: number) => (n ? W - x : x); g.fillStyle = '#3f7c96'; [10, 0].forEach(d => { g.beginPath(); g.moveTo(X(0), 136); for (let y = 136; y <= H; y += 18) g.lineTo(X(92 + d + Math.sin(y / 60 + n * 2) * 16 + Math.sin(y / 23 + n) * 7), y); g.lineTo(X(0), H); g.fill(); const q = g.createLinearGradient(X(0), 0, X(120), 0); q.addColorStop(0, n ? '#ffe9c4' : '#b9d9ec'); q.addColorStop(1, '#eff8ff'); g.fillStyle = q; }); for (let i = 0; i < 6; i++) pine(g, X(18 + rnd(i, n + 31) * 44), 250 + i * 118, 92 + rnd(i, n + 33) * 40, '#11474c'); });
  cabin(g, W - 54, 560, 76);
  // the real sky, once it has arrived: just the strip above the mountains
  const im = new Image(); im.onload = () => { g.save(); g.beginPath(); g.rect(0, 0, W, 142); g.clip(); g.drawImage(im, 0, -376, W, H); const q = g.createLinearGradient(0, 0, 0, 142); q.addColorStop(0, 'rgba(4,14,32,.72)'); q.addColorStop(1, 'rgba(4,14,32,.25)'); g.fillStyle = q; g.fillRect(0, 0, W, 142); g.restore(); }; im.src = sceneUrl({ ...SCENE, art: SCENE.art + '_shore' });
  return c;
}
