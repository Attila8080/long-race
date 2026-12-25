// Stocking Fillers' pictures: stockings on the mantelpiece in a cream room, all drawn here. The start screen's picture is
// replaced by art/S7_stocking.jpg when that file exists.
import { rr, type G2 } from '../party/stage';
import { ART, sceneUrl, type StartScene } from '../party/start';
import { TUNES } from './sound';
export const C = { wall: '#f1dfba', stripe: '#ead3a6', ink: '#17352a', green: '#1f5a43', deep: '#143c2d', paper: '#fffaf0', orange: '#ef7d1a', wood: '#7b4524', woodHi: '#a7663a', dim: '#5d6f58', win: '#1f8a4c' };
export const DISP = "'DynaPuff', 'Fredoka', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
/** a satsuma: the game's money */
export function satsuma(g: G2, x: number, y: number, r: number) {
  g.save(); const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); q.addColorStop(0, '#ffc06a'); q.addColorStop(0.5, '#ff9226'); q.addColorStop(1, '#d9620c'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, r, r * 0.92, 0, 0, 7); g.fill();
  g.fillStyle = '#2c7a45'; g.beginPath(); g.ellipse(x + r * 0.34, y - r * 0.92, r * 0.42, r * 0.17, -0.5, 0, 7); g.fill(); g.fillStyle = '#5b3a1c'; g.beginPath(); g.arc(x, y - r * 0.84, r * 0.1, 0, 7); g.fill(); g.restore();
}
const leg = (g: G2) => { g.beginPath(); g.moveTo(8, 40); g.lineTo(104, 40); g.lineTo(106, 158); g.quadraticCurveTo(108, 186, 142, 198); g.bezierCurveTo(190, 214, 184, 288, 132, 288); g.lineTo(62, 288); g.bezierCurveTo(10, 288, 2, 240, 5, 196); g.closePath(); };
const made = new Map<string, HTMLCanvasElement>();
/** one knitted stocking, in a player's colour with their own pattern. 190 x 300 at scale 1, hung from its top left. Drawn once, then copied */
export function stocking(g: G2, x: number, y: number, s: number, colour: string, pattern: number) {
  const key = [s.toFixed(2), colour, pattern % 4].join(); let c = made.get(key);
  if (!c) {
    if (made.size > 60) made.clear(); c = document.createElement('canvas'); c.width = Math.ceil(196 * s); c.height = Math.ceil(300 * s); const q = c.getContext('2d')!; q.scale(s, s);
    q.save(); leg(q); q.clip(); q.fillStyle = colour; q.fillRect(0, 0, 200, 300); q.fillStyle = q.strokeStyle = 'rgba(255,255,255,.62)';
    switch (pattern % 4) {
      case 0: for (let i = 0; i < 6; i++) q.fillRect(0, 66 + i * 40, 200, 15); break;
      case 1: for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) { q.beginPath(); q.arc(20 + k * 34 + (i % 2) * 17, 66 + i * 26, 6.5, 0, 7); q.fill(); } break;
      case 2: q.lineWidth = 8; for (let i = 0; i < 7; i++) { q.beginPath(); for (let k = 0; k < 12; k++) q.lineTo(k * 18 - 4, 66 + i * 36 + (k % 2) * 16); q.stroke(); } break;
      default: for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { const a = 26 + k * 44 + (i % 2) * 22, b = 76 + i * 46; q.beginPath(); q.moveTo(a, b - 15); q.lineTo(a + 11, b); q.lineTo(a, b + 15); q.lineTo(a - 11, b); q.fill(); }
    }
    q.fillStyle = 'rgba(255,250,240,.96)'; q.beginPath(); q.arc(12, 280, 46, 0, 7); q.fill(); q.beginPath(); q.arc(182, 252, 44, 0, 7); q.fill();
    // the knit, and a shaded edge
    q.strokeStyle = 'rgba(0,0,0,.09)'; q.lineWidth = 2; for (let k = 0; k < 22; k++) { q.beginPath(); for (let i = 0; i < 26; i++) q.lineTo(k * 9 + (i % 2) * 4.5, 40 + i * 10); q.stroke(); }
    const sh = q.createLinearGradient(0, 0, 190, 0); sh.addColorStop(0, 'rgba(0,0,0,.2)'); sh.addColorStop(0.2, 'rgba(0,0,0,0)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.18)'); q.fillStyle = sh; q.fillRect(0, 0, 200, 300); q.restore();
    // the fluffy cuff
    q.fillStyle = '#fffaf0'; rr(q, 1, 2, 110, 50, 16); q.fill(); for (let i = 0; i < 8; i++) { q.beginPath(); q.arc(9 + i * 13.5, 51, 8.5, 0, 7); q.fill(); } made.set(key, c);
  }
  g.drawImage(c, x, y);
}
const pics = new Map<string, HTMLCanvasElement>();
export function emoji(g: G2, e: string, x: number, y: number, s: number) { let c = pics.get(e); if (!c) { c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d')!; q.font = '96px sans-serif'; q.textAlign = 'center'; q.fillText(e, 64, 98); pics.set(e, c); } g.drawImage(c, x - s / 2, y - s / 2, s, s); }
export const GOODIES = ['🦆', '🍌', '🎺', '🧸', '🐟', '🪀', '🥕', '🎁'];
export const COLOURS = ['#e2483d', '#2f8fd8', '#f2a51e', '#e56aa6', '#5aa83a', '#8b62cf', '#ea6f1f', '#1fa39a'];
const noise = (i: number, k: number) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
function wall(g: G2, h: number) { g.fillStyle = C.wall; g.fillRect(0, 0, 1920, h); g.fillStyle = C.stripe; for (let x = 0; x < 1920; x += 96) g.fillRect(x, 0, 48, h); g.fillStyle = 'rgba(160,110,50,.2)'; for (let y = 0, r = 0; y < h; y += 92, r++) for (let x = 24 + (r % 2) * 96; x < 1920; x += 192) { g.save(); g.translate(x, y + 40); for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.fillRect(-11, -1.5, 22, 3); } g.restore(); } }
function garland(g: G2, x0: number, x1: number, y: number) {
  for (let i = 0; i < (x1 - x0) / 5; i++) { const x = x0 + noise(i, 1) * (x1 - x0), a = noise(i, 2) * Math.PI, l = 18 + noise(i, 3) * 20, b = y + Math.sin((x - x0) / 92) * 5; g.strokeStyle = ['#1c5a34', '#2b7a45', '#174a2c', '#3a8d52'][i % 4]; g.lineWidth = 5; g.beginPath(); g.moveTo(x, b); g.lineTo(x + Math.cos(a) * l, b + Math.sin(a) * l * 0.8 - 6); g.stroke(); }
  for (let x = x0 + 40, i = 0; x < x1; x += 78, i++) { const c = ['#ffd257', '#ff6b57', '#7fe0a0', '#8cc6ff'][i % 4], b = y + 6 + (i % 2) * 10, q = g.createRadialGradient(x, b, 1, x, b, 30); q.addColorStop(0, c); q.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = q; g.fillRect(x - 30, b - 30, 60, 60); g.fillStyle = c; g.beginPath(); g.arc(x, b, 8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 2, b - 3, 2.5, 0, 7); g.fill(); }
}
export const SHELF = 500;
/** Attila's cottage fireplace over the drawn wall, once it has loaded: zoom times its own size with this point of it at the top left. Everything
 *  above the shelf is washed with cream, because the words there are dark */
function photo(c: HTMLCanvasElement, zoom: number, px: number, py: number, shelf: number) {
  if (!ART.some(a => a.split('.')[0] === 'S7_stocking_room')) return; const g = c.getContext('2d')!, im = new Image();
  im.onload = () => { g.drawImage(im, -px * zoom, -py * zoom, 1920 * zoom, 1080 * zoom); const q = g.createLinearGradient(0, shelf - 90, 0, shelf - 10); q.addColorStop(0, 'rgba(252,236,203,.7)'); q.addColorStop(1, 'rgba(255,226,170,0)'); g.fillStyle = q; g.fillRect(0, 0, 1920, shelf); };
  im.src = sceneUrl({ ...SCENE, art: 'S7_stocking_room' });
}
let back: HTMLCanvasElement | null = null;
/** behind the game: the mantelpiece, with the wall above it and dark green panels below for the stockings to hang against */
export function backdrop() {
  if (back) return back; const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d')!; wall(g, SHELF);
  g.fillStyle = C.green; g.fillRect(0, SHELF, 1920, 580); g.strokeStyle = C.deep; g.lineWidth = 6; for (let i = 0; i < 6; i++) { rr(g, 18 + i * 318, SHELF + 62, 294, 480, 14); g.stroke(); }
  const sh = g.createLinearGradient(0, SHELF + 26, 0, SHELF + 120); sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, SHELF + 26, 1920, 100);
  g.fillStyle = C.wood; g.fillRect(0, SHELF - 6, 1920, 36); g.fillStyle = C.woodHi; g.fillRect(0, SHELF - 14, 1920, 12); garland(g, 0, 1920, SHELF - 6); photo(c, 1.5, 325, 212, SHELF); back = c; return c;
}
let plainWall: HTMLCanvasElement | null = null;
/** the wall alone, for titles and lists */
export function room() { if (plainWall) return plainWall; const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d')!; wall(g, 1080); garland(g, 0, 1920, 6); photo(c, 1, 0, 0, 540); plainWall = c; return c; }

/** the start screen's picture: a grand fireplace with badly packed stockings */
function paint(g: G2) {
  wall(g, 1080); g.fillStyle = '#a5683c'; g.fillRect(0, 930, 1920, 150); g.fillStyle = 'rgba(60,25,5,.3)'; for (let i = 0; i < 4; i++) g.fillRect(0, 930 + i * 40, 1920, 4);
  const X = 830, WW = 1010; g.fillStyle = C.green; g.fillRect(X, 420, WW, 540); g.fillStyle = C.deep; g.fillRect(X + 30, 470, WW - 60, 490);
  g.fillStyle = '#2a1510'; rr(g, X + 220, 640, WW - 440, 330, 60); g.fill(); const f = g.createRadialGradient(X + WW / 2, 930, 10, X + WW / 2, 900, 330); f.addColorStop(0, '#fff0a8'); f.addColorStop(0.25, '#ffb03a'); f.addColorStop(0.6, 'rgba(232,82,20,.75)'); f.addColorStop(1, 'rgba(120,20,5,0)'); g.save(); rr(g, X + 220, 640, WW - 440, 320, 60); g.clip(); g.fillStyle = f; g.fillRect(X, 500, WW, 480);
  ['#ff7a1c', '#ffb52e', '#fff0a0'].forEach((c, k) => { g.fillStyle = c; for (let i = 0; i < 5 - k; i++) { const x = X + WW / 2 - (4 - k) * 42 + i * 84, h = 190 - k * 55 + noise(i, k) * 50; g.beginPath(); g.moveTo(x - 46 + k * 10, 950); g.quadraticCurveTo(x - 40, 950 - h * 0.5, x + 8, 950 - h); g.quadraticCurveTo(x + 44, 950 - h * 0.45, x + 46 - k * 10, 950); g.fill(); } }); g.restore();
  g.fillStyle = '#4a2a17'; g.save(); g.translate(X + WW / 2, 948); [-0.12, 0.12].forEach(a => { g.save(); g.rotate(a); rr(g, -170, -18, 340, 34, 16); g.fill(); g.restore(); }); g.restore();
  g.fillStyle = C.wood; g.fillRect(X - 50, 392, WW + 100, 44); g.fillStyle = C.woodHi; g.fillRect(X - 50, 382, WW + 100, 14);
  // on the shelf: candles, a clock and a bowl of satsumas
  [[X + 40, 120], [X + 100, 86], [X + WW - 40, 110]].forEach(([x, h]) => { g.fillStyle = '#fffaf0'; rr(g, x - 17, 384 - h, 34, h, 6); g.fill(); const q = g.createRadialGradient(x, 366 - h, 2, x, 366 - h, 70); q.addColorStop(0, 'rgba(255,210,90,.9)'); q.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = q; g.fillRect(x - 70, 296 - h, 140, 140); g.fillStyle = '#ffb52e'; g.beginPath(); g.ellipse(x, 366 - h, 8, 18, 0, 0, 7); g.fill(); });
  g.fillStyle = C.wood; g.beginPath(); g.arc(X + WW / 2, 300, 92, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(X + WW / 2, 300, 72, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(X + WW / 2 - 6, 246); g.lineTo(X + WW / 2, 300); g.lineTo(X + WW / 2 - 20, 262); g.stroke(); g.lineCap = 'butt';
  [[-60, 0], [0, 0], [60, 0], [-30, -48], [30, -48], [0, -94]].forEach(([a, b]) => satsuma(g, X + 790 + a, 346 + b, 36)); garland(g, X - 46, X + WW + 46, 398);
  const stuff = [['🦆', '🎁'], ['🍌', '🧸'], ['🎺', '🍬'], ['🐟', '🥕'], ['🪀', '🦆']];
  stuff.forEach((l, i) => { const x = X + 8 + i * 202, y = 424 + (i % 2) * 14; l.forEach((e, k) => { g.save(); g.translate(x + 44 + k * 58, y - 26 - k * 12); g.rotate(k ? 0.35 : -0.25); emoji(g, e, 0, 0, 110); g.restore(); }); stocking(g, x, y, 1.12, COLOURS[[0, 2, 1, 4, 3][i]], i); });
}
export const SCENE: StartScene = {
  art: 'S7_stocking', paint, music: TUNES.theme, snow: false,
  how: [['Fill in the blank', 'Everyone writes a secret answer on their phone. Sensible or daft, it’s up to you.'], ['Match the big chair', 'Say what the player in the big chair says, and you both get satsumas. In teams, the other side can pinch them.'], ['Or make us laugh', 'Give a chuckle to the funniest answer. In the daft rounds, laughs are all that count.'], ['Double up', 'At the end, secretly pick one person and try to say the same thing.']],
};
