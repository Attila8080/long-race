// Window Shoppers' pictures: Attila's toy shop at dusk (art/S7_shoppers) for the start screen, and the inside of the
// shop window that every round is played in, which borrows the same picture's lamplight. Without the picture, plain colours do.
import { rr, type G2 } from '../party/stage';
import { sceneUrl, type StartScene } from '../party/start';
import { TUNES } from './sound';

export const C = { night: '#101c3e', dark: '#0a1229', wood: '#16223a', cream: '#fff4dc', ink: '#241434', gold: '#ffc65a', red: '#c9283a', redDk: '#8c1626', dim: '#c5cbe6', good: '#2f9e62', panel: '#1a2a55' };
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const down = (g: G2, y0: number, y1: number, ...c: string[]) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
function glow(g: G2, x: number, y: number, r: number, c: string, a: number) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
const dot = (g: G2, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

/** a striped awning with a scalloped, snow-dusted edge */
export function awning(g: G2, x: number, y: number, w: number, h: number, n: number) {
  const s = w / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? C.cream : C.red; g.fillRect(x + i * s, y, s + 1, h); g.beginPath(); g.arc(x + (i + 0.5) * s, y + h, s / 2, 0, Math.PI); g.fill(); }
  g.fillStyle = down(g, y, y + h + s / 2, 'rgba(0,0,0,0)', 'rgba(20,0,20,.34)'); g.fillRect(x, y, w, h);
}
/** a present, tied with a bow */
export function present(g: G2, x: number, y: number, w: number, h: number, c: string, r: string) {
  g.fillStyle = c; rr(g, x, y - h, w, h, w * 0.04); g.fill(); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + w * 0.7, y - h, w * 0.3, h); g.fillStyle = r; g.fillRect(x + w * 0.42, y - h, w * 0.16, h); g.fillRect(x, y - h * 0.62, w, h * 0.13);
  g.strokeStyle = r; g.lineWidth = w * 0.07; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + w / 2 + d * w * 0.14, y - h - w * 0.07, w * 0.14, w * 0.075, d * -0.5, 0, 7); g.stroke(); }
}
/** a gold swing tag. The words go on by the caller */
export function tag(g: G2, x: number, y: number, w: number, h: number, c = C.gold, tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(tilt); g.fillStyle = 'rgba(0,0,0,.25)'; shape(g, -w / 2 + 5, -h / 2 + 7, w, h); g.fill(); g.fillStyle = c; shape(g, -w / 2, -h / 2, w, h); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; shape(g, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16); g.stroke(); dot(g, -w / 2 + h * 0.27, 0, Math.min(9, h * 0.1), C.ink); g.restore();
}
function shape(g: G2, x: number, y: number, w: number, h: number) { const n = h * 0.3; g.beginPath(); g.moveTo(x + n, y); g.lineTo(x + w - 10, y); g.quadraticCurveTo(x + w, y, x + w, y + 10); g.lineTo(x + w, y + h - 10); g.quadraticCurveTo(x + w, y + h, x + w - 10, y + h); g.lineTo(x + n, y + h); g.lineTo(x, y + h - n); g.lineTo(x, y + n); g.closePath(); }
function paint(g: G2) { g.fillStyle = down(g, 0, 1080, '#0f2a44', '#24506b', '#8fa9c4'); g.fillRect(0, 0, 1920, 1080); g.fillStyle = down(g, 0, 1080, '#7a3318', '#e0913f'); g.fillRect(900, 60, 940, 880); awning(g, 860, 40, 1020, 80, 15); [C.red, '#3a62b5', '#2f7d5b', '#8c4fa3'].forEach((c, i) => present(g, 960 + i * 200, 900, 170, 150 + (i % 2) * 70, c, C.cream)); }
export const SCENE: StartScene = {
  art: 'S7_shoppers', paint, music: TUNES.theme, snow: true,
  how: [['Bid in secret', 'Something appears in the window. Type your price. The closest bid without going over wins.'], ['Play for double', 'The winner picks the next game. Everyone plays it on their phones, and the winner scores double.'], ['Spin the wheel', 'Get as near £1 as you dare. The best spin earns a secret tip for the end.'], ['The grand windows', 'Bid on the first window, or pass and take the second, sight unseen.']],
};

/** where things stand in the picture behind the game */
export const WIN = { x: 48, y: 118, w: 1824, h: 690, floor: 716 };
let back: HTMLCanvasElement | null = null;
/** the shop window from the pavement: awning on top, warm inside, snow below for the players to stand on */
export function backdrop(): HTMLCanvasElement {
  if (back) return back; back = document.createElement('canvas'); back.width = 1920; back.height = 1080; inside(back.getContext('2d')!);
  const im = new Image(); im.onload = () => inside(back!.getContext('2d')!, im); im.src = sceneUrl(SCENE); return back;
}
function inside(g: G2, im?: HTMLImageElement) {
  const d = dice(5), { x, y, w, h, floor } = WIN;
  g.fillStyle = C.wood; g.fillRect(0, 0, 1920, 1080); g.fillStyle = down(g, y, y + h, '#3a1530', '#6b2436', '#8f3d38'); g.fillRect(x, y, w, h);
  if (im) { // the presents in the picture, well out of focus, so that prices are easy to read in front of them
    const s = document.createElement('canvas'); s.width = 96; s.height = 36; const q = s.getContext('2d')!; q.drawImage(im, im.width * 0.43, im.height * 0.04, im.width * 0.44, im.height * 0.3, 0, 0, 96, 36);
    g.imageSmoothingQuality = 'high'; g.drawImage(s, x, y, w, h); g.fillStyle = 'rgba(44,10,34,.62)'; g.fillRect(x, y, w, h);
  }
  glow(g, 960, 380, 900, '255,190,110', 0.2);
  // velvet curtains
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) { const cx = s ? x + w - i * 26 : x + i * 26; g.fillStyle = i % 2 ? '#8c1626' : '#a91f31'; g.beginPath(); g.moveTo(cx, y); g.quadraticCurveTo(cx + (s ? -40 : 40), y + 300, cx + (s ? 14 : -14), floor); g.lineTo(s ? x + w : x, floor); g.lineTo(s ? x + w : x, y); g.fill(); }
  // the display floor, under a layer of snow
  g.fillStyle = down(g, floor - 26, y + h, '#ffffff', '#d3dcf6', '#a9b6e2'); g.beginPath(); g.moveTo(x, floor); g.quadraticCurveTo(480, floor - 36, 960, floor - 8); g.quadraticCurveTo(1440, floor + 20, x + w, floor - 14); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill();
  present(g, 84, 752, 92, 84, '#3a62b5', '#ffd77a'); present(g, 150, 776, 78, 58, '#2f7d5b', C.cream); present(g, 1750, 760, 92, 92, C.red, C.cream); present(g, 1690, 780, 76, 56, '#8c4fa3', '#ffd77a');
  for (const [a, b] of [[x, y + h], [x + w, y + h]]) glow(g, a, b, 190, '255,255,255', 0.6);
  g.strokeStyle = C.wood; g.lineWidth = 22; g.strokeRect(x, y, w, h); g.strokeStyle = C.gold; g.lineWidth = 3; g.strokeRect(x + 12, y + 12, w - 24, h - 24); awning(g, 0, 0, 1920, 78, 25);
  g.fillStyle = down(g, 806, 1080, '#33478f', '#1a2a63', '#101c3e'); g.fillRect(0, 812, 1920, 268); g.fillStyle = '#e9efff'; g.beginPath(); g.moveTo(0, 826); for (let i = 0; i <= 24; i++) g.lineTo(i * 80, 808 + d() * 12); g.lineTo(1920, 826); g.fill();
}
