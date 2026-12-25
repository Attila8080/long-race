// Snap Crackers' drawings: a Christmas cracker that can be pulled apart, an instant photo, and the two painted backgrounds.
import { ART, sceneUrl } from '../party/start';
import { rr, W, H, type G2 } from '../party/stage';
export const C = { bg: '#0a3a3d', dark: '#052527', panel: '#0f4a4c', slot: '#17605f', cream: '#fff6e3', gold: '#ffcf5a', red: '#e2383f', mint: '#8fe3c0', dim: '#a9d0c8', ink: '#0b2f31', A: '#ff7f6e', B: '#7cc7ff' };
export const DISP = "'Titan One', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
/** paper for crackers: main colour and stripe */
export const PAPERS: [string, string][] = [['#d92f3a', '#f5555c'], ['#1f8a5b', '#35ab78'], ['#e0992a', '#f3b84f'], ['#2d6fb8', '#4c93dc']];

function halves(g: G2, w: number, h: number, paper: [string, string]) {
  const b = w * 0.27, n = w * 0.325, e = w * 0.5, y = h / 2, q = h * 0.2;
  const shape = () => {
    g.beginPath(); g.moveTo(-b, -y); g.lineTo(b, -y); g.quadraticCurveTo(n - w * 0.012, -y, n, -q); g.lineTo(e, -y * 0.94);
    for (let i = 1; i <= 6; i++) g.lineTo(e - (i % 2 ? w * 0.028 : 0), -y * 0.94 + (i * y * 1.88) / 6);
    g.lineTo(n, q); g.quadraticCurveTo(n - w * 0.012, y, b, y); g.lineTo(-b, y); g.quadraticCurveTo(-n + w * 0.012, y, -n, q); g.lineTo(-e, y * 0.94);
    for (let i = 1; i <= 6; i++) g.lineTo(-e + (i % 2 ? w * 0.028 : 0), y * 0.94 - (i * y * 1.88) / 6);
    g.lineTo(-n, -q); g.quadraticCurveTo(-n + w * 0.012, -y, -b, -y); g.closePath();
  };
  g.save(); shape(); g.fillStyle = paper[0]; g.fill(); g.clip();
  g.fillStyle = paper[1]; for (let x = -e - h; x < e + h; x += h * 0.42) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + h, -y); g.lineTo(x + h * 1.16, -y); g.lineTo(x + h * 0.16, y); g.fill(); }
  g.fillStyle = C.gold; g.fillRect(-b - w * 0.004, -y, w * 0.022, h); g.fillRect(b - w * 0.018, -y, w * 0.022, h); g.fillRect(-e + w * 0.045, -y, w * 0.014, h); g.fillRect(e - w * 0.059, -y, w * 0.014, h);
  // round like a tube: light above, shade below
  const s = g.createLinearGradient(0, -y, 0, y); s.addColorStop(0, 'rgba(0,0,0,.18)'); s.addColorStop(0.24, 'rgba(255,255,255,.34)'); s.addColorStop(0.42, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,20,24,.5)'); g.fillStyle = s; g.fillRect(-e, -y, w, h); g.restore();
  g.fillStyle = C.gold; for (const x of [-n, n]) { rr(g, x - w * 0.012, -q * 1.12, w * 0.024, q * 2.24, w * 0.01); g.fill(); }
}
/** a cracker centred on x, y. pull: 0 whole, up to 1 = well apart, torn down the middle */
export function cracker(g: G2, x: number, y: number, w: number, h: number, paper: [string, string], pull = 0, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn);
  if (pull <= 0) halves(g, w, h, paper);
  else for (const s of [-1, 1]) {
    g.save(); g.translate(s * pull * w * 0.34, pull * h * 0.12); g.rotate(s * pull * 0.16);
    g.beginPath(); g.moveTo(s * w * 0.7, -h); for (let i = 0; i <= 8; i++) g.lineTo((i % 2 ? 1 : -1) * w * 0.018, -h + (i * h) / 4); g.lineTo(s * w * 0.7, h); g.closePath(); g.clip();
    halves(g, w, h, paper); g.restore();
  }
  g.restore();
}
/** an instant photo's card, with its top left corner at 0, 0 and a picture w wide. Returns the size of the whole card */
export const card = (w: number) => { const b = Math.max(7, Math.round(w * 0.022)), foot = Math.round(Math.max(34, Math.min(84, w * 0.13))); return { b, foot, w: w + b * 2, h: w * 0.75 + b + foot }; };

function sky(g: G2, top: string, low: string) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, top); q.addColorStop(1, low); g.fillStyle = q; g.fillRect(0, 0, W, H); }
/** soft out-of-focus lights */
function glow(g: G2, x: number, y: number, r: number, c: string, a: number) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(0.7, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; }
const ran = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
function hill(g: G2, y: number, a: number, k: number, c: string) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x / 300 + k) * a + Math.sin(x / 130 + k * 2) * a * 0.3); g.lineTo(W, H); g.fill(); }
function fir(g: G2, x: number, y: number, s: number, c: string, snow: string) { for (let i = 0; i < 4; i++) { const w = s * (0.22 + i * 0.13), t = y - s + i * s * 0.22; g.fillStyle = c; g.beginPath(); g.moveTo(x, t - s * 0.06); g.lineTo(x + w, t + s * 0.3); g.lineTo(x - w, t + s * 0.3); g.fill(); g.fillStyle = snow; g.beginPath(); g.moveTo(x, t - s * 0.06); g.lineTo(x + w * 0.42, t + s * 0.09); g.lineTo(x + w * 0.1, t + s * 0.06); g.lineTo(x - w * 0.36, t + s * 0.1); g.fill(); } }

/** the wall behind the pictures during the game */
/** Attila's dark parlour, once it has loaded, dimmed so that the photos stand out */
function parlour(g: G2) { if (!ART.some(a => a.split('.')[0] === 'S4_snap_room')) return; const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, W, H); g.fillStyle = 'rgba(4,26,30,.14)'; g.fillRect(0, 0, W, H); }; im.src = sceneUrl({ art: 'S4_snap_room', paint: paintScene, how: [] }); }
let wallpaper: HTMLCanvasElement | null = null;
export function wall(): HTMLCanvasElement {
  if (wallpaper) return wallpaper; const c = (wallpaper = document.createElement('canvas')); c.width = W; c.height = H; const g = c.getContext('2d')!;
  sky(g, '#0c4a4d', '#062c30'); for (let i = 0; i < 34; i++) glow(g, ran(i) * W, ran(i + 50) * H * 0.95, 22 + ran(i + 90) * 60, ['#ffcf5a', '#ff7f6e', '#8fe3c0', '#7cc7ff'][i % 4], 0.05 + ran(i + 130) * 0.05);
  const q = g.createRadialGradient(W / 2, H * 0.5, 200, W / 2, H * 0.5, 1150); q.addColorStop(0, 'rgba(255,240,200,.1)'); q.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  parlour(g); return c;
}
/** the start screen's picture until there is a painted one: a giant cracker going off over snowy hills, throwing out photos */
export function paintScene(g: G2) {
  sky(g, '#04191f', '#17686a'); for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,250,230,${0.25 + ran(i + 7) * 0.6})`; const r = 0.8 + ran(i + 300) * 2; g.beginPath(); g.arc(ran(i) * W, ran(i + 40) * 760, r, 0, 7); g.fill(); }
  hill(g, 800, 46, 0.4, '#5d9aa0'); for (let i = 0; i < 15; i++) fir(g, 40 + i * 136 + ran(i) * 60, 850 + ran(i + 9) * 30, 130 + ran(i + 3) * 90, '#0c4a48', '#d8efec');
  hill(g, 900, 34, 2.1, '#a9cfd2'); for (let i = 0; i < 5; i++) fir(g, 1000 + i * 230 + ran(i + 20) * 60, 960, 210 + ran(i + 5) * 60, '#0a3a3d', '#f4fbfa'); hill(g, 980, 24, 4, '#eef7f6');
  const X = 1310, Y = 500, turn = -0.22;
  const q = g.createRadialGradient(X, Y, 20, X, Y, 640); q.addColorStop(0, 'rgba(255,244,200,1)'); q.addColorStop(0.18, 'rgba(255,214,110,.75)'); q.addColorStop(0.55, 'rgba(255,170,70,.2)'); q.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = q; g.fillRect(X - 700, Y - 640, 1400, 1280);
  g.save(); g.translate(X, Y); g.fillStyle = 'rgba(255,240,190,.35)'; for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.beginPath(); g.moveTo(-10, 0); g.lineTo(-34, -520 - (i % 3) * 70); g.lineTo(34, -520 - (i % 3) * 70); g.lineTo(10, 0); g.fill(); } g.restore();
  cracker(g, X, Y, 940, 220, PAPERS[0], 0.62, turn);
  const shots: [number, number, number, number, string, string][] = [[1040, 235, 220, -0.24, '🦓', '#bfe3a8'], [1318, 170, 250, 0.08, '🗼', '#a8d8f5'], [1610, 235, 215, 0.27, '🍓', '#ffe0a8'], [1200, 770, 205, 0.14, '🎷', '#f5b8b0'], [1470, 740, 225, -0.12, '🐧', '#cfe6ff']];
  for (const [x, y, w, a, e, c] of shots) { const k = card(w); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,20,24,.35)'; g.fillRect(-k.w / 2 + 8, -k.h / 2 + 12, k.w, k.h); g.fillStyle = C.cream; g.fillRect(-k.w / 2, -k.h / 2, k.w, k.h); g.fillStyle = c; g.fillRect(-w / 2, -k.h / 2 + k.b, w, w * 0.75); g.fillStyle = '#000'; g.font = `${w * 0.52}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 0, -k.h / 2 + k.b + w * 0.4); g.textBaseline = 'alphabetic'; g.restore(); }
  for (let i = 0; i < 90; i++) { const a = ran(i) * 6.3, d = 130 + ran(i + 60) * 560; g.save(); g.translate(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8); g.rotate(ran(i + 9) * 6); g.fillStyle = [C.gold, C.red, C.mint, C.B, C.cream][i % 5]; g.fillRect(-9, -5, 18, 10); g.restore(); }
}
