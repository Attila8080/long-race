// Tinsel Town's pictures: the squares with their little houses, trees, coins, dice, deeds and crackers, all painted here.
// The start screen (art/S8_tinsel) and the square in the middle of the board (art/S8_tinsel_square) are Attila's from Leonardo.
import { rr, W, H, type G2 } from '../party/stage';
import { path as P, oval as E, round as B, line as L, glow, shade } from '../party/brush';
import type { StartScene } from '../party/start';
import { SQUARES, QUARTERS, STAR, FARES, cell } from './town';
import { rent, treeCost, type Deeds } from './engine';
import { TUNES } from './sound';
import { pic, view } from './places';
import { dots, light } from '../party/light';
export const DISP = "'Lilita One', 'Arial Black', Impact, sans-serif", TEXT = 'Nunito, system-ui, sans-serif';
export const C = { ink: '#241a3d', paper: '#fff8ea', gold: '#ffc93c', red: '#d6303a', green: '#2f9a55', dim: '#6d6389', night: '#1d1840', panel: 'rgba(28,20,62,.9)' };
/** the board's grid on the TV */
export const X0 = 3, Y0 = 5, CW = 174, CH = 146;
export const middle = (i: number): [number, number] => { const [c, r] = cell(i); return [X0 + (c + 0.5) * CW, Y0 + (r + 0.5) * CH]; };

/** at most about 12 MB of them, the last used at the end */
const kept = new Map<string, HTMLCanvasElement>(); let held = 0;
const drop = (k: string) => { const o = kept.get(k); if (o) { kept.delete(k); held -= o.width * o.height; o.width = 0; } };
/** paint something once, at exactly the dots it will be shown with, and put it down from then on. key says everything that can change about it */
export function keep(g: G2, key: string, x: number, y: number, w: number, h: number, paint: (g: G2) => void) {
  const id = key + '/' + light.scale + fontsIn(); let c = kept.get(id); if (c) { kept.delete(id); kept.set(id, c); } else { c = document.createElement('canvas'); c.width = dots(w); c.height = dots(h); const q = c.getContext('2d')!; q.setTransform(c.width / w, 0, 0, c.height / h, 0, 0); paint(q); held += c.width * c.height; while (held > 3e6 && kept.size) drop(kept.keys().next().value!); kept.set(id, c); }
  g.drawImage(c, x, y, w, h);
}

// ---------- small things ----------
/** a chocolate coin: the town's money */
export function coin(g: G2, x: number, y: number, r: number) {
  E(g, x, y + r * 0.14, r, r, '#8d5208'); E(g, x, y, r, r, L(g, x - r, y - r, x + r, y + r, '#fff0a6', '#f7bf3a', '#c98412')); g.strokeStyle = 'rgba(141,82,8,.55)'; g.lineWidth = r * 0.12; g.beginPath(); g.arc(x, y, r * 0.76, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,246,190,.8)'; g.lineWidth = r * 0.06; g.beginPath(); g.arc(x, y + r * 0.03, r * 0.69, 0, 7); g.stroke();
  g.save(); g.translate(x, y); g.scale(r / 20, r / 20); const d = 'M0 -11 L3 -3.6 L11 -3.4 L4.8 1.4 L7 9 L0 4.6 L-7 9 L-4.8 1.4 L-11 -3.4 L-3 -3.6Z'; P(g, d, '#fff3b0'); g.translate(0.7, 1); P(g, d, '#b9760f'); g.restore(); E(g, x - r * 0.42, y - r * 0.55, r * 0.26, r * 0.11, 'rgba(255,255,255,.95)', -0.7);
}
/** a star cut like a jewel, each arm lit on one side */
export function star(g: G2, x: number, y: number, r: number, c = '#ffd23e') {
  const at = (i: number, q: number): [number, number] => { const a = (i * Math.PI) / 5 - Math.PI / 2; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }; g.beginPath(); for (let i = 0; i < 10; i++) g.lineTo(...at(i, i % 2 ? r * 0.48 : r)); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#8d5208'; g.lineWidth = r * 0.16; g.stroke();
  for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(x, y); g.lineTo(...at(i, i % 2 ? r * 0.48 : r)); g.lineTo(...at(i + 1, i % 2 ? r : r * 0.48)); g.closePath(); g.fillStyle = shade(c, i % 2 ? [0.55, 0.3, -0.05, 0.1, 0.7][(i - 1) / 2] : [0.1, -0.2, -0.32, -0.12, 0.25][i / 2]); g.fill(); }
}
/** a dressed Christmas tree with its foot at y, h tall */
export function tree(g: G2, x: number, y: number, h: number, top = false) {
  g.save(); g.translate(x, y); g.scale(h / 100, h / 100); E(g, 0, 0, 30, 5, 'rgba(24,14,58,.35)'); P(g, 'M-6 1 V-16 H6 V1Z', L(g, -6, 0, 6, 0, '#a06a35', '#5b3315'));
  if (top) { g.fillStyle = glow(g, 0, -98, 2, 34, 'rgba(255,236,150,.95)', 'rgba(255,214,90,.35)', 'rgba(255,214,90,0)'); g.fillRect(-36, -134, 72, 72); }
  // boughs from the bottom up, each with a ragged hem, a bright side and snow along it
  [[38, -8, -46], [32, -27, -63], [25, -46, -80], [16, -65, -99]].forEach(([w, a, b], k) => {
    const hem = 5; let d = `M0 ${b} Q${w * 0.35} ${(a + b) / 2 + 6} ${w} ${a}`; for (let i = 0; i < hem; i++) { const u = w - ((i + 1) * 2 * w) / hem; d += ` Q${u + w / hem} ${a + 9 - Math.abs(u + w / hem) * 0.06} ${u} ${a + (i === hem - 1 ? 0 : 4)}`; } d += ` Q${-w * 0.35} ${(a + b) / 2 + 6} 0 ${b}Z`;
    P(g, d, L(g, -w, 0, w, 0, '#4cc873', '#238a4b', '#0f4d2c')); g.save(); g.beginPath(); g.moveTo(0, b); g.lineTo(-w, a); g.lineTo(-w * 0.45, a + 8); g.closePath(); g.fillStyle = 'rgba(190,255,190,.16)'; g.fill(); g.restore();
    P(g, `M${-w} ${a - 0.5} q${w * 0.2} -3 ${w * 0.36} 2.6 M${w * 0.62} ${a + 1.4} q${w * 0.2} -4 ${w * 0.38} -2`, '', 'rgba(255,255,255,.92)', 3.2); if (k < 3) P(g, `M${-w * 0.62} ${a - 9} Q${w * 0.05} ${a + 7} ${w * 0.62} ${a - 11}`, '', 'rgba(255,216,110,.85)', 1.8);
  });
  const l = ['#ffd23e', '#ff5a4e', '#6fd3ff', '#ff9ad5']; [[-23, -13], [-4, -8], [19, -13], [-13, -30], [11, -29], [-17, -45], [4, -46], [-6, -62], [9, -66], [0, -82]].forEach(([a, b], i) => { E(g, a, b, 5.6, 5.6, 'rgba(255,240,180,.28)'); B(g, a, b, 3.7, 3.7, l[i % 4]); E(g, a - 1.2, b - 1.4, 1.1, 0.8, 'rgba(255,255,255,.95)'); }); if (top) star(g, 0, -99, 17); g.restore();
}
/** a die with this number to the front, turned by so much about its upright and level middles. Three sides show, each lit by the way it faces */
export function die(g: G2, x: number, y: number, s: number, n: number, ry = 0.4, rx = 0.36, rz = 0) {
  const a = n === 1 || n === 6 ? 2 : 1, b = [1, 2, 3].find(k => k !== a && k !== n && k !== 7 - n)!, cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
  const turn = ([p, q, r]: number[]) => { const X = p * cy + r * sy, Z = r * cy - p * sy, Y = q * cx + Z * sx; return [X * cz - Y * sz, X * sz + Y * cz, Z * cx - q * sx]; };
  // out from the middle, then along and down the side
  const sides: [number, number[], number[], number[]][] = [[n, [0, 0, 1], [1, 0, 0], [0, 1, 0]], [7 - n, [0, 0, -1], [-1, 0, 0], [0, 1, 0]], [a, [1, 0, 0], [0, 0, -1], [0, 1, 0]], [7 - a, [-1, 0, 0], [0, 0, 1], [0, 1, 0]], [b, [0, -1, 0], [1, 0, 0], [0, 0, 1]], [7 - b, [0, 1, 0], [1, 0, 0], [0, 0, -1]]];
  const q = 0.25, d = [[0, 0], [-q, -q], [q, q], [q, -q], [-q, q], [-q, 0], [q, 0]], on = [[], [0], [1, 2], [0, 1, 2], [1, 2, 3, 4], [0, 1, 2, 3, 4], [1, 2, 3, 4, 5, 6]];
  const seen = sides.map(([k, N, U, V]) => [k, turn(N), turn(U), turn(V)] as const).filter(f => f[1][2] > 0.02), into = (f: typeof seen[0], w: number) => { g.save(); g.translate(x, y); g.transform((f[2][0] * s), f[2][1] * s, f[3][0] * s, f[3][1] * s, (f[1][0] * s) / 2, (f[1][1] * s) / 2); rr(g, -w / 2, -w / 2, w, w, 0.2); };
  // the body: the same shape a little smaller with a thick round edge, so that corners and edges are round
  g.lineJoin = 'round'; g.lineWidth = s * 0.17; g.fillStyle = g.strokeStyle = '#dcbfc2'; for (const f of seen) { const e = s * 0.4; g.beginPath(); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.lineTo(x + (f[1][0] + f[2][0] * p + f[3][0] * q) * e, y + (f[1][1] + f[2][1] * p + f[3][1] * q) * e); g.closePath(); g.fill(); g.stroke(); }
  for (const f of seen) { const N = f[1], l = Math.max(0, Math.min(1, 0.42 + N[2] * 0.42 - N[1] * 0.38 - N[0] * 0.16)); into(f, 0.93); g.fillStyle = shade('#c9a0a8', l * 1.02 > 1 ? 1 : l); g.fill(); g.fillStyle = L(g, -0.5, -0.5, 0.5, 0.5, `rgba(255,255,255,${0.55 * l})`, 'rgba(255,255,255,0)'); g.fill(); on[f[0]].forEach(i => { E(g, d[i][0], d[i][1], 0.098, 0.098, l > 0.6 ? '#8f1520' : '#6d0f1b'); E(g, d[i][0], d[i][1] + 0.014, 0.083, 0.083, l > 0.6 ? '#dc2f3b' : '#a81f2c'); }); g.restore(); }
}
function sleigh(g: G2, x: number, y: number, k: number) {
  g.save(); g.translate(x, y); g.scale(k, k); [[-8, -22], [6, -26], [17, -20], [-1, -31]].forEach(([a, b], i) => i % 2 ? coin(g, a, b, 10) : (g.fillStyle = i ? '#3cae62' : '#6fb7ff', g.fillRect(a - 9, b - 9, 18, 18), g.fillStyle = '#fff', g.fillRect(a - 2, b - 9, 4, 18)));
  P(g, 'M-42 -30 C-34 -34 -28 -24 -30 -14 L30 -14 C34 -22 34 -34 42 -38 C46 -10 34 8 14 8 H-18 C-36 8 -44 -8 -42 -30Z', L(g, 0, -34, 0, 8, '#ef4a4a', '#a5151f'), '#ffd45a', 3); P(g, 'M-24 8 V18 M16 8 V18 M-44 12 C-50 22 -38 20 -30 20 H30 C46 20 50 8 40 4', '', '#ffd45a', 4); g.restore();
}
/** a cracker in shiny red paper with gold frills. open: how far its halves have flown apart */
export function cracker(g: G2, x: number, y: number, k: number, open = 0) {
  g.save(); g.translate(x, y); g.scale(k, k);
  for (const s of [-1, 1]) { g.save(); g.translate(s * open * 34, open * open * 8); g.rotate(s * open * 0.35);
    P(g, `M${s * 27} -5 L${s * 57} -20 l${-s * 4} 6 l${s * 5} 4 l${-s * 5} 5 l${s * 5} 5 l${-s * 5} 5 l${s * 5} 4 l${-s * 4} 8 L${s * 27} 5Z`, L(g, s * 27, 0, s * 57, 0, '#8f1520', '#e2414a', '#ffb04a')); P(g, `M${s * 31} -4 L${s * 52} -12 M${s * 32} 0 H${s * 51} M${s * 31} 4 L${s * 52} 12`, '', 'rgba(110,10,24,.5)', 1.4);
    P(g, `M0 -16 H${s * 21} Q${s * 25} -15 ${s * 28} -7 V7 Q${s * 25} 15 ${s * 21} 16 H0${open ? ' l5 -6 l-6 -5 l6 -5 l-6 -5 l6 -5 l-5 -6' : ''}Z`, L(g, 0, -16, 0, 16, '#ff8a78', '#e2333e', '#b3202b', '#7d101c')); g.fillStyle = L(g, 0, -16, 0, 16, '#fff3b0', '#ffc93c', '#b8770f'); g.fillRect(s > 0 ? 17 : -21, -16, 4, 32); P(g, `M${s * 27} -7 V7`, '', '#ffd45a', 4); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(s > 0 ? 1 : -16, -11.5, 15, 2.6); g.restore(); }
  if (!open) { P(g, 'M-2 1 C-9 -12 -19 -9 -21 -4 C-15 -3 -12 2 -2 1Z M2 1 C9 -12 19 -9 21 -4 C15 -3 12 2 2 1Z', '#2f9a55', '#14502c', 1); star(g, 0, 0, 10); } g.restore();
}
/** two dice as a picture for a phone page */
let two = ''; export function dicePic() { if (!two) { const c = document.createElement('canvas'); c.width = 380; c.height = 220; const g = c.getContext('2d')!; E(g, 105, 180, 72, 16, 'rgba(60,5,15,.45)'); E(g, 275, 186, 72, 16, 'rgba(60,5,15,.45)'); die(g, 105, 112, 112, 5, 0.5, 0.42, -0.1); die(g, 275, 118, 112, 6, -0.45, 0.42, 0.1); two = c.toDataURL(); } return two; }
/** a tree, or a tree with its star, for a phone page */
const little = new Map<string, string>(); export function treePic(top: boolean) { let u = little.get(top + ''); if (!u) { const c = document.createElement('canvas'); c.width = 84; c.height = 120; const g = c.getContext('2d')!; tree(g, 42, 114, 92, top); little.set(top + '', (u = c.toDataURL())); } return u; }
/** a row of three gabled houses in a street's colour, standing on y, w wide */
function houses(g: G2, x: number, y: number, w: number, c: string, seed: number) {
  const walls = [shade(c, 0.28), c, shade(c, -0.2)], n = 3, hw = w / n;
  for (let i = 0; i < n; i++) {
    const k = (seed * 7 + i * 5) % 6, h = 21 + k * 1.6, a = x + i * hw + 1, b = hw - 2, top = y - h, wall = walls[(seed + i) % 3], m = a + b / 2, pk = top - 15 - (k % 3) * 3;
    if ((seed + i) % 2) { g.fillStyle = '#8a5a48'; g.fillRect(a + b * 0.7, pk + 1, 7, 16); g.fillStyle = '#fff'; g.fillRect(a + b * 0.7 - 1, pk - 2, 9, 4); }
    g.fillStyle = wall; g.fillRect(a + 3, top, b - 6, h); g.beginPath(); g.moveTo(a + 3, top + 1); g.lineTo(m, pk + 5); g.lineTo(a + b - 3, top + 1); g.fill();
    P(g, `M${a - 1} ${top + 4} L${m} ${pk + 1} L${a + b + 1} ${top + 4}`, '', '#ffffff', 6); P(g, `M${a} ${top + 8} L${m} ${pk + 6}`, '', 'rgba(60,40,110,.25)', 2);
    g.fillStyle = '#ffe28a'; const dy = y - h + 7; g.fillRect(a + 9, dy, 8, 9); g.fillRect(a + b - 17, dy, 8, 9); E(g, m, top - 3, 4, 4, '#ffe28a'); g.fillStyle = shade(wall, -0.5); g.fillRect(m - 5, y - 14, 10, 14); E(g, m, y - 14, 5, 5, shade(wall, -0.5)); B(g, m, y - 9, 2.6, 2.6, '#d6303a');
  }
}

// ---------- the squares ----------
const tint = (c: string, a: number) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
/** how much of a square is picture */
const PH = 61;
/** what stands on a square with no place of its own, or until its picture has come */
function painted(g: G2, i: number, w: number) {
  const q = SQUARES[i], m = w / 2, c = q.g >= 0 ? QUARTERS[q.g].c : ''; g.fillStyle = L(g, 0, 0, 0, 62, '#43357f', '#c987b8', '#ffd3b0'); g.fillRect(0, 0, w, 72); g.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 7; k++) g.fillRect((k * 53 + i * 31) % w, (k * 17 + i * 11) % 28, 2, 2);
  g.fillStyle = '#f4f0ff'; g.beginPath(); g.moveTo(0, 54); g.quadraticCurveTo(w * 0.3, 44, w * 0.6, 52); g.quadraticCurveTo(w * 0.85, 58, w, 50); g.lineTo(w, 70); g.lineTo(0, 70); g.fill();
  if (c) houses(g, 8, 54, w - 16, c, i); else if (q.k === 'stop') sleigh(g, m, 41, 1); else if (q.k === 'home') houses(g, m - 30, 62, 60, '#e0383f', 2);
  else if (q.k === 'cracker') { g.fillStyle = glow(g, m, 32, 4, 100, '#ffdf8a', '#f0803c', '#a81f2c', '#6d0f1b'); g.fillRect(0, 0, w, 72); g.fillStyle = 'rgba(255,240,180,.17)'; for (let k = 0; k < 14; k++) { const a = (k * Math.PI) / 7; g.beginPath(); g.moveTo(m, 32); g.lineTo(m + Math.cos(a) * 140, 32 + Math.sin(a) * 140); g.lineTo(m + Math.cos(a + 0.2) * 140, 32 + Math.sin(a + 0.2) * 140); g.fill(); } g.save(); g.translate(m, 32); g.rotate(-0.09); cracker(g, 0, 0, 1.28); g.restore(); }
  else if (q.k === 'fire') { g.fillStyle = '#5c2716'; g.fillRect(0, 0, w, 72); g.fillStyle = '#8f4527'; for (let r = 0; r < 6; r++) for (let k = -1; k < 8; k++) g.fillRect(k * 26 + (r % 2) * 13 + 1, r * 12 + 1, 24, 10); P(g, `M${m - 34} 72 V34 Q${m} 8 ${m + 34} 34 V72Z`, '#1a0a08'); P(g, `M${m - 24} 72 C${m - 30} 50 ${m - 12} 48 ${m - 12} 32 C${m} 40 ${m - 2} 46 ${m + 4} 30 C${m + 22} 46 ${m + 28} 56 ${m + 22} 72Z`, '#ff7a1c'); P(g, `M${m - 13} 72 C${m - 16} 58 ${m - 4} 58 ${m - 2} 46 C${m + 8} 56 ${m + 16} 60 ${m + 11} 72Z`, '#ffd84f'); g.fillStyle = glow(g, m, 50, 6, 90, 'rgba(255,180,80,.55)', 'rgba(255,140,40,.15)', 'rgba(255,140,40,0)'); g.fillRect(0, 0, w, 72); for (const s of [-1, 1]) { P(g, `M${m + s * 52 - 6} 14 h13 v20 q0 9 ${s * 9} 9 q3 7 -4 7 h-10 q-9 -1 -8 -10Z`, L(g, 0, 14, 0, 50, '#f0525a', '#a5151f')); g.fillStyle = '#fff'; g.fillRect(m + s * 52 - 8, 10, 17, 7); } }
  else if (q.k === 'snow') { P(g, `M${m - 58} 72 Q${m - 46} 18 ${m} 16 Q${m + 46} 18 ${m + 58} 72Z`, L(g, 0, 16, 0, 72, '#ffffff', '#a9c0ec')); P(g, `M${m - 17} 72 V56 Q${m} 34 ${m + 17} 56 V72Z`, '#34406f'); P(g, `M${m - 44} 44 H${m + 44} M${m - 20} 24 V44 M${m + 20} 24 V44`, '', 'rgba(80,110,180,.4)', 2.5); P(g, `M${w - 26} 66 L${w - 14} 20`, '', '#8a5a2b', 5); P(g, `M${w - 38} 72 L${w - 33} 52 L${w - 19} 56 L${w - 22} 74Z`, '#d6303a'); }
  else if (q.k === 'slide') { P(g, `M0 72 L44 14 L70 40 L104 4 L${w} 72Z`, L(g, 0, 4, 0, 72, '#ffffff', '#8fa9e0')); P(g, `M44 14 L70 40 L58 72 H20Z M104 4 L${w} 72 H96Z`, 'rgba(70,90,170,.28)'); [[62, 58, 15], [92, 50, 12], [118, 60, 17], [36, 63, 10]].forEach(([a, b, r]) => B(g, a, b, r, r, '#e6eeff')); }
  else if (i < 16) { g.fillStyle = L(g, 0, 0, w, 72, '#7a4a9c', '#c2577f', '#f0a05c'); g.fillRect(0, 0, w, 72); const roll = (x: number, y: number, r: number, a: string, b: string, dot: string) => { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = L(g, 0, -14, 0, 14, a, b); rr(g, -50, -14, 100, 28, 13); g.fill(); g.fillStyle = dot; for (let k = 0; k < 5; k++) star(g, -38 + k * 18, k % 2 ? 5 : -5, 4.5, dot); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-42, -11, 80, 2.5); E(g, 48, 0, 8, 14, '#fff3da'); E(g, 48, 0, 3.5, 7, '#b98a5a'); g.restore(); }; roll(m + 8, 20, 0.14, '#6fe09a', '#1f7a44', '#ffe28a'); roll(m - 6, 40, -0.16, '#7fdcff', '#2676b8', '#ffffff'); }
  else { g.fillStyle = L(g, 0, 0, 0, 72, '#1d1850', '#4a3590'); g.fillRect(0, 0, w, 72); P(g, `M-6 10 Q${m / 2} 50 ${m} 20 Q${m * 1.5} 0 ${w + 6} 34`, '', '#0f2a1c', 4); [[14, 22, '#6fd3ff'], [36, 32, '#ffd23e'], [60, 31, '#ff5a4e'], [84, 21, '#7ee08a'], [108, 14, '#ffd23e'], [132, 17, '#ff9ad5'], [154, 27, '#6fd3ff']].forEach(([a, b, k]) => { const x = a as number, y = (b as number) + 9; g.fillStyle = glow(g, x, y, 2, 26, tint(k as string, 0.8), tint(k as string, 0.2), tint(k as string, 0)); g.fillRect(x - 26, y - 26, 52, 52); B(g, x, y, 7, 10, k as string); g.fillStyle = '#ffd45a'; g.fillRect(x - 4, y - 13, 8, 5); }); }
}
/** draw one square with its corner at x, y. who: what to put in its bottom strip. d: how many dots to one of the stage's */
export function square(g: G2, i: number, x: number, y: number, d: Deeds, who: { name: string; c: string } | null, k: number) {
  const q = SQUARES[i], w = CW - 6, h = CH - 6, st = q.k === 'street', c = st ? QUARTERS[q.g].c : q.k === 'stop' ? '#514a86' : q.k === 'cracker' ? '#a81f2c' : q.k === 'bill' ? '#6b5a50' : q.k === 'fire' ? '#7a2f12' : q.k === 'home' ? '#1f7a44' : '#2f6f9c', ink = st ? QUARTERS[q.g].ink : '#ffffff', foot = st || q.k === 'stop' ? 32 : q.k === 'bill' ? 32 : 0, m = w / 2;
  g.save(); g.translate(x + 3, y + 3); g.fillStyle = 'rgba(8,4,30,.5)'; rr(g, 0, 4, w, h, 14); g.fill(); rr(g, 0, 0, w, h, 14); g.save(); g.clip();
  const im = view(i, w, PH, k); if (im) g.drawImage(im, 0, 0, w, PH); else painted(g, i, w); g.fillStyle = L(g, 0, PH - 26, 0, PH, 'rgba(24,14,58,0)', 'rgba(24,14,58,.4)'); g.fillRect(0, PH - 26, w, 26);
  if (st) { const t = d[i] ? d[i].t : 0; if (t === STAR) tree(g, m, 60, 50, true); else for (let n = 0; n < t; n++) tree(g, m + (n - (t - 1) / 2) * 46, 60, 45); } else if (q.k === 'home') { tree(g, 24, 61, 46, true); tree(g, w - 24, 61, 46, true); }
  g.fillStyle = L(g, 0, PH - 3, 0, h - foot, shade(c, 0.2), c, shade(c, -0.16)); g.fillRect(0, PH - 3, w, h - PH + 3); g.fillStyle = L(g, 0, 0, w, 0, '#d9961f', '#fff0b0', '#d9961f'); g.fillRect(0, PH - 3, w, 3); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, PH, w, 9); g.fillStyle = ink; g.textAlign = 'center';
  const words = q.name.split(' '), size = foot ? 24 : 29; g.font = `${size}px ${DISP}`; const one = words.length === 1 || g.measureText(q.name).width < w - 14, half = words.length === 3 ? words[0].length + words[1].length < 11 ? 2 : 1 : 1, lines = one ? [q.name] : [words.slice(0, half).join(' '), words.slice(half).join(' ')], mid = PH + (h - PH - foot) / 2; lines.forEach((l, n) => { const yy = mid + size * 0.36 + (n - (lines.length - 1) / 2) * (size - 2); if (ink === '#ffffff') { g.fillStyle = 'rgba(20,8,40,.45)'; g.fillText(l, m, yy + 2, w - 10); g.fillStyle = ink; } g.fillText(l, m, yy, w - 10); });
  if (foot) { const y1 = h - foot; g.fillStyle = who ? L(g, 0, y1, 0, h, shade(who.c, 0.1), shade(who.c, -0.14)) : L(g, 0, y1, 0, h, '#fffaf0', '#f3e4c8'); g.fillRect(0, y1, w, foot); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y1, w, 2); g.font = `800 23px ${TEXT}`; if (who) { g.fillStyle = '#fff'; const r = rent(d, i), t = String(r), tw = g.measureText(t).width; g.textAlign = 'left'; let nm = who.name; if (g.measureText(nm).width > w - tw - 40) nm = nm.split(' ')[0]; g.fillText(nm, 9, h - 8, w - tw - 46); g.textAlign = 'right'; g.fillText(t, w - 8, h - 8); coin(g, w - tw - 21, h - 16, 9); } else { g.fillStyle = C.ink; const t = (q.k === 'bill' ? 'Pay ' : '') + q.price, tw = g.measureText(t).width; g.fillText(t, m + 11, h - 8); coin(g, m - tw / 2 - 5, h - 16, 10); } }
  g.restore(); if (who) { g.strokeStyle = who.c; g.lineWidth = 6; rr(g, 2, 2, w - 4, h - 4, 12); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; rr(g, 5.5, 5.5, w - 11, h - 11, 9); g.stroke(); } else { g.strokeStyle = 'rgba(255,236,190,.5)'; g.lineWidth = 2; rr(g, 1, 1, w - 2, h - 2, 13); g.stroke(); } g.restore();
}
let board: { key: string; c: HTMLCanvasElement; each: string[] } | null = null;
/** every square, and whatever stands still inside them (inside says when that changes), painted once at exactly the size it will be shown, so that the lettering stays sharp. When a deed changes or a picture arrives, only the squares it touches are painted again */
export function town(g: G2, d: Deeds, owner: (i: number) => { name: string; c: string } | null, inside: string, paint: (b: G2) => void) {
  let k = g.canvas.width / W; const t = (g as any).getTransform ? g.getTransform() : null; if (t) k = Math.sqrt(t.a * t.a + t.b * t.b); k = Math.max(0.1, Math.min(2, k));
  const key = [k.toFixed(4), !!pic('S8_tinsel_square'), fontsIn()].join('|'), sky = (b: G2) => L(b, 0, 0, 0, H, '#1b1642', '#2c1f57');
  if (!board || board.key !== key) {
    const c = board ? board.c : document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const b = c.getContext('2d')!; b.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); b.fillStyle = sky(b); b.fillRect(0, 0, W, H);
board = { key, c, each: [] };
  }
  const o = board; SQUARES.forEach((_, i) => {
    const who = d[i] ? owner(i) : null, one = [d[i] ? d[i].t : '', who ? who.name + who.c + rent(d, i) : '', !!view(i, CW - 6, PH, k)].join('|'); if (o.each[i] === one) return; o.each[i] = one; const b = o.c.getContext('2d')!, [a, r] = cell(i), x = X0 + a * CW, y = Y0 + r * CH;
    b.setTransform(o.c.width / W, 0, 0, o.c.height / H, 0, 0); b.save(); b.beginPath(); b.rect(x, y, CW, CH); b.clip(); b.fillStyle = sky(b); b.fillRect(x, y, CW, CH); square(b, i, x, y, d, who, k); b.restore();
  });
  if (o.each[SQUARES.length] !== inside) {
    o.each[SQUARES.length] = inside; const b = o.c.getContext('2d')!, x = X0 + CW, y = Y0 + CH, w = 9 * CW, h = 5 * CH; b.setTransform(o.c.width / W, 0, 0, o.c.height / H, 0, 0); b.save(); b.beginPath(); b.rect(x, y, w, h); b.clip();
    const im = pic('S8_tinsel_square'); if (im) b.drawImage(im, 1175 - 990, y - 100, 1980, 949); else { b.fillStyle = glow(b, W / 2, H / 2, 60, 800, '#5c6fae', '#2b2a63', '#171338'); b.fillRect(x, y, w, h); } b.fillStyle = 'rgba(22,14,52,.3)'; b.fillRect(x, y, w, h); paint(b); b.restore();
  }
  g.drawImage(board.c, 0, 0, W, H);
}
/** the lettering arrives a moment after the page, and a board painted before that is painted again */
function fontsIn() { try { return document.fonts.check("20px 'Lilita One'") && document.fonts.check('800 20px Nunito'); } catch { return true; } }

/** a deed, 400 wide and 500 tall, with a picture of the street and the rent that applies now picked out */
export function deed(g: G2, i: number, x: number, y: number, d: Deeds) {
  const q = SQUARES[i], st = q.g >= 0, u = st ? QUARTERS[q.g] : null, now = d[i] ? (st ? d[i].t : FARES.indexOf(rent(d, i))) : -1, im = view(i, 372, 112, light.on ? light.scale : 1);
  keep(g, ['deed', i, now, d[i] ? rent(d, i) : 0, !!im].join(), Math.round(x) - 10, Math.round(y) - 10, 424, 530, g => {
    g.translate(10, 10); g.fillStyle = 'rgba(8,4,30,.4)'; rr(g, 4, 12, 400, 500, 26); g.fill(); g.fillStyle = L(g, 0, 0, 400, 500, '#fffdf6', '#fdf0d6', '#f3dfb8'); rr(g, 0, 0, 400, 500, 26); g.fill(); g.strokeStyle = L(g, 0, 0, 400, 500, '#ffe08a', '#c98412', '#ffe08a', '#b87512'); g.lineWidth = 5; rr(g, 3, 3, 394, 494, 24); g.stroke();
    const c = u ? u.c : '#514a86'; g.save(); rr(g, 14, 14, 372, 178, 16); g.clip(); if (im) g.drawImage(im, 14, 14, 372, 112); else { g.translate(14, 14); g.save(); g.scale(372 / 168, 372 / 168); painted(g, i, 168); g.restore(); g.translate(-14, -14); }
    g.fillStyle = L(g, 0, 112, 0, 192, shade(c, 0.16), c, shade(c, -0.14)); g.fillRect(14, 112, 372, 80); g.fillStyle = L(g, 14, 0, 386, 0, '#d9961f', '#fff0b0', '#d9961f'); g.fillRect(14, 110, 372, 4); g.restore();
    g.fillStyle = u ? u.ink : '#fff'; g.textAlign = 'center'; g.font = `40px ${DISP}`; const s = Math.min(40, (40 * 346) / g.measureText(q.name).width); g.font = `${s}px ${DISP}`; g.fillText(q.name, 200, 152, 350); g.font = `800 23px ${TEXT}`; g.fillText(u ? `${u.name} Quarter` : 'Sleigh stop', 200, 181);
    const rows: [string, number][] = u ? [['Rent', u.rent[0]], ['', u.rent[1]], ['', u.rent[2]], ['', u.rent[3]], ['', u.rent[4]]] : [['1 stop', FARES[1]], ['2 stops', FARES[2]], ['3 stops', FARES[3]], ['All 4', FARES[4]]], gap = u ? 43 : 48;
    rows.forEach(([a, n], r) => { const yy = 228 + r * gap, on = u ? r === now : r + 1 === now; if (on) { g.fillStyle = L(g, 20, 0, 380, 0, '#ffd45a', '#ffeeb0'); rr(g, 20, yy - 30, 360, 41, 12); g.fill(); g.strokeStyle = '#d18f17'; g.lineWidth = 2; g.stroke(); } else if (r) { g.fillStyle = 'rgba(160,120,60,.22)'; g.fillRect(30, yy - 31, 340, 1.5); } if (a) { g.textAlign = 'left'; g.fillStyle = C.ink; g.font = `800 30px ${TEXT}`; g.fillText(a, 36, yy); } else if (r === STAR) tree(g, 56, yy + 7, 33, true); else for (let t = 0; t < r; t++) tree(g, 54 + t * 34, yy + 6, 37); g.textAlign = 'right'; g.fillStyle = C.ink; g.font = `34px ${DISP}`; g.fillText(String(on && u ? rent(d, i) : n), 364, yy + 1); });
    g.textAlign = 'center'; g.fillStyle = C.dim; g.font = `800 23px ${TEXT}`; if (u) g.fillText(`A tree costs ${treeCost(i)}`, 200, 436); else g.fillText('More stops, more rent', 200, 424); g.fillStyle = C.ink; g.font = `40px ${DISP}`; const t = String(q.price), tw = g.measureText(t).width; g.fillText(t, 218, 480); coin(g, 218 - tw / 2 - 26, 466, 18);
  });
}
/** a rubber stamp across a deed. t: seconds since it came down */
export function sold(g: G2, x: number, y: number, c: string, t: number) {
  if (t <= 0) return; const k = t < 0.16 ? 2.4 - t * 8.75 : 1; g.save(); g.translate(x, y); g.rotate(-0.2); g.scale(k, k); g.globalAlpha = Math.min(1, t * 8); keep(g, 'stamp' + c, -150, -55, 300, 110, g => { g.translate(150, 55); g.fillStyle = 'rgba(255,250,236,.93)'; rr(g, -142, -47, 284, 94, 16); g.fill(); g.strokeStyle = c; g.lineWidth = 7; g.stroke(); g.lineWidth = 2.5; rr(g, -131, -36, 262, 72, 9); g.stroke(); g.fillStyle = c; g.textAlign = 'center'; g.font = `68px ${DISP}`; g.fillText('SOLD!', 0, 24, 240); }); g.restore();
}

/** the start picture behind the lobby, a little darker so that the lists stand out */
export function backdrop(g: G2) {
  const im = pic('S8_tinsel'); keep(g, 'lobby' + !!im, 0, 0, W, H, g => { if (im) { g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H); } else paintStart(g); g.fillStyle = L(g, 0, 0, 0, H, 'rgba(29,20,64,.62)', 'rgba(29,20,64,.35)', 'rgba(29,20,64,.6)'); g.fillRect(0, 0, W, H); });
}
function paintStart(g: G2) {
  g.fillStyle = L(g, 0, 0, 0, H, '#3a2c7a', '#b06bb0', '#ffc2a0'); g.fillRect(0, 0, W, H); P(g, `M0 760 Q500 640 1000 760 T1920 700 V1080 H0Z`, '#efeaff'); g.save(); g.translate(900, 800); g.scale(3, 3); QUARTERS.slice(0, 3).forEach((q, i) => houses(g, i * 100, 0, 96, q.c, i)); g.restore(); tree(g, 1560, 830, 480, true); g.save(); sleigh(g, 1350, 960, 4); g.restore();
}
export const SCENE: StartScene = {
  art: 'S8_tinsel', paint: paintStart, music: TUNES.theme, snow: true,
  how: [['Throw and buy', 'Land on a street nobody owns and it can be yours. Say no, and everyone bids for it in secret.'], ['Plant trees', 'With two streets of a colour you can plant a tree on each. With all three, go right up to a star. Rents shoot up.'], ['Trade', "Offer deeds and coins to anyone from your phone, even when it isn't your go."], ['Keep secrets', 'Your coins are on your phone, and so is the colour you wish for. Every street you own in it is worth 150 more at the end.'], ['Win', 'When time is up there is one last round. Coins, deeds, trees and wishes all count.']],
};
