// Mince Words' pictures: a bakery kitchen on Christmas Eve, painted here until Attila's own picture is in art/ as S3_mince.
// The start screen shows it as it is; behind the game it is dimmed so that the letters are easy to read.
import { rr, type G2 } from '../party/stage';
import { sceneUrl, type StartScene } from '../party/start';
import { TUNES } from './sound';
/** a mince pie with a pastry star. Also the game's money */
export function pie(g: G2, x: number, y: number, r: number) {
  g.save(); g.translate(x, y); const disc = (R: number, c: string, dy = 0) => { g.fillStyle = c; g.beginPath(); g.arc(0, dy, R, 0, 7); g.fill(); };
  disc(r, '#8a4b18', r * 0.12); g.fillStyle = '#e0a04a'; g.beginPath(); for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2, q = r * (0.96 + 0.05 * Math.cos(a * 16)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill();
  disc(r * 0.78, '#4a1717'); g.fillStyle = '#f0bd6c'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = r * (i % 2 ? 0.36 : 0.8); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill();
  if (r > 12) { g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * 0.09 * i * 0.6; g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, Math.max(1, r * 0.025), 0, 7); g.fill(); } } g.restore();
}
function paint(g: G2) {
  const lin = (y0: number, y1: number, ...c: string[]) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
  g.fillStyle = lin(0, 800, '#4c0f22', '#7a1c33'); g.fillRect(0, 0, 1920, 1080);
  g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 3; for (let y = 40; y < 800; y += 76) for (let x = -(y / 76 % 2 | 0) * 76; x < 1920; x += 152) { rr(g, x + 3, y, 146, 70, 6); g.stroke(); }
  // the window: a village asleep in the snow
  const X = 900, Y = 90, WW = 860, HH = 560; g.save(); rr(g, X, Y, WW, HH, 26); g.clip(); g.fillStyle = lin(Y, Y + HH, '#0c1a44', '#2b3f7e', '#7f86c0'); g.fillRect(X, Y, WW, HH);
  g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(X + 660, Y + 120, 52, 0, 7); g.fill(); const at = (i: number, k: number) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1; g.fillStyle = '#fff'; for (let i = 0; i < 130; i++) { g.globalAlpha = 0.35 + Math.abs(at(i, 3)) * 0.6; g.beginPath(); g.arc(X + Math.abs(at(i, 1)) * WW, Y + Math.abs(at(i, 2)) * HH, 1.5 + Math.abs(at(i, 4)) * 3.4, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = '#c3cdf0'; g.beginPath(); g.ellipse(X + 600, Y + 560, 560, 170, 0, 0, 7); g.fill();
  [[150, 380, 110], [300, 350, 130], [520, 372, 120], [690, 340, 100]].forEach(([hx, hy, w]) => { g.fillStyle = '#2a1c3c'; g.fillRect(X + hx, Y + hy, w, 130); g.fillStyle = '#eef2ff'; g.beginPath(); g.moveTo(X + hx - 16, Y + hy + 4); g.lineTo(X + hx + w / 2, Y + hy - 66); g.lineTo(X + hx + w + 16, Y + hy + 4); g.fill(); g.fillStyle = '#ffd36b'; g.fillRect(X + hx + 20, Y + hy + 32, 24, 30); g.fillRect(X + hx + w - 44, Y + hy + 32, 24, 30); });
  g.fillStyle = '#eef2ff'; g.beginPath(); g.ellipse(X + 260, Y + 590, 560, 130, 0, 0, 7); g.fill(); g.restore();
  g.strokeStyle = '#f3dfb8'; g.lineWidth = 26; rr(g, X, Y, WW, HH, 26); g.stroke(); g.lineWidth = 14; g.beginPath(); g.moveTo(X + WW / 2, Y); g.lineTo(X + WW / 2, Y + HH); g.moveTo(X, Y + HH / 2); g.lineTo(X + WW, Y + HH / 2); g.stroke();
  g.fillStyle = '#f3dfb8'; rr(g, X - 50, Y + HH + 6, WW + 100, 34, 10); g.fill();
  // fairy lights
  g.strokeStyle = '#1d3b28'; g.lineWidth = 5; for (let k = 0; k < 6; k++) { const x = k * 340 - 40; g.beginPath(); g.moveTo(x, 20); g.quadraticCurveTo(x + 170, 130, x + 340, 20); g.stroke(); for (let i = 1; i < 6; i++) { const t = i / 6, lx = x + 340 * t, ly = 20 * (1 - t) ** 2 + 260 * t * (1 - t) + 20 * t * t + 14, c = ['#ffd36b', '#ff6d5a', '#7fe08a', '#8fc3ff'][(i + k) % 4], q = g.createRadialGradient(lx, ly, 2, lx, ly, 44); q.addColorStop(0, c); q.addColorStop(1, 'rgba(255,200,100,0)'); g.globalAlpha = 0.5; g.fillStyle = q; g.fillRect(lx - 44, ly - 44, 88, 88); g.globalAlpha = 1; g.fillStyle = c; g.beginPath(); g.ellipse(lx, ly, 9, 13, 0, 0, 7); g.fill(); } }
  // the table, the letters and the pies
  g.fillStyle = lin(740, 1080, '#b06a34', '#6d3715'); g.fillRect(0, 740, 1920, 340); g.fillStyle = 'rgba(60,25,5,.25)'; for (let i = 0; i < 6; i++) g.fillRect(0, 790 + i * 52, 1920, 3); g.fillStyle = '#d58e4e'; g.fillRect(0, 740, 1920, 14);
  g.fillStyle = 'rgba(255,250,240,.35)'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(760 + Math.abs(at(i, 7)) * 1100, 800 + Math.abs(at(i, 8)) * 260, 1 + Math.abs(at(i, 9)) * 3, 0, 7); g.fill(); }
  'MINCE'.split('').forEach((c, i) => { g.save(); g.translate(880 + i * 186, 850 + (i % 2) * 14); g.rotate((i % 2 ? 1 : -1) * 0.05); tile(g, c, i === 1 ? '1' : i === 3 ? '0' : '2', -80, -80, 160); g.restore(); });
  [[830, 1000, 62], [985, 1015, 66], [1150, 1000, 62], [1310, 1018, 66], [1475, 1002, 62], [1640, 1016, 66], [1800, 1000, 62]].forEach(([x, y, r]) => pie(g, x, y, r));
}
export const TILE = { ink: '#2b0a12', cream: '#fdeecb', good: '#1c8a4a', gold: '#f7b93e', none: '#7d4250', slot: '#250610' };
/** one letter, iced: green square with holly = right place, gold round = somewhere else, dull = not in the word, cream = not marked yet */
export function tile(g: G2, c: string, m: string, x: number, y: number, s: number, squash = 1) {
  const h = Math.max(2, s * squash), yy = y + (s - h) / 2, r = Math.min(s * 0.18, h / 2);
  g.fillStyle = m === '2' ? '#0f5c30' : m === '1' ? TILE.slot : m === '0' ? '#5b2a37' : m === ' ' ? TILE.slot : '#c9a56a'; rr(g, x, yy, s, h, r); g.fill();
  if (m === '1') { g.fillStyle = TILE.gold; g.beginPath(); g.ellipse(x + s / 2, y + s / 2, s * 0.47, h * 0.47, 0, 0, 7); g.fill(); }
  else if (m !== ' ') { g.fillStyle = m === '2' ? TILE.good : m === '0' ? TILE.none : TILE.cream; rr(g, x, yy, s, h * 0.94, r); g.fill(); }
  if (squash < 0.5) return;
  if (m === '2') { g.fillStyle = '#ff5a4e'; [[0.83, 0.14], [0.9, 0.22], [0.8, 0.24]].forEach(([a, b]) => { g.beginPath(); g.arc(x + s * a, y + s * b, s * 0.05, 0, 7); g.fill(); }); }
  if (c) { g.fillStyle = m === '2' ? '#fff' : m === '0' ? '#f0cfc4' : TILE.ink; g.font = `${s * 0.68}px 'Lilita One', Impact, sans-serif`; g.textAlign = 'center'; g.fillText(c.toUpperCase(), x + s / 2, y + s * 0.73); }
}
export const SCENE: StartScene = {
  art: 'S3_mince', paint, music: TUNES.theme, snow: true,
  how: [['Guess the word', 'You get the first letter and five goes. Teammates take turns and can whisper ideas by phone.'], ['Read the icing', 'Green with holly: right place. Gold and round: in the word, wrong place. Dull: not in it.'], ['Steal and buzz', 'Five misses and the other side can steal. Then buzz in on the long puzzle word.'], ['The final', 'Everyone alone, against the clock. Keep your pies, or secretly risk them on one last word.']],
};
let back: HTMLCanvasElement | null = null;
/** the kitchen, out of focus and dimmed, for behind the game */
export function backdrop(): HTMLCanvasElement {
  if (back) return back; const c = (back = document.createElement('canvas')); c.width = 1920; c.height = 1080; const g = c.getContext('2d')!; g.fillStyle = '#3a0b19'; g.fillRect(0, 0, 1920, 1080);
  const im = new Image(); im.onload = () => { const s = document.createElement('canvas'); s.width = 60; s.height = 34; s.getContext('2d')!.drawImage(im, 0, 0, 60, 34); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, 1920, 1080); g.fillStyle = 'rgba(48,8,20,.72)'; g.fillRect(0, 0, 1920, 1080); }; im.src = sceneUrl(SCENE); return c;
}
