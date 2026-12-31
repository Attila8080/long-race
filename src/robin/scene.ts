// Round Robin's pictures: the snowy garden, the wreath to spin, the robin, the cat, and a bird for each player.
// The garden, the foliage and the robin are cut from Attila's Leonardo picture (art/F1 to F3); the rest is painted here.
import { put } from '../party/light';
import type { G2 } from '../party/stage';
import { path as P, oval as E, round as B, line as L, glow, shade, once } from '../party/brush';
import { sceneUrl, type StartScene } from '../party/start';
import { WEDGES, WEDGE, worth } from './wheel';
import { TUNES } from './sound';
declare const __ART__: string[];
const DISP = "'Alfa Slab One', Rockwell, Georgia, serif", RAD = Math.PI / 180;
export const C = { ink: '#1c3829', paper: '#fffaf0', red: '#b3202c', green: '#1f6b45', gold: '#f0b53c', dim: '#5d7265', sky: '#dcebea', cream: '#fbf0d9', deep: '#143a28' };

const pics = new Map<string, HTMLImageElement>();
/** a picture from art/, or null until it has arrived */
export function pic(id: string): HTMLImageElement | null {
  let im = pics.get(id);
  if (!im) { im = new Image(); const f = (typeof __ART__ !== 'undefined' ? __ART__ : []).find(a => a.split('.')[0] === id); if (f) im.src = '../art/' + f; pics.set(id, im); }
  return im.complete && im.naturalWidth ? im : null;
}

// ---------- small things ----------
/** three holly berries: the game's money */
export function berry(g: G2, x: number, y: number, r: number) {
  const leaf = (rot: number, c: string) => { g.save(); g.translate(x, y - r * 0.35); g.rotate(rot); g.scale(r / 20, r / 20); P(g, 'M0 0 Q5 -9 9 -6 Q12 -13 17 -8 Q22 -11 27 -3 Q21 3 16 1 Q12 7 8 3 Q3 6 0 0Z', c); P(g, 'M2 -1 L24 -4', '', 'rgba(255,255,255,.35)', 1.2); g.restore(); };
  leaf(-0.45, '#2f8a55'); leaf(Math.PI + 0.75, '#256f45');
  for (const [a, b, q] of [[-0.42, 0.3, 0.46], [0.45, 0.32, 0.46], [0.02, -0.22, 0.48]] as const) { B(g, x + a * r, y + b * r, q * r, q * r, '#d3202e'); E(g, x + (a - 0.14) * r, y + (b - 0.16) * r, q * r * 0.22, q * r * 0.16, 'rgba(255,255,255,.9)', -0.6); }
}
export function feather(g: G2, x: number, y: number, r: number) {
  g.save(); g.translate(x, y); g.rotate(0.6); g.scale(r / 24, r / 24); P(g, 'M0 26 C-15 10 -12 -18 2 -27 C14 -14 14 10 0 26Z', L(g, -12, 0, 12, 0, '#d8452e', '#f39a4a')); P(g, 'M1 -22 C-1 -4 0 12 -3 33', '', '#fff3df', 2.2);
  for (const k of [-10, -1, 8]) P(g, `M0 ${k + 7} L-9 ${k - 1} M0 ${k + 7} L9 ${k - 1}`, '', 'rgba(255,243,223,.65)', 1.5); g.restore();
}
export function gift(g: G2, x: number, y: number, r: number) {
  g.save(); g.translate(x, y); g.scale(r / 24, r / 24); P(g, 'M-20 -6 H20 V22 H-20Z', L(g, -20, 0, 20, 0, '#fff4dc', '#e4cd9f')); P(g, 'M-23 -14 H23 V-4 H-23Z', '#fff9ea'); P(g, 'M-5 -14 H5 V22 H-5Z', '#c3202d'); P(g, 'M0 -14 C-22 -18 -18 -32 -6 -26 C-2 -24 0 -18 0 -14 C0 -18 2 -24 6 -26 C18 -32 22 -18 0 -14Z', '#d9303c', '#8f1520', 1.5); g.restore();
}
function flake(g: G2, x: number, y: number, r: number, c = '#3d7ea0') { for (let i = 0; i < 6; i++) { g.save(); g.translate(x, y); g.rotate((i * Math.PI) / 3); P(g, `M0 0 V${-r} M0 ${-r * 0.55} L${r * 0.28} ${-r * 0.82} M0 ${-r * 0.55} L${-r * 0.28} ${-r * 0.82}`, '', c, r * 0.13); g.restore(); } }
/** the cat, drawn about 200 wide with its chin at y = 90. smug = after a meal */
export function cat(g: G2, x: number, y: number, s: number, smug = false) {
  g.save(); g.translate(x, y); g.scale(s, s); const F = '#e58a35', D = '#b25a17';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); P(g, 'M34 -58 C46 -84 74 -108 88 -106 C98 -84 98 -40 88 -14Z', F, D, 3); P(g, 'M52 -58 C60 -74 72 -86 81 -86 C86 -70 85 -48 80 -34Z', '#f7b7a0'); g.restore(); }
  P(g, 'M0 -72 C62 -72 104 -34 104 14 C104 66 56 92 0 92 C-56 92 -104 66 -104 14 C-104 -34 -62 -72 0 -72Z', glow(g, -24, -30, 10, 150, '#ffb25c', F, '#cf6f20'), D, 3);
  for (const d of ['M0 -70 V-34', 'M-20 -67 L-15 -38', 'M20 -67 L15 -38', 'M-101 4 L-72 10', 'M101 4 L72 10', 'M-98 30 L-70 29', 'M98 30 L70 29']) P(g, d, '', D, 8);
  E(g, -23, 47, 33, 27, '#fff1dc'); E(g, 23, 47, 33, 27, '#fff1dc'); E(g, 0, 68, 26, 17, '#fff1dc');
  for (const k of [-1, 1]) if (smug) P(g, `M${k * 26} 4 Q${k * 45} -16 ${k * 64} 4`, '', '#2a1608', 7); else { E(g, k * 45, 0, 22, 21, '#fdf6c9'); E(g, k * 45, 0, 18, 18, '#86b83f'); E(g, k * 43, 0, 7, 17, '#15100a'); E(g, k * 43 + 5, -8, 4, 5, '#fff'); P(g, `M${k * 22} -21 Q${k * 45} -31 ${k * 68} -14`, '', D, 6); }
  P(g, 'M-11 25 H11 L0 37Z', '#d9606a'); P(g, 'M0 37 V46 M0 46 Q-14 62 -30 50 M0 46 Q14 62 30 50', '', '#6b3210', 5); for (const k of [-1, 1]) for (const j of [0, 1, 2]) P(g, `M${k * 44} ${44 + j * 7} L${k * 128} ${30 + j * 17}`, '', 'rgba(255,255,255,.85)', 2.6);
  if (smug) [[-12, 66], [9, 72], [24, 62]].forEach(([a, b]) => B(g, a, b, 6, 6, '#d3202e')); g.restore();
}

// ---------- a bird for each player ----------
interface Bird { body: string; belly: string; beak: string; face?: string; top?: string; bill: 'short' | 'flat' | 'hook' | 'big' | 'bent'; more?(g: G2): void }
const crest = (g: G2, c: string, n: number, spread: number, y: number, len: number) => { for (let i = 0; i < n; i++) { const a = ((i / Math.max(1, n - 1)) - 0.5) * spread; P(g, `M0 ${y} Q${Math.sin(a) * len * 0.4 - 4} ${y - len * 0.6} ${Math.sin(a) * len} ${y - Math.cos(a) * len}`, '', c, 7); } };
const CAST: Bird[] = [
  { body: '#4f97d1', belly: '#f6dc58', beak: '#3b4350', face: '#ffffff', top: '#2f6fb3', bill: 'short', more: g => P(g, 'M-40 -4 Q0 -14 40 -4', '', '#22344f', 6) }, // blue tit
  { body: '#96683f', belly: '#efdcba', beak: '#e9a02d', face: '#e9cfa3', bill: 'hook', more: g => { for (const k of [-1, 1]) P(g, `M${k * 14} -36 L${k * 36} -62 L${k * 40} -28Z`, '#7b5230'); } }, // owl
  { body: '#252b3f', belly: '#ffffff', beak: '#f59a2f', face: '#ffffff', bill: 'short', more: g => P(g, 'M0 -44 C-12 -30 -8 -18 0 -12 C8 -18 12 -30 0 -44Z', '#252b3f') }, // penguin
  { body: '#23242e', belly: '#ffffff', beak: '#e8542b', face: '#f4f0ea', bill: 'big', more: g => { P(g, 'M-8 10 V34 M8 10 V34', '', '#f4c542', 4); P(g, 'M-24 -46 Q0 -56 24 -46 Q20 -30 0 -32 Q-20 -30 -24 -46Z', '#23242e'); } }, // puffin
  { body: '#c69155', belly: '#fff3df', beak: '#e6c7a0', face: '#ffffff', top: '#1e1c22', bill: 'short', more: g => { P(g, 'M-22 10 Q0 -20 22 10 Q0 26 -22 10Z', '#cf2430'); } }, // goldfinch
  { body: '#1f7a55', belly: '#a77b56', beak: '#f2b72f', bill: 'flat', more: g => P(g, 'M-42 34 Q0 50 42 34', '', '#ffffff', 8) }, // duck
  { body: '#f58aa5', belly: '#ffc3d0', beak: '#ffe9e4', bill: 'bent', more: g => crest(g, '#f58aa5', 3, 0.9, -42, 22) }, // flamingo
  { body: '#7b4a2f', belly: '#a86a42', beak: '#f0b43a', face: '#e2747b', bill: 'short', more: g => { P(g, 'M4 18 C18 26 14 46 4 50 C-4 44 -4 28 0 18Z', '#d3202e'); } }, // turkey
  { body: '#2fae5b', belly: '#f3d33e', beak: '#38323f', face: '#fff7e2', top: '#d62f38', bill: 'hook', more: g => crest(g, '#d62f38', 3, 1.1, -42, 24) }, // parrot
  { body: '#1b2030', belly: '#ffffff', beak: '#0e1018', bill: 'short', more: g => P(g, 'M-34 -28 Q-10 -48 16 -44', '', 'rgba(90,150,220,.7)', 6) }, // magpie
  { body: '#ffd83f', belly: '#ffe986', beak: '#f28a25', bill: 'short', more: g => crest(g, '#ffd83f', 3, 1.3, -40, 24) }, // chick
  { body: '#f4f7fb', belly: '#ffffff', beak: '#f0802a', bill: 'flat', more: g => P(g, 'M-16 6 Q-10 -6 0 -4 Q10 -6 16 6Z', '#23242e') }, // swan
];
const store = new Map<string, HTMLCanvasElement>();
/** a player's bird, in a round frame of their colour */
export function birdPic(i: number, c: string): HTMLCanvasElement {
  return once(store, `bird${i}${c}`, 160, 160, g => {
    const b = CAST[i % CAST.length]; g.translate(80, 80); E(g, 0, 0, 80, 80, '#ffffff'); E(g, 0, 0, 74, 74, c); g.save(); g.beginPath(); g.arc(0, 0, 74, 0, 7); g.clip();
    if (i === 7) for (let k = -4; k <= 4; k++) { const a = k * 0.3; g.save(); g.translate(0, 22); g.rotate(a); E(g, 0, -62, 12, 30, k % 2 ? '#8b5a35' : '#5d3820'); E(g, 0, -82, 8, 7, '#f0c069'); g.restore(); } // the turkey's tail
    B(g, 0, 74, 62, 54, b.body); E(g, 0, 84, 38, 40, b.belly); g.translate(0, 6); B(g, 0, -4, 47, 45, b.body); if (b.top) { g.save(); g.beginPath(); g.ellipse(0, -4, 47, 45, 0, 0, 7); g.clip(); E(g, 0, -42, 44, 24, b.top); g.restore(); }
    if (b.face) { E(g, -18, 2, 22, 21, b.face); E(g, 18, 2, 22, 21, b.face); } b.more?.(g);
    const big = i === 1; for (const k of [-1, 1]) { if (big) E(g, k * 19, -4, 16, 16, '#ffce4a'); else E(g, k * 19, -4, 11, 11.5, 'rgba(255,255,255,.9)'); E(g, k * 18, -3, big ? 9 : 7.5, big ? 10 : 8.5, '#14121a'); E(g, k * 18 - 2.5, -6.5, 2.8, 3, '#fff'); }
    const k = b.beak, d = shade(k, -0.35);
    if (b.bill === 'short') { P(g, 'M-10 9 Q0 3 10 9 L0 25Z', k, d, 2); P(g, 'M-9 11 Q0 15 9 11', '', d, 2); } else if (b.bill === 'flat') { P(g, 'M-14 8 Q0 1 14 8 Q24 20 16 26 Q0 32 -16 26 Q-24 20 -14 8Z', k, d, 2); P(g, 'M-17 21 Q0 26 17 21', '', d, 2.4); }
    else if (b.bill === 'hook') { P(g, 'M-10 5 Q0 -3 10 5 Q12 20 0 30 Q-12 20 -10 5Z', k, d, 2); } else if (b.bill === 'big') { P(g, 'M-14 6 Q0 -4 14 6 Q14 28 0 40 Q-14 28 -14 6Z', k, d, 2.4); P(g, 'M-14 9 Q0 16 14 9', '', '#3b4a63', 5); } else { P(g, 'M-11 6 Q0 0 11 6 Q12 22 4 32 Q-4 30 -8 22Z', k, d, 2); P(g, 'M-7 22 Q2 18 9 22 L4 33 Q-4 31 -7 22Z', '#24212c'); }
    g.restore();
  });
}

// ---------- the wreath ----------
/** painted once for each round on a square this big; its middle is the middle, and the foliage reaches the edge */
export const WHEEL = 1000;
export function wheelPic(round: number): HTMLCanvasElement {
  const leaves = pic('F2_wreath');
  return once(store, 'wheel' + round + (leaves ? '' : 'bare'), WHEEL, WHEEL, g => {
    const R = 385; g.translate(500, 500); E(g, 0, 0, 440, 440, '#1a4a30'); E(g, 0, 0, R + 8, R + 8, '#5a3517');
    WEDGES.forEach((w, i) => {
      g.save(); g.rotate(i * WEDGE * RAD); const h = (WEDGE / 2) * RAD, dark = w.k === 'cat' || w.c === C.red || w.c === '#1f6b45' || w.c === '#2f7fa6', q = g.createRadialGradient(0, 0, 60, 0, 0, R); q.addColorStop(0, shade(w.c, -0.28)); q.addColorStop(0.55, w.c); q.addColorStop(1, shade(w.c, 0.1));
      g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, -Math.PI / 2 - h, -Math.PI / 2 + h); g.closePath(); g.fill(); g.strokeStyle = '#6b431e'; g.lineWidth = 4; g.stroke();
      g.fillStyle = 'rgba(80,45,15,.10)'; for (let k = -2; k <= 2; k++) { g.save(); g.rotate(k * h * 0.36); g.fillRect(-1, -R, 2, R - 90); g.restore(); } // the grain of the wood
      g.textAlign = 'center'; g.fillStyle = dark ? '#fff8e6' : C.ink; const n = worth(w, round);
      if (w.k === 'berries') { g.font = `${n > 99 ? 45 : 54}px ${DISP}`; g.fillText(String(n), 0, -R + 100); berry(g, 0, -R + 142, 20); }
      else if (w.k === 'cat') cat(g, 0, -R + 105, 0.4); else if (w.k === 'snow') { flake(g, 0, -R + 100, 40); flake(g, 0, -R + 180, 20); }
      else if (w.k === 'feather') { feather(g, 0, -R + 96, 34); g.font = `32px ${DISP}`; g.fillText(String(n), 0, -R + 178); } else { gift(g, 0, -R + 100, 32); g.font = `32px ${DISP}`; g.fillText(String(n), 0, -R + 172); }
      g.restore();
    });
    // pegs between the slices, and the middle: a slice of birch
    for (let i = 0; i < WEDGES.length; i++) { const a = (i + 0.5) * WEDGE * RAD; B(g, Math.sin(a) * (R - 14), -Math.cos(a) * (R - 14), 8, 8, '#f0b53c'); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(4, 8, 128, 0, 7); g.fill(); E(g, 0, 0, 124, 124, '#6d4a2a'); E(g, 0, 0, 114, 114, '#f3dfb6'); g.strokeStyle = 'rgba(150,100,50,.28)'; g.lineWidth = 3; for (let r = 22; r < 110; r += 15) { g.beginPath(); g.ellipse(2, 1, r, r * 0.96, r, 0, 7); g.stroke(); }
    g.shadowColor = 'rgba(20,10,0,.5)'; g.shadowBlur = 18; if (leaves) g.drawImage(leaves, -500, -500, 1000, 1000);
  });
}
/** the wreath with the robin on top. x, y, R: its middle and size; look tips the robin's head */
export function wreath(g: G2, x: number, y: number, R: number, angle: number, round: number, hop = 0) {
  g.save(); g.translate(x, y); g.save(); g.rotate(angle * RAD); put(g, wheelPic(round), -R, -R, R * 2, R * 2); g.restore();
  // the pointer hangs from the robin's perch
  const k = R / 330; g.save(); g.scale(k, k); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 4; P(g, 'M-19 -330 H19 L0 -243Z', L(g, -19, 0, 19, 0, '#ffe08a', '#d9932a'), '#7a4a12', 4); g.restore();
  const b = pic('F3_robinbird'); if (b) { const w = 190 * k, h = (w * b.naturalHeight) / b.naturalWidth; g.save(); g.translate(0, -R + 20 * k - hop * 26 * k); g.rotate(Math.sin(hop * 9) * 0.05); put(g, b, -w * 0.7, -h, w, h); g.restore(); }
  g.restore();
}

// ---------- the garden ----------
function paint(g: G2) { // only seen if the picture is missing
  g.fillStyle = L(g, 0, 0, 0, 800, '#7fb4b8', '#f6dfae', '#f7c98a'); g.fillRect(0, 0, 1920, 1080); for (const [x, y, a, b, c] of [[500, 1000, 1100, 330, '#cfdfe6'], [1500, 1080, 1000, 330, '#e9f1f3'], [300, 1150, 900, 260, '#fbfdfd']] as const) E(g, x, y, a, b, c);
}
export const SCENE: StartScene = {
  art: 'F1_robin', paint, music: TUNES.theme, snow: true,
  how: [['Spin the wreath', 'Then call a consonant. You win the slice for every one there is. Vowels cost 25 berries.'], ['Spell it out', 'Solve the phrase and your side keeps its berries. Miss, or land on the cat, and the go moves on.'], ['Lay an egg', 'Think you know it? Lay a secret answer on your phone, once a phrase. The earlier, the more it pays.'], ['The final', 'Everyone alone. Ask for fewer letters and play for a bigger prize.']],
};
let back: HTMLCanvasElement | null = null;
/** the garden, soft and pale, for behind the game */
export function backdrop(): HTMLCanvasElement {
  if (back) return back; const c = (back = document.createElement('canvas')); c.width = 1920; c.height = 1080; const g = c.getContext('2d')!; g.fillStyle = L(g, 0, 0, 0, 1080, '#a9cfcf', '#f5e6c4', '#e3edf0'); g.fillRect(0, 0, 1920, 1080);
  const im = new Image(); im.onload = () => { const s = document.createElement('canvas'); s.width = 96; s.height = 54; s.getContext('2d')!.drawImage(im, 0, 0, im.naturalWidth * 0.5, im.naturalHeight, 0, 0, 96, 54); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, 1920, 1080); g.fillStyle = 'rgba(255,251,240,.28)'; g.fillRect(0, 0, 1920, 1080); }; im.src = sceneUrl(SCENE); return c;
}
