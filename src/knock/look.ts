// The eight ornaments, painted in code. A body is painted once for each face it pulls and kept; arms, legs and scarf are drawn fresh, so everyone can run, swing and fall about cheaply.
// Everything is painted facing right, standing on 0,0.
import { path as P, oval as E, round as R, line as L, glow, shade, type G2 } from '../party/brush';
import { light } from '../party/light';
import { WHO } from './cast';
import type { Fig } from './engine';

export const HUES = ['#ff5a4d', '#3fb6ff', '#ffc933', '#4fd67c', '#ff86cf', '#a98bff', '#ff9440', '#e8f0ff'];
/** Tinsel and Holly: everyone on a side in shades of it */
export const TEAM = [['#ffcf40', '#ffb01f', '#ffe48a', '#f29a2e'], ['#45c96b', '#1fa85a', '#8fe08a', '#2fc7a0']];
export const hueOf = (i: number, side: number, teams: boolean) => (teams ? TEAM[side][Math.floor(i / 2) % 4] : HUES[i % 8]);
const INK = '#20131f';
type Face = 'calm' | 'blink' | 'cross' | 'hurt';
/** where the eyes go, how far apart, how big; and where the scarf is tied: how high, how wide */
const EYES: [number, number, number, number][] = [[14, -60, 13, 9], [6, -56, 13, 9], [12, -46, 13, 9], [10, -84, 11, 7], [6, -62, 10, 8], [8, -58, 14, 9], [24, -46, 9, 7], [6, -68, 13, 9]];
const NECK: [number, number][] = [[-26, 40], [-17, 30], [-17, 32], [-58, 27], [-34, 22], [-19, 34], [-24, 30], [-32, 31]];

function eyes(g: G2, i: number, f: Face) {
  const [x, y, d, r] = EYES[i];
  for (const s of [-1, 1]) { const X = x + s * d;
    if (f === 'blink') P(g, `M${X - r} ${y} q${r} ${r * 0.8} ${r * 2} 0`, '', INK, 3); else if (f === 'hurt') P(g, `M${X - r * 0.8} ${y - r * 0.8} L${X + r * 0.8} ${y + r * 0.8} M${X + r * 0.8} ${y - r * 0.8} L${X - r * 0.8} ${y + r * 0.8}`, '', INK, 3.5);
    else { E(g, X, y, r, r * 1.18, INK); E(g, X, y, r - 1.8, r * 1.18 - 1.8, '#fff'); E(g, X + r * 0.32, y + 1, r * 0.5, r * 0.64, INK); E(g, X + r * 0.48, y - r * 0.25, r * 0.2, r * 0.22, '#fff'); }
    if (f === 'cross') P(g, `M${X - r * 1.2} ${y - r * (s < 0 ? 1.7 : 1.0)} L${X + r * 1.2} ${y - r * (s < 0 ? 1.0 : 1.7)}`, '', INK, 4.5); }
}
const mouth = (g: G2, x: number, y: number, f: Face) => { if (f === 'hurt') E(g, x, y + 3, 7, 8, INK); else if (f === 'cross') { P(g, `M${x - 11} ${y} q11 -6 22 0 l-3 9 q-8 -3 -16 0Z`, '#fff', INK, 2.5); } else P(g, `M${x - 9} ${y} q9 8 18 0`, '', INK, 3); };

const BODY: ((g: G2, f: Face, c: string) => void)[] = [
  // ---- Duchess Brew: a round blue and white teapot, handle behind, spout in front ----
  (g, f, c) => { P(g, 'M-34 -62 C-74 -78 -78 -22 -36 -26', '', INK, 15); P(g, 'M-34 -62 C-74 -78 -78 -22 -36 -26', '', '#e9eefc', 9); P(g, 'M34 -34 C54 -36 50 -62 70 -72 L80 -62 C70 -50 66 -20 34 -16Z', L(g, 34, 0, 80, 0, '#f3f6ff', '#b9c6ea'), INK, 4);
    E(g, 0, -45, 47, 42, INK); R(g, 0, -45, 44, 39, '#e6ecfb'); g.save(); g.beginPath(); g.ellipse(0, -45, 44, 39, 0, 0, 7); g.clip(); P(g, 'M-50 -26 Q0 -8 50 -26 V-16 Q0 2 -50 -16Z', c); for (let k = -3; k < 4; k++) { E(g, k * 15, -20 + Math.abs(k) * -2, 3, 3, '#fff'); } g.restore();
    P(g, 'M-27 -80 Q0 -100 27 -80 Q0 -72 -27 -80Z', L(g, 0, -96, 0, -74, shade(c, 0.3), c), INK, 4); E(g, 0, -95, 8, 7, INK); R(g, 0, -95, 5.5, 4.8, '#ffd76a'); P(g, 'M-26 -68 q5 -10 14 -13', '', 'rgba(255,255,255,.95)', 5); eyes(g, 0, f); mouth(g, 15, -40, f); E(g, -4, -42, 6, 3.6, 'rgba(255,120,140,.5)'); E(g, 35, -42, 6, 3.6, 'rgba(255,120,140,.5)'); },
  // ---- Old Tock: brass alarm clock, two bells for ears ----
  (g, f, c) => { for (const s of [-1, 1]) { P(g, `M${s * 14} -84 L${s * 22} -96`, '', INK, 7); g.save(); g.translate(s * 23, -94); g.rotate(s * 0.5); P(g, 'M-17 4 A17 15 0 0 1 17 4Z', L(g, -14, 0, 14, 0, '#ffe59a', c, shade(c, -0.35)), INK, 4); g.restore(); } P(g, 'M0 -86 V-108', '', INK, 5); E(g, 0, -107, 7, 6, INK); R(g, 0, -107, 4.6, 4, '#d8dce8');
    E(g, 0, -48, 43, 43, INK); R(g, 0, -48, 40, 40, c); E(g, 0, -48, 32, 32, shade(c, -0.45)); E(g, 0, -48, 30, 30, glow(g, -8, -58, 4, 38, '#fffdf2', '#f3e6c4')); for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; P(g, `M${Math.cos(a) * 25} ${-48 + Math.sin(a) * 25} L${Math.cos(a) * 28} ${-48 + Math.sin(a) * 28}`, '', k % 3 ? '#b59a62' : INK, k % 3 ? 2 : 3.4); }
    eyes(g, 1, f); P(g, 'M6 -46 q4 5 0 9', '', '#c8452f', 3.4); P(g, 'M-6 -33 L6 -35 L18 -32', '', INK, 4); if (f === 'hurt') E(g, 6, -31, 5, 5, INK); P(g, 'M-32 -66 q6 -12 16 -16', '', 'rgba(255,255,255,.8)', 4); },
  // ---- Pom: a knitted hat with nobody in it ----
  (g, f, c) => { E(g, 0, -92, 19, 18, INK); R(g, 0, -92, 16, 15, '#fff4e6'); for (let k = 0; k < 14; k++) { const a = k * 0.45; P(g, `M${Math.cos(a) * 11} ${-92 + Math.sin(a) * 10} l${Math.cos(a) * 7} ${Math.sin(a) * 7}`, '', '#e6d3c3', 2.5); }
    P(g, 'M-41 -18 C-44 -62 -22 -80 0 -80 C22 -80 44 -62 41 -18Z', L(g, -40, 0, 42, 0, shade(c, 0.25), c, shade(c, -0.35)), INK, 4); g.save(); g.clip(new Path2D('M-41 -18 C-44 -62 -22 -80 0 -80 C22 -80 44 -62 41 -18Z')); for (let y = -76; y < -20; y += 9) for (let x = -44; x < 46; x += 10) P(g, `M${x} ${y} l5 5 l5 -5`, '', 'rgba(255,255,255,.17)', 2.6); P(g, 'M-46 -70 l10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8', '', '#fff4e6', 4); g.restore();
    P(g, 'M-45 -24 Q0 -14 45 -24 Q50 -8 43 -2 Q0 8 -43 -2 Q-50 -8 -45 -24Z', L(g, -44, 0, 44, 0, '#fffaf0', '#dcc8b8'), INK, 4); for (let k = -4; k < 5; k++) P(g, `M${k * 9.5} ${-17 + Math.abs(k) * -0.8} V${1 - Math.abs(k)}`, '', 'rgba(120,80,70,.32)', 3); eyes(g, 2, f); mouth(g, 12, -31, f); },
  // ---- Sir Crackjaw: tall hat, moustache, and that jaw ----
  (g, f, c) => { P(g, 'M-26 -4 L-23 -60 H25 L28 -4Z', L(g, -26, 0, 28, 0, shade(c, 0.2), c, shade(c, -0.4)), INK, 4); P(g, 'M-24 -20 H27', '', INK, 9); P(g, 'M-24 -20 H27', '', '#2c2a3c', 5); B4(g, 1, -20); for (const y of [-34, -46]) for (const x of [-11, 13]) R(g, x, y, 3.6, 3.6, '#ffd76a'); P(g, 'M-34 -54 q-6 -9 6 -11 h12 v10Z M36 -54 q6 -9 -6 -11 h-12 v10Z', '#ffd76a', INK, 3);
    P(g, 'M-25 -94 H29 V-66 Q29 -56 18 -56 H-14 Q-25 -56 -25 -66Z', L(g, -25, 0, 29, 0, '#ffe0bd', '#f0b98a', '#c98a5e'), INK, 4); P(g, `M-8 -66 H27 V${f === 'cross' ? -48 : f === 'hurt' ? -44 : -56} Q10 -${f === 'cross' ? 42 : 52} -8 ${f === 'cross' ? -48 : -56}Z`, '#fff', INK, 3.4); for (const x of [2, 10, 18]) P(g, `M${x} -66 V${f === 'cross' ? -47 : -56}`, '', INK, 2); P(g, 'M10 -71 C0 -80 -16 -76 -18 -66 C-8 -64 4 -64 10 -68 C16 -64 28 -64 36 -66 C34 -77 20 -80 10 -71Z', '#f8f4ee', INK, 3);
    P(g, 'M-29 -94 L-26 -128 Q2 -138 30 -128 L33 -94 Q2 -84 -29 -94Z', L(g, -28, 0, 32, 0, '#3a3650', '#211d33'), INK, 4); P(g, 'M-29 -99 Q2 -89 33 -99', '', '#ffd76a', 5); P(g, 'M2 -124 l4 8 9 1 -7 6 2 9 -8 -4 -8 4 2 -9 -7 -6 9 -1Z', '#ffd76a', shade('#ffd76a', -0.5), 1.5); eyes(g, 3, f); },
  // ---- Wick: a candle that has burnt a little ----
  (g, f, c) => { E(g, 0, -5, 36, 9, INK); E(g, 0, -6, 33, 7, L(g, -33, 0, 33, 0, '#ffe59a', '#d9a03b', '#80560f')); P(g, 'M-25 -8 L-24 -80 Q-22 -88 -10 -87 Q2 -92 12 -86 Q26 -88 26 -78 L27 -8 Q0 2 -25 -8Z', L(g, -26, 0, 28, 0, '#fffdf4', c, shade(c, -0.3)), INK, 4); P(g, 'M-24 -78 q2 16 -1 26 q7 7 9 -5 q1 -16 2 -20Z M26 -78 q-3 10 -1 18 q-7 4 -8 -6 q0 -8 -1 -14Z', '#fffef8', 'rgba(140,110,70,.45)', 2); E(g, 1, -84, 21, 5, '#ffeeb8'); P(g, 'M1 -85 q-1 -6 2 -9', '', INK, 4); eyes(g, 4, f); mouth(g, 7, -46, f); E(g, -10, -48, 5, 3.4, 'rgba(255,130,90,.45)'); E(g, 22, -48, 4, 3.4, 'rgba(255,130,90,.45)'); },
  // ---- Flurry: a snow globe with a little house inside ----
  (g, f, c) => { P(g, 'M-36 -20 H36 L42 -2 H-42Z', L(g, -40, 0, 40, 0, '#c98a4c', '#8a5a2c', '#4f3216'), INK, 4); P(g, 'M-24 -10 H24', '', '#ffd76a', 4); E(g, 0, -54, 44, 42, INK); E(g, 0, -54, 41, 39, glow(g, -12, -72, 4, 62, '#f4fdff', c, shade(c, -0.45))); g.save(); g.beginPath(); g.ellipse(0, -54, 41, 39, 0, 0, 7); g.clip(); E(g, 0, -14, 52, 19, '#fff'); P(g, 'M-32 -26 v-14 l10 -9 10 9 v14Z', '#b8443c'); P(g, 'M-35 -39 l13 -12 13 12Z', '#fff'); P(g, 'M34 -26 l-9 0 9 -22 9 22Z', '#2f8a56'); g.restore(); eyes(g, 5, f); mouth(g, 9, -40, f); for (const [x, y] of [[-26, -70], [-14, -82], [24, -78], [34, -58], [-34, -52], [4, -84]]) E(g, x, y, 2.6, 2.6, '#fff'); P(g, 'M-33 -66 q6 -16 20 -21', '', 'rgba(255,255,255,.9)', 5); },
  // ---- Skitter: a tin mouse with a key in its back ----
  (g, f, c) => { P(g, 'M-38 -14 q-22 2 -26 -14 q-2 -10 6 -12', '', INK, 7); P(g, 'M-38 -14 q-22 2 -26 -14 q-2 -10 6 -12', '', '#f0a0a8', 3.5); P(g, 'M-42 -6 C-46 -44 -20 -58 6 -56 C30 -54 46 -36 56 -22 C52 -8 40 -4 20 -4Z', L(g, 0, -58, 0, 0, shade(c, 0.45), c, shade(c, -0.4)), INK, 4); for (const [x, y] of [[-30, -14], [-14, -10], [4, -9], [22, -10]]) E(g, x, y, 2.4, 2.4, shade(c, -0.55)); P(g, 'M-8 -54 Q-14 -30 -6 -6', '', 'rgba(30,20,40,.35)', 2.5);
    for (const [x, y, r] of [[-2, -60, 14], [20, -58, 13]] as const) { E(g, x, y, r + 2, r + 2, INK); R(g, x, y, r, r, c); E(g, x + 1, y + 1, r * 0.6, r * 0.6, '#f0a0a8'); } eyes(g, 6, f); E(g, 57, -23, 6, 5.5, INK); E(g, 56, -24.5, 3.4, 3, '#ff8f9c'); P(g, 'M46 -18 l16 3 M45 -14 l13 7', '', INK, 1.8); if (f === 'cross') P(g, 'M34 -16 h12 l-2 7 h-8Z', '#fff', INK, 2); P(g, 'M-30 -36 q8 -12 22 -14', '', 'rgba(255,255,255,.7)', 4); },
  // ---- Prickle: a cactus in a pot ----
  (g, f, c) => { for (const [d, w] of [['M-24 -52 C-48 -50 -48 -66 -46 -76', 19], ['M26 -46 C48 -46 48 -58 46 -68', 17]] as const) { P(g, d, '', INK, w + 6); P(g, d, '', c, w); P(g, d, '', 'rgba(255,255,255,.18)', 4); } P(g, 'M-27 -24 V-76 C-27 -110 29 -110 29 -76 V-24Z', L(g, -27, 0, 30, 0, shade(c, 0.35), c, shade(c, -0.4)), INK, 4); for (const x of [-13, 1, 15]) P(g, `M${x} -28 V-96`, '', 'rgba(10,50,30,.28)', 3); for (const [x, y] of [[-20, -88], [-20, -40], [-6, -100], [10, -101], [22, -90], [23, -44], [-48, -78], [47, -72], [1, -36]]) P(g, `M${x - 4} ${y - 4} l8 8 M${x + 4} ${y - 4} l-8 8`, '', '#f6f3d8', 2);
    P(g, 'M-34 -30 H36 L31 -2 H-29Z', L(g, -32, 0, 34, 0, '#ef9a63', '#c9683a', '#7f3a1c'), INK, 4); P(g, 'M-38 -38 H40 V-27 H-38Z', L(g, -36, 0, 38, 0, '#f7ab78', '#d47443', '#8d4422'), INK, 4); P(g, 'M12 -103 q-6 -12 2 -16 q3 5 7 0 q3 6 7 5 q-3 12 -10 14Z', '#ff7fb0', INK, 2.6); eyes(g, 7, f); mouth(g, 7, -52, f); },
];
function B4(g: G2, x: number, y: number) { P(g, `M${x - 6} ${y - 6} h12 v12 h-12Z`, '#ffd76a', INK, 2.4); }

const SX = 190, SY = 176, OX = 95, OY = 150, store = new Map<string, HTMLCanvasElement>();
function body(i: number, f: Face, px: number) {
  const k = i + f + px; let c = store.get(k); if (c) return c; c = document.createElement('canvas'); c.width = Math.ceil(SX * px); c.height = Math.ceil(SY * px); const g = c.getContext('2d')!; g.scale(px, px); g.translate(OX, OY); g.lineJoin = 'round'; BODY[i](g, f, WHO[i].colour); store.set(k, c); if (store.size > 90) store.delete(store.keys().next().value!); return c;
}
const limb = (g: G2, x0: number, y0: number, x1: number, y1: number, bend: number, c: string, w: number) => { const mx = (x0 + x1) / 2 + (y1 - y0) * bend, my = (y0 + y1) / 2 - (x1 - x0) * bend; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
const dot = (g: G2, x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, a + 2.5, b + 2.5, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };

/** how much to swell the strokes on a small screen */
export interface Draw { px: number; now: number; hue: string; me?: boolean }
type XY = [number, number];
export function figure(g: G2, f: Fig, d: Draw) {
  const W = WHO[f.who], now = d.now / 1000, seed = f.who * 1.7, [ny, nw] = NECK[f.who], reach = W.reach, out = 40 + nw * 0.4;
  let lean = 0, sx = 1, sy = 1, up = 0, face: Face = Math.sin(now * 1.3 + seed) > 0.985 ? 'blink' : 'calm', spin = 0;
  const sh = ny - 6; let h1: XY = [nw + 12, ny + 14], h2: XY = [-nw - 8, ny + 14], f1: XY = [15, 0], f2: XY = [-15, 0]; const k = Math.min(1, f.pt / 0.12), late = Math.max(0, 1 - Math.max(0, f.pt - 0.2) * 4);
  switch (f.pose) {
    case 'stand': { const b = Math.sin(now * 3 + seed); sy = 1 + b * 0.015; h1[1] += b * 2; h2[1] -= b * 2; break; }
    case 'run': { const c = now * (9 + W.run / 90), s = Math.sin(c), q = Math.cos(c); lean = 0.13; up = Math.abs(q) * 6; f1 = [s * 25, -Math.max(0, q) * 16]; f2 = [-s * 25, -Math.max(0, -q) * 16]; h1 = [nw + 8 - s * 18, ny + 6 - Math.abs(s) * 8]; h2 = [-nw - 4 + s * 18, ny + 6 - Math.abs(s) * 8]; break; }
    case 'air': case 'tired': { const v = Math.max(-1, Math.min(1, f.vy / 700)); sy = 1.05 - Math.abs(v) * 0.03; sx = 2 - sy; lean = f.vx * f.face * 0.00018; f1 = [17, v < 0 ? 2 : -10]; f2 = [-13, v < 0 ? 12 : -2]; h1 = [nw + 14, ny - 18 - v * 14]; h2 = [-nw - 12, ny - 18 - v * 14]; if (f.pose === 'tired') { spin = Math.sin(now * 9) * 0.22; face = 'hurt'; } break; }
    case 'stun': spin = Math.max(-1, Math.min(1, f.vx * f.face * 0.0004)) + Math.sin(now * 22 + seed) * 0.12; if (Math.hypot(f.vx, f.vy) > 900) spin = now * 16 * Math.sign(f.vx * f.face || 1); face = 'hurt'; f1 = [26, -14]; f2 = [-20, -4]; h1 = [nw + 22, ny - 22]; h2 = [-nw - 20, ny - 18]; break;
    case 'dizzy': lean = Math.sin(now * 5) * 0.16; face = 'hurt'; h1[1] += 10; h2[1] += 10; break;
    case 'guard': sy = 0.92; sx = 1.05; h1 = [nw + 6, ny - 12]; h2 = [nw - 6, ny + 2]; face = 'cross'; break;
    case 'dodge': spin = f.vx * f.face >= 0 ? now * 14 : -now * 14; up = 8; break;
    case 'hang': h1 = [nw + 4, -W.h * 0.8]; h2 = [nw - 14, -W.h * 0.8]; f1 = [10, 10 + Math.sin(now * 5) * 4]; f2 = [-12, 12 - Math.sin(now * 5) * 4]; lean = -0.08; break;
    case 'wind': { const w = Math.min(1, f.wind / 0.6); lean = -0.16 * w; sy = 1 - 0.07 * w; sx = 1 + 0.05 * w; face = 'cross'; h1 = [-nw - 20 * w, ny - 14 + Math.sin(now * 60) * 2 * w]; h2 = [nw + 14, ny]; f1[0] = 20; f2[0] = -20; break; }
    case 'jab': h1 = [nw + 16 + (out + 6) * k * late, ny - 10]; lean = 0.08 * late; face = 'cross'; break;
    case 'side': case 'cane': h1 = [nw + 14 + (out + 24) * reach * k * late, ny - 10 + (1 - k) * -40]; h2 = [-nw - 18, ny]; lean = 0.2 * late; f1[0] = 28 * late + 10; face = 'cross'; break;
    case 'bigside': h1 = [-nw - 22 + (nw * 2 + 90 * reach) * k * late, ny - 20 + Math.sin(k * 3.1) * -26]; h2 = [-nw - 22, ny + 4]; lean = -0.15 + 0.46 * k * late; f1[0] = 34; f2[0] = -24; face = 'cross'; break;
    case 'up': case 'bigup': case 'leap': { const z = f.pose === 'bigup' ? 26 : 8; h1 = [16, ny - 20 - (W.h * 0.72 + z) * k * late]; h2 = f.pose === 'up' ? [-nw - 8, ny + 14] : [-10, ny - 24 - (W.h * 0.66 + z) * k * late]; sy = 1 + 0.12 * k * late; sx = 1 - 0.07 * k * late; face = 'cross'; if (f.pose === 'leap') { spin = f.pt < 0.34 ? f.pt * 18.5 : 0; f1 = [8, 8]; f2 = [-8, 12]; } break; }
    case 'down': case 'bigdown': { const z = f.pose === 'bigdown' ? 62 : 34, c = f.pose === 'bigdown' ? f.pt * 26 : 0; sy = 0.84; sx = 1.1; f1 = [22 + z * k * late * (c ? Math.cos(c) : 1), -5]; f2 = [-22 - z * k * late * (c ? Math.cos(c) : 1), -5]; face = 'cross'; break; }
    case 'stamp': f1 = [9, 16]; f2 = [-9, 16]; sy = 1.08; h1 = [nw + 14, ny - 34]; h2 = [-nw - 12, ny - 34]; face = 'cross'; break;
    case 'crunch': { const c = f.pt / (0.42 * W.slow); lean = c < 1 ? -0.34 * c : 0.36 * Math.max(0, 1.6 - c * 0.6); sy = c < 1 ? 1 + c * 0.12 : 0.92; face = 'cross'; h1 = [nw + 26, ny - 30 + (c > 1 ? 34 : 0)]; h2 = [nw + 6, ny - 34 + (c > 1 ? 40 : 0)]; break; }
    case 'roll': case 'zip': spin = f.pt > 0.17 && (f.pose === 'roll' ? f.pt < 0.8 : false) ? f.pt * 17 : 0; lean = f.pose === 'zip' ? 0.24 : 0; if (f.pose === 'zip') sx = f.pt > 0.18 ? 1.14 : 0.93; face = 'cross'; if (spin) { f1 = [8, -6]; f2 = [-8, -6]; h1 = [nw, ny]; h2 = [-nw, ny]; } break;
    case 'ring': sx = 1 + Math.sin(now * 70) * 0.05; face = 'cross'; h1 = [nw + 20, ny - 30]; h2 = [-nw - 18, ny - 30]; break;
    default: face = 'cross'; h1 = [nw + 42, ny - 12]; lean = f.pose === 'steam' ? -0.1 : 0.08;
  }
  g.save(); g.translate(f.x, f.y - up); g.scale(f.face, 1); g.lineCap = 'round'; if (spin) { g.translate(0, -W.h * 0.48); g.rotate(spin); g.translate(0, W.h * 0.48); }
  const hip = -14, boot = shade(W.colour, -0.55);
  limb(g, -10, hip, f2[0], f2[1] - 7, 0.12, INK, 9); limb(g, 10, hip, f1[0], f1[1] - 7, -0.12, INK, 9);
  dot(g, f2[0] + 4, f2[1] - 6, 12, 6.5, boot); dot(g, f1[0] + 4, f1[1] - 6, 12, 6.5, boot);
  limb(g, -nw + 4, sh, h2[0], h2[1], 0.2, INK, 8); dot(g, h2[0], h2[1], 9, 9, shade(d.hue, -0.12));
  g.save(); g.translate(0, -8); g.rotate(lean); g.scale(sx, sy); g.drawImage(body(f.who, face, d.px), -OX, -OY, SX, SY);
  // a flame that is never still, bells that ring, a key that turns
  if (f.who === 4) { const q = Math.sin(now * 17) * 3 - f.vx * f.face * 0.012, z = f.pose === 'flame' || f.wind ? 1.5 : 1; g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(-9 * z, -96); g.quadraticCurveTo(-12 * z + q, -112 * 1, 2 + q * 1.6, -96 - 34 * z); g.quadraticCurveTo(14 * z + q, -112, 11 * z, -96); g.quadraticCurveTo(2, -84, -9 * z, -96); g.fill(); g.fillStyle = '#ffe07a'; g.beginPath(); g.ellipse(1 + q * 0.4, -99, 5 * z, 10 * z, 0, 0, 7); g.fill(); }
  if (f.who === 6) { const q = Math.cos(now * (f.pose === 'zip' ? 40 : 4 + Math.abs(f.vx) * 0.03)); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(-22, -50); g.lineTo(-30, -68); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#ffd76a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-32 + s * 9 * q, -72 + s * 4 * q, Math.max(1.5, Math.abs(8 * q)), 7, 0.4, 0, 7); g.stroke(); } }
  // the scarf: whose is whose
  g.strokeStyle = INK; g.lineWidth = 15; g.beginPath(); g.moveTo(-nw, ny); g.quadraticCurveTo(0, ny + 11, nw, ny); g.stroke(); const wave = Math.sin(now * 8 + seed) * 5, tx = -nw - 26 - Math.min(26, Math.abs(f.vx) * 0.05), ty = ny + 14 - Math.min(20, Math.abs(f.vx) * 0.035) - Math.max(-24, Math.min(24, f.vy * 0.03)) + wave; g.lineWidth = 14; g.beginPath(); g.moveTo(-nw + 2, ny); g.quadraticCurveTo(-nw - 12, ny - 2, tx, ty); g.stroke();
  g.strokeStyle = d.hue; g.lineWidth = 9; g.beginPath(); g.moveTo(-nw + 2, ny); g.quadraticCurveTo(-nw - 12, ny - 2, tx, ty); g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(-nw, ny); g.quadraticCurveTo(0, ny + 11, nw, ny); g.stroke(); g.restore();
  limb(g, nw - 6, sh, h1[0], h1[1], f.pose === 'jab' || f.pose === 'side' ? 0.05 : -0.2, INK, 8);
  if (f.has) held(g, f.has, h1[0], h1[1], f.pose === 'cane' ? 1.5 * k * late - 0.6 : -0.25); dot(g, h1[0], h1[1], 10, 10, d.hue); g.restore();
}
function held(g: G2, k: string, x: number, y: number, a: number) { g.save(); g.translate(x, y); g.rotate(a); if (k === 'cane') cane(g); else { g.translate(6, -4); cracker(g); } g.restore(); }
export function cane(g: G2) { const d = 'M0 14 V-58 C0 -84 34 -84 34 -58'; P(g, d, '', INK, 15); P(g, d, '', '#fff', 10); g.save(); g.setLineDash([8, 9]); P(g, d, '', '#e0353b', 10); g.restore(); }
export function cracker(g: G2) { P(g, 'M-34 -11 l12 5 h44 l12 -5 v22 l-12 -5 h-44 l-12 5Z', L(g, 0, -11, 0, 11, '#ff7a6b', '#d32638', '#8c1226'), INK, 3); P(g, 'M-12 -7 V7 M12 -7 V7', '', '#ffd76a', 4); }
export function pie(g: G2) { P(g, 'M-26 -14 L-19 0 H19 L26 -14Z', L(g, -26, 0, 26, 0, '#e8edf5', '#9aa4b5'), INK, 3); E(g, 0, -16, 28, 10, INK); E(g, 0, -17, 25, 8, '#e0a456'); P(g, 'M0 -24 l3 5 6 0 -4 4 1 5 -6 -3 -6 3 1 -5 -4 -4 6 0Z', '#fff3d6', '#a8702c', 1.5); }
/** out of lives, not out of the fun */
export function bird(g: G2, f: Fig, d: Draw) {
  g.save(); g.translate(f.x, f.y); g.scale(f.face, 1); const w = Math.sin(d.now / 45) * 16; dot(g, 0, 0, 23, 20, '#8a5c3c'); E(g, 7, 5, 15, 13, d.hue); P(g, 'M21 -5 l13 4 -12 5Z', '#ffc84a', INK, 2.5); E(g, 12, -8, 3.6, 4, INK); P(g, `M-6 -4 Q-26 ${-14 - w} -34 ${-4 - w * 1.4} Q-22 ${6 - w * 0.3} -4 6Z`, '#6f452a', INK, 3); if (!f.load) { dot(g, 3, 29, 11, 10, '#f7fbff'); } g.restore();
}
/** head and shoulders for a card, or for a button */
const faces = new Map<string, string>();
export function portrait(i: number, hue: string, size = 160): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!; g.scale(size / 160, size / 160); g.translate(78, 142); const z = 1.02; g.scale(z, z);
  figure(g, { rid: '', who: i, side: 0, x: 0, y: 0, vx: 0, vy: 0, face: 1, wob: 0, lives: 1, pose: 'stand', pt: 0, inv: false, guard: 100, dizzy: false, has: '', bird: false, gone: false, wind: 0, load: 0 }, { px: (size / 160) * z, now: 1000, hue }); return c;
}
export function faceUrl(i: number, hue: string) { const k = i + hue; let u = faces.get(k); if (!u) faces.set(k, (u = portrait(i, hue, 220).toDataURL())); return u; }
/** how finely to paint a body: exactly as the screen shows it */
export const fine = (scale: number) => Math.max(0.4, Math.min(2.5, Math.round((light.on ? light.scale : scale) * 20) / 20));
