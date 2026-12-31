// The lake at night, the moths and the lantern boats, painted in code. Each picture is painted once and kept.
import type { G2 } from '../../party/stage';
import { dots, light } from '../../party/light';
import { path as P, oval as E, round as R, line as L, glow, shade, once } from '../../party/brush';
import { HUES } from '../list';
import { TALL, WIDE } from './rules';
export const OX = 102, OY = 172;
const INK = '#140c2c', store = new Map<string, HTMLCanvasElement>(), rnd = (i: number, k = 0) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
const sprite = (k: string, w: number, h: number, paint: (g: G2) => void) => { const z = light.on ? Math.max(1, light.scale * 1.25) : 2; return once(store, k + z, w * z, h * z, g => { g.scale(z, z); g.translate(w / 2, h / 2); paint(g); }); };

const WINGS = [['#c9b2ff', '#8d6be0', '#ffe9a8'], ['#7fe0c8', '#2f9c94', '#ff9ac2'], ['#ffb86a', '#e0563f', '#fff3c0']];
/** head down, about the middle of a box 100 across. k: moth, beetle, queen. up: wings up */
export function moth(g: G2, k: number, up: boolean, hurt = false) {
  const [a, b, c] = WINGS[k], z = k === 2 ? 1.22 : 1, u = up ? 1 : 0.62; g.save(); g.scale(z, z);
  if (k === 1) { // a beetle: a hard shell that opens over thin wings
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); if (up) { P(g, 'M4 -8 Q34 -34 42 -14 Q40 4 6 6Z', 'rgba(220,250,255,.75)', INK, 2.4); P(g, 'M3 -12 Q26 -30 26 -6 Q24 8 8 10Z', L(g, 0, -24, 20, 10, a, b), INK, 3); } else { P(g, 'M1 -16 Q26 -18 24 6 Q18 22 1 22Z', L(g, 0, -20, 20, 20, a, b), INK, 3); E(g, 12, -4, 4, 5, c); E(g, 10, 10, 3, 3.6, c); } P(g, 'M12 16 l12 8 M14 6 l14 4', '', INK, 3); g.restore(); }
  } else for (const s of [-1, 1]) { g.save(); g.scale(s * u, 1); P(g, 'M3 -4 C14 -36 44 -38 42 -16 C41 0 22 6 4 6Z', glow(g, 14, -12, 3, 40, shade(a, 0.35), a, b), INK, 3); P(g, 'M3 4 C22 4 32 14 25 25 C17 32 6 22 3 12Z', glow(g, 12, 12, 2, 24, a, b), INK, 3); E(g, 27, -17, 7.5, 7.5, INK); E(g, 27, -17, 5.6, 5.6, c); E(g, 27, -17, 2.4, 2.4, INK); E(g, 16, 16, 3.4, 3.4, c); if (k === 2) { E(g, 14, -11, 3.6, 3.6, c); E(g, 35, -7, 2.6, 2.6, c); } g.restore(); }
  E(g, 0, 0, 8.5, 20, INK); E(g, 0, 0, 6.4, 17.6, shade(b, -0.35)); for (const y of [-10, -4, 2]) P(g, `M-5 ${y} q5 3 10 0`, '', a, 2.2); E(g, 0, 15, 11.5, 10.5, INK); R(g, 0, 15, 9.6, 8.6, hurt ? '#ff7a8a' : shade(a, -0.1));
  for (const s of [-1, 1]) { P(g, `M${s * 4} 23 q${s * 4} 9 ${s * 11} 10`, '', INK, 3); E(g, s * 15, 33, 2.8, 2.8, INK); E(g, s * 4.6, 16, 4, 4.8, '#fff'); E(g, s * 4.3, 17.2, 2.2, 3, INK); } if (k === 2) P(g, 'M-9 5 l3 -7 3 5 3 -7 3 7 3 -5 3 7Z', '#ffd23f', INK, 2); g.restore();
}
export const mothPic = (k: number, up: boolean, hurt = false) => sprite(`m${k}${up}${hurt}`, 130, 110, g => moth(g, k, up, hurt));
export function lantern(g: G2, hue: string, x: number, y: number, z = 1, lit = true) { const c = lit ? hue : '#5a5672'; E(g, x, y, 15.5 * z, 17 * z, INK); E(g, x, y, 13 * z, 14.6 * z, lit ? glow(g, x, y + 2, 1, 17 * z, '#fffbe0', shade(hue, 0.55), hue) : c); for (const k of [-0.45, 0, 0.45]) P(g, `M${x + k * 13 * z} ${y - 12 * z} Q${x + k * 24 * z} ${y} ${x + k * 13 * z} ${y + 12 * z}`, '', shade(c, -0.3), 1.6); P(g, `M${x - 7 * z} ${y - 15 * z} h${14 * z} M${x - 7 * z} ${y + 15 * z} h${14 * z}`, '', '#ffd23f', 3.6 * z); }
/** a boat with an otter in it, about the middle of a box 150 across. twin: two lanterns */
export function boat(g: G2, hue: string, twin = false, lit = true) {
  E(g, 0, 44, 58, 8, 'rgba(2,4,24,.45)'); P(g, `M14 22 V-36 ${twin ? 'H-26 M14 -36 H30' : 'H-2'}`, '', INK, 8); P(g, `M14 22 V-36 ${twin ? 'H-26 M14 -36 H30' : 'H-2'}`, '', '#b07a44', 4.4); if (twin) { lantern(g, hue, -24, -20, 0.95); lantern(g, hue, 32, -20, 0.95); } else lantern(g, hue, -3, -19, 1.05, lit);
  E(g, -22, 8, 15.5, 15, INK); R(g, -22, 8, 13, 12.6, '#9a6a45'); for (const s of [-1, 1]) E(g, -22 + s * 11, -1, 4, 4, INK); E(g, -22, 13, 8, 6, '#f0d6b4'); E(g, -22, 10, 3, 2.3, INK); for (const s of [-1, 1]) { E(g, -22 + s * 5.6, 5, 2.4, 3, INK); E(g, -21.4 + s * 5.6, 4, 0.9, 1, '#fff'); } P(g, 'M-38 -1 Q-22 -19 -6 -1 Q-22 -7 -38 -1Z', hue, INK, 2.6);
  P(g, 'M-60 16 Q-30 27 0 27 Q30 27 60 16 Q52 44 30 46 H-30 Q-52 44 -60 16Z', L(g, 0, 16, 0, 46, shade(hue, 0.15), shade(hue, -0.4)), INK, 3.6); P(g, 'M-55 21 Q-30 32 0 32 Q30 32 55 21', '', '#ffe9b8', 3.6);
}
export const boatPic = (i: number, twin: boolean, lit = true) => sprite(`b${i}${twin}${lit}`, 150, 110, g => boat(g, HUES[i], twin, lit));
export const lampPic = (i: number) => sprite('l' + i, 50, 50, g => lantern(g, HUES[i], 0, 0, 1.1));
/** soft light round a lantern */
export const haloPic = (i: number) => sprite('o' + i, 240, 240, g => { E(g, 0, 0, 120, 120, glow(g, 0, 0, 4, 120, HUES[i] + '66', HUES[i] + '22', HUES[i] + '00')); });
export const sparkPic = (i: number) => sprite('s' + i, 30, 60, g => { P(g, 'M0 -26 Q9 -8 6 8 Q3 24 0 28 Q-3 24 -6 8 Q-9 -8 0 -26Z', L(g, 0, -26, 0, 28, '#ffffff', shade(HUES[i], 0.4), HUES[i] + '00')); E(g, 0, -12, 4, 8, '#fff'); });
export const dustPic = () => sprite('dust', 50, 50, g => { E(g, 0, 0, 22, 22, glow(g, 0, 0, 2, 22, 'rgba(255,120,170,.75)', 'rgba(255,80,150,.25)', 'rgba(255,80,150,0)')); for (let i = 0; i < 7; i++) E(g, Math.cos(i * 0.9) * 7, Math.sin(i * 0.9) * 7, 5.5, 5.5, i % 2 ? '#ff7ab0' : '#ffb4d2'); E(g, 0, 0, 6, 6, '#fff'); });

function ground(g: G2) {
  g.fillStyle = L(g, 0, 0, 0, 780, '#0a0a34', '#1b1658', '#3b2378', '#6a357e'); g.fillRect(0, 0, WIDE, TALL); for (let i = 0; i < 230; i++) { g.globalAlpha = 0.25 + rnd(i, 3) * 0.7; const r = 0.9 + rnd(i, 4) * 1.7; E(g, rnd(i, 1) * WIDE, rnd(i, 2) * 600, r, r, i % 7 ? '#fff' : '#ffe6a8'); } g.globalAlpha = 1;
  g.fillStyle = glow(g, 1420, 190, 30, 320, 'rgba(255,244,205,.35)', 'rgba(255,244,205,0)'); g.fillRect(1000, 0, 716, 560); R(g, 1420, 190, 72, 72, '#f6e8bf'); for (const [x, y, r] of [[-24, -14, 14], [18, 20, 18], [22, -28, 9], [-14, 32, 8]]) E(g, 1420 + x, 190 + y, r, r * 0.9, 'rgba(190,170,120,.35)');
  P(g, 'M0 700 L160 560 300 660 470 500 660 670 820 590 1010 690 1180 530 1370 670 1530 580 1716 690 V800 H0Z', '#2a1c5e'); P(g, 'M0 740 Q200 650 420 720 T860 710 T1290 720 T1716 690 V800 H0Z', '#1c1450'); for (let i = 0; i < 64; i++) { const x = rnd(i, 5) * WIDE, h = 40 + rnd(i, 6) * 60, y = 776; P(g, `M${x} ${y} l${-h * 0.24} 0 l${h * 0.13} ${-h * 0.4} h${-h * 0.07} l${h * 0.18} ${-h * 0.6} l${h * 0.18} ${h * 0.6} h${-h * 0.07} l${h * 0.13} ${h * 0.4}Z`, i % 2 ? '#120d3c' : '#171046'); }
  for (let i = 0; i < 9; i++) { const x = 90 + i * 190 + rnd(i, 7) * 60; P(g, `M${x} 776 v-17 l12 -10 12 10 v17Z`, '#0f0a32'); E(g, x + 12, 766, 3, 4, '#ffd87a'); }
  g.fillStyle = L(g, 0, 770, 0, TALL, '#3c2f86', '#1c2468', '#0c1244'); g.fillRect(0, 772, WIDE, TALL - 772); g.fillStyle = L(g, 1340, 0, 1500, 0, 'rgba(255,240,195,0)', 'rgba(255,240,195,.4)', 'rgba(255,240,195,0)'); for (let i = 0; i < 9; i++) g.fillRect(1420 - 70 + i * 3, 778 + i * 12, 140 - i * 6, 5); for (let i = 0; i < 70; i++) P(g, `M${rnd(i, 8) * WIDE} ${782 + rnd(i, 9) * 96} h${18 + rnd(i, 10) * 40}`, '', `rgba(190,180,255,${0.07 + rnd(i, 11) * 0.14})`, 2.6);
  for (const x of [20, 70, 1630, 1690]) for (let k = 0; k < 7; k++) { const X = x + (k - 3) * 11, h = 60 + rnd(k + x, 12) * 70; P(g, `M${X} ${TALL} q${(k - 3) * 2} ${-h * 0.6} ${(k - 3) * 4} ${-h}`, '', '#0a1636', 5); if (k % 2) E(g, X + (k - 3) * 4, TALL - h, 5, 14, '#3a2447'); }
}
let laid: HTMLCanvasElement | null = null, laidW = 0;
export function lake(g: G2) { const w = light.on ? dots(WIDE) : WIDE; if (!laid || laidW !== w) { laid = laid || document.createElement('canvas'); laid.width = laidW = w; laid.height = Math.round(w * TALL / WIDE); const q = laid.getContext('2d')!; q.scale(w / WIDE, w / WIDE); ground(q); } g.drawImage(laid, OX, OY, WIDE, TALL); }
export const pic = (g: G2, c: HTMLCanvasElement, x: number, y: number, w: number, h = w) => g.drawImage(c, x - w / 2, y - h / 2, w, h);
