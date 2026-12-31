// The animals, the beasts and the things on the way, painted in code. Each picture is painted once at the size the screen shows it (sprite), then only put down.
import { path as P, oval as E, round as B, line as L, glow, shade, type G2 } from '../party/brush';
import { WHO } from './cast';
import type { Kind } from './track';
export const INK = '#1d1430', HUES = ['#ff5a4d', '#3fb6ff', '#5bd66b', '#ffc84a', '#c77dff', '#ff8fc4', '#3fe0d0', '#ff9a3c'], SIDE = ['#ff5a4d', '#4fd06a'];

// ---------- keeping pictures ----------
interface Kept { c: HTMLCanvasElement; z: number }
const kept = new Map<string, Kept>(); let dots = 0;
/** x0, y0, w, h: the box round the picture, in the world's measure. z: screen dots to one of the world's */
export function sprite(g: G2, key: string, x0: number, y0: number, w: number, h: number, z: number, paint: (g: G2) => void) {
  const q = Math.max(0.15, Math.round(z * 50) / 50), k = key + '@' + q; let s = kept.get(k);
  if (!s) { const c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q); const p = c.getContext('2d')!; p.scale(q, q); p.translate(-x0, -y0); p.lineJoin = p.lineCap = 'round'; paint(p); s = { c, z: q }; dots += c.width * c.height; } else kept.delete(k);
  kept.set(k, s); while (dots > 9e6 && kept.size > 60) { const [old, o] = kept.entries().next().value!; kept.delete(old); dots -= o.c.width * o.c.height; o.c.width = 0; }
  g.drawImage(s.c, x0, y0, s.c.width / q, s.c.height / q);
}
const limb = (g: G2, w: number, c: string, ...p: number[]) => { for (const [t, col] of [[w + 7, INK], [w, c]] as const) { g.strokeStyle = col; g.lineWidth = t; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length === 6) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else g.lineTo(p[2], p[3]); g.stroke(); } };
const boot = (g: G2, x: number, y: number, c: string, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); P(g, 'M-11 -13 h13 q3 6 13 7 q8 2 6 11 h-32 q-3 -10 0 -18Z', c, INK, 4); P(g, 'M-12 4 h34', '', '#fff', 5); g.restore(); };

function tail(g: G2, i: number, sway: number) {
  const w = WHO[i], f = w.fur, d = w.dark; g.save(); g.translate(-16, -30); g.rotate(sway); switch (w.tail) {
    case 'bush': P(g, 'M4 4 C-40 14 -58 -16 -44 -50 C-38 -74 -8 -70 -12 -48 C-14 -34 -30 -34 -22 -18 C-14 -4 0 -14 4 4Z', L(g, -50, -60, 0, 0, shade(f, 0.25), f, d), INK, 5); P(g, 'M-36 -30 q-4 -26 12 -28', '', 'rgba(255,255,255,.35)', 6); break;
    case 'ring': for (let k = 6; k >= 0; k--) { const x = -k * 10, y = 4 - k * k * 0.9; E(g, x, y, 17, 15, INK); } for (let k = 6; k >= 0; k--) E(g, -k * 10, 4 - k * k * 0.9, 13.5, 11.5, k % 2 ? '#f1b48a' : f); break;
    case 'scales': P(g, 'M6 10 Q-30 16 -66 -12 Q-34 -14 2 -14Z', L(g, -60, 0, 0, 0, d, f), INK, 5); for (let k = 0; k < 4; k++) P(g, `M${-8 - k * 13} ${-9 - k * 1} q-7 8 -2 ${17 - k * 3}`, '', d, 3.5); break;
    case 'thick': P(g, 'M6 8 Q-34 18 -62 -8 Q-34 -4 0 -14Z', L(g, -60, 0, 0, 0, d, f), INK, 5); break; case 'thin': limb(g, 6, shade(f, -0.1), 0, 0, -26, 12, -48, -8); break; default: B(g, -8, -2, 15, 14, INK); B(g, -8, -2, 11, 10.5, w.belly === '#22262e' ? '#eceff4' : '#ffffff');
  } g.restore();
}
export type Mood = 'ok' | 'glad' | 'ouch' | 'go';
/** the head, its middle at 0,0 and about 60 across, looking right */
export function head(g: G2, i: number, mood: Mood) {
  const w = WHO[i], f = w.fur, d = w.dark; const ear = (x: number, y: number, a: number, back: boolean) => { g.save(); g.translate(x, y); g.rotate(a); switch (w.ear) {
    case 'long': P(g, 'M-8 4 Q-13 -40 0 -52 Q13 -40 8 4Z', back ? d : f, INK, 4.5); if (!back) P(g, 'M-3 0 Q-6 -30 0 -40 Q6 -30 3 0Z', '#f3b7a4'); break; case 'tuft': P(g, 'M-10 4 Q-10 -20 0 -40 Q10 -20 10 4Z', back ? d : f, INK, 4.5); P(g, 'M0 -40 l-6 -12 M0 -40 l3 -14 M0 -40 l9 -9', '', d, 4); break;
    case 'round': B(g, 0, -6, 15, 15, INK); B(g, 0, -6, 11.5, 11.5, back ? d : '#fff3e4'); E(g, 1, -5, 6, 6, d); break; case 'plates': P(g, 'M-7 4 Q-10 -20 3 -24 Q13 -12 7 4Z', back ? d : shade(f, 0.15), INK, 4.5); break; default: B(g, 0, -2, 11, 11, INK); B(g, 0, -2, 7.8, 7.8, back ? d : shade(f, -0.1)); } g.restore(); };
  ear(w.ear === 'long' ? 0 : 6, -20, w.ear === 'long' ? -0.35 : 0.25, true); P(g, 'M-29 2 C-31 -24 -10 -32 8 -28 C24 -25 28 -10 38 0 C44 8 36 17 24 17 C14 28 -26 28 -29 2Z', glow(g, -8, -14, 4, 52, shade(f, 0.28), f, shade(f, -0.22)), INK, 5);
  if (i === 6) { P(g, 'M-27 -4 C-24 -26 -4 -31 9 -27 C22 -24 27 -10 36 0 C30 4 10 -2 -6 -6 C-14 -8 -22 -6 -27 -4Z', '#f7f9fc'); P(g, 'M-20 -8 C-8 -20 12 -20 27 -7 C12 -4 -4 -2 -20 -8Z', '#22262e'); P(g, 'M-26 4 C-10 -2 14 2 32 8 C36 14 28 17 22 16 C12 25 -22 24 -26 4Z', '#eef1f6'); }
  if (i === 5) { P(g, 'M4 -26 C12 -26 20 -22 22 -14 C14 -12 8 -18 4 -26Z', '#fff3e4'); P(g, 'M-6 8 C2 -2 22 0 38 4 C42 12 32 16 24 16 C14 24 -4 22 -6 8Z', '#fff3e4'); P(g, 'M-2 2 q4 10 -4 20', '', d, 6); } else if (i === 7) { P(g, 'M-16 -14 C-4 -22 18 -20 27 -6 C16 -1 -4 0 -16 -14Z', d); P(g, 'M2 9 C12 2 28 4 38 4 C42 12 32 17 24 16 C14 22 4 20 2 9Z', '#fffaf0'); } else if (i !== 6) P(g, 'M-2 10 C8 0 26 2 38 4 C42 12 32 17 24 16 C14 24 0 23 -2 10Z', i === 2 ? shade(w.belly, -0.06) : w.belly);
  if (w.ear === 'plates') { for (let k = 0; k < 4; k++) P(g, `M${-26 + k * 11} ${-7 - k * 5} q7 -9 ${13 - k} -2`, '', d, 3.5); }
  ear(w.ear === 'long' ? -9 : -11, -21, w.ear === 'long' ? -0.75 : -0.35, false);
  B(g, 38, 2, 7, 6, INK); E(g, 36, 0, 2.4, 1.8, '#fff'); const ex = 13, ey = -7;
  if (mood === 'ouch') { P(g, `M${ex - 7} ${ey - 6} l12 6 l-12 6`, '', INK, 5); P(g, 'M18 13 q6 -7 12 -1', '', INK, 4); } else if (mood === 'glad') { P(g, `M${ex - 8} ${ey + 3} q8 -13 16 0`, '', INK, 5); P(g, 'M12 9 q10 12 20 1Z', '#b0303a', INK, 3.5); }
  else { E(g, ex, ey, 9.5, 11, '#fff'); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); E(g, ex + 3.5, ey + 1, 5.2, 7, INK); E(g, ex + 5.5, ey - 2.5, 2, 2.4, '#fff'); if (mood === 'go') P(g, `M${ex - 10} ${ey - 15} l19 6`, '', INK, 5); P(g, 'M17 11 q8 5 14 -1', '', INK, 3.6); }
}
/** pose: stand, run0 to run7, dash0 to dash3, air, ouch, skid, win, glide. The foot is at 0,0 and it looks right */
export function animal(g: G2, i: number, hue: string, pose: string) {
  const w = WHO[i], n = +(/\d/.exec(pose) || [0])[0], k = pose.replace(/\d/, ''), far = shade(w.fur, -0.32), scarf = (a: number, b: number) => { P(g, `M-6 -52 q-22 ${-6 + a} -50 ${-2 + b} l4 14 q24 ${-2 - a} 46 2Z`, shade(hue, -0.2), INK, 4); };
  if (k === 'dash') { // legs too quick to see
    g.save(); g.translate(-4, 0); g.rotate(0.12); tail(g, i, -0.45 + Math.sin(n * 1.6) * 0.08); for (const [q, r] of [[0.32, 0], [0.5, 0.6]] as const) { g.globalAlpha = q; g.fillStyle = shade(hue, 0.1); g.beginPath(); g.ellipse(2, -15, 34 - r * 8, 15 - r * 3, 0, 0, 7); g.fill(); } g.globalAlpha = 1; for (let j = 0; j < 3; j++) { const a = (n / 4 + j / 3) * 6.28; boot(g, 2 + Math.cos(a) * 25, -13 + Math.sin(a) * 9, hue, a * 0.12); }
    g.save(); g.translate(0, -24); g.rotate(0.42); scarf(Math.sin(n * 1.6) * 5, Math.cos(n * 1.6) * 5); torso(g, i); g.restore(); limb(g, 9, w.fur, 8, -50, -12, -50, -30, -38 + n % 2 * 3); g.save(); g.translate(30, -72); g.rotate(0.05); head(g, i, 'go'); g.restore(); neck(g, hue, 16, -52, 0.5); g.restore(); return;
  }
  const a = k === 'run' ? (n / 8) * 6.283 : 0, bob = k === 'run' ? Math.abs(Math.sin(a)) * 5 : 0, lean = k === 'run' ? 0.2 : k === 'skid' ? -0.28 : k === 'ouch' ? -0.4 : 0, foot = (q: number): [number, number, number] => (k === 'run' ? [Math.sin(q) * 27, -Math.max(0, Math.cos(q)) * 20 - 6, Math.cos(q) > 0 ? 0.7 * Math.cos(q) : 0] : [0, -6, 0]); g.save(); g.translate(0, -bob);
  let f1 = foot(a), f2 = foot(a + Math.PI); if (k === 'stand' || k === 'win') { f1 = [-11, -6, 0]; f2 = [11, -6, 0]; } if (k === 'skid') { f1 = [24, -6, -0.2]; f2 = [6, -6, -0.1]; } if (k === 'air' || k === 'glide') { f1 = [-16, -14, 0.5]; f2 = [15, -20, -0.1]; } if (k === 'ouch') { f1 = [22, -24, -0.7]; f2 = [6, -10, -0.5]; }
  if (k === 'glide') { P(g, 'M-44 -70 Q0 -96 52 -66 Q30 -44 0 -46 Q-28 -44 -44 -70Z', shade(hue, 0.1), INK, 5); }
  const arm = (s: number, back: boolean) => { const c = back ? far : w.fur; if (k === 'win') limb(g, 10, c, back ? 10 : -8, -48, back ? 30 : -30, -56, back ? 30 : -26, -92); else if (k === 'glide') limb(g, 10, c, back ? 8 : -6, -50, 0, -60, back ? 40 : -34, -68); else if (k === 'air' || k === 'ouch') limb(g, 10, c, back ? 8 : -4, -48, back ? 24 : -22, -52, back ? 34 : -28, -66); else if (k === 'skid') limb(g, 10, c, 4, -48, 20, -44, 34, -54); else if (k === 'run') limb(g, 10, c, 2, -48, -10 + s * 10, -34, s * 26, -42 + s * 4); else limb(g, 10, c, back ? 10 : -8, -46, back ? 20 : -18, -36, back ? 16 : -14, -26); };
  tail(g, i, k === 'run' ? Math.sin(a * 2) * 0.12 - 0.1 : k === 'win' ? 0.2 : 0); arm(-Math.sin(a + Math.PI), true); limb(g, 11, far, 4, -22, 4 + f2[0] * 0.7, -20 + f2[1] * 0.3, f2[0], f2[1] - 4); boot(g, f2[0], f2[1], shade(hue, -0.25), f2[2]);
  g.save(); g.translate(0, -22); g.rotate(lean); scarf(Math.sin(a * 2) * 6, k === 'run' ? 0 : 14); torso(g, i); g.restore(); limb(g, 11, w.fur, -3, -22, -3 + f1[0] * 0.7, -20 + f1[1] * 0.3, f1[0], f1[1] - 4); boot(g, f1[0], f1[1], hue, f1[2]);
  g.save(); g.translate(8 + lean * 52, -76); g.rotate(lean * 0.4); head(g, i, k === 'win' ? 'glad' : k === 'ouch' || k === 'skid' ? 'ouch' : k === 'run' ? 'go' : 'ok'); g.restore(); neck(g, hue, 3 + lean * 32, -52, lean); arm(-Math.sin(a), false); g.restore();
}
function torso(g: G2, i: number) { const w = WHO[i]; P(g, 'M-20 -2 C-25 -30 -12 -40 2 -38 C18 -36 24 -20 20 0 C16 12 -16 12 -20 -2Z', glow(g, -4, -22, 3, 40, shade(w.fur, 0.2), w.fur, shade(w.fur, -0.25)), INK, 5); P(g, 'M2 -30 C16 -28 20 -14 16 0 C12 9 0 9 -2 0 C-4 -14 -2 -28 2 -30Z', w.belly); if (w.ear === 'plates') for (let k = 0; k < 3; k++) P(g, `M-19 ${-24 + k * 10} q8 5 14 0`, '', w.dark, 3.5); }
function neck(g: G2, hue: string, x: number, y: number, a: number) { g.save(); g.translate(x, y); g.rotate(a); P(g, 'M-18 -7 Q0 3 19 -6 L20 5 Q0 14 -18 5Z', L(g, 0, -8, 0, 12, shade(hue, 0.25), hue, shade(hue, -0.25)), INK, 4); g.restore(); }
/** rolled up, about 0,0 */
export function ball(g: G2, i: number, hue: string) {
  const w = WHO[i]; E(g, 0, 0, 41, 41, INK); E(g, 0, 0, 37, 37, glow(g, -12, -14, 3, 52, shade(w.fur, 0.35), w.fur, shade(w.fur, -0.35))); g.save(); g.beginPath(); g.arc(0, 0, 37, 0, 7); g.clip();
  if (w.ear === 'plates') for (let k = 0; k < 9; k++) { g.save(); g.rotate(k * 0.7); P(g, 'M12 -34 Q34 -24 38 -4 M4 -20 Q18 -14 22 -2', '', w.dark, 4); g.restore(); } else for (let k = 0; k < 7; k++) { g.save(); g.rotate(k * 0.9); P(g, 'M10 -36 Q22 -22 14 -8', '', shade(w.fur, k % 2 ? 0.35 : -0.3), 4); g.restore(); }
  P(g, 'M-38 6 Q-8 26 10 2 Q20 -14 2 -18', '', INK, 17); P(g, 'M-38 6 Q-8 26 10 2 Q20 -14 2 -18', '', hue, 10); g.restore(); E(g, 24, 20, 9, 6, w.belly, 0.8); g.globalAlpha = 0.5; P(g, 'M-26 -18 Q-14 -32 4 -31', '', '#fff', 6); g.globalAlpha = 1;
}
/** a round face for lists, 120 across */
const faces = new Map<string, string>();
export function face(g: G2, i: number, hue: string, z = 120) { g.save(); g.scale(z / 120, z / 120); E(g, 60, 60, 58, 58, INK); E(g, 60, 60, 53, 53, glow(g, 46, 40, 6, 80, shade(hue, 0.45), hue, shade(hue, -0.3))); g.beginPath(); g.rect(0, -20, 120, 130); g.arc(60, 60, 53, 0, 7); g.translate(50, 70); g.scale(1.25, 1.25); head(g, i, 'glad'); g.restore(); }
export function faceUrl(i: number, hue: string): string { const k = i + hue; let u = faces.get(k); if (!u) { const c = document.createElement('canvas'); c.width = c.height = 216; const g = c.getContext('2d')!; g.scale(1.8, 1.8); face(g, i, hue); u = c.toDataURL(); faces.set(k, u); } return u; }

// ---------- the Baroness's helpers ----------
const angry = (g: G2, x: number, y: number, r = 7) => { for (const s of [-1, 1]) { E(g, x + s * r * 1.25, y, r, r * 1.15, '#fff'); E(g, x + s * r * 1.25 + 1, y + 1.5, r * 0.5, r * 0.62, INK); P(g, `M${x + s * r * 2.3} ${y - r * 1.7} L${x + s * r * 0.3} ${y - r * 0.8}`, '', INK, 4); } };
export function beast(g: G2, k: Kind, n: number) {
  if (k === 'walk') { const s = n ? 6 : -6; boot(g, -14 + s, -5, '#8a2f55'); boot(g, 12 - s, -5, '#8a2f55'); P(g, 'M-31 -12 L-24 -66 Q0 -84 24 -66 L31 -12Z', L(g, -30, 0, 30, 0, '#eef3fb', '#a9b6cf', '#e6ecf6', '#7c89a6'), INK, 5); P(g, 'M-33 -20 h66 v10 h-66Z', '#d7b04a', INK, 4); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) if (y !== 1) E(g, -18 + x * 9, -64 + y * 15, 2.4, 2.4, '#5f6d8c'); angry(g, 2, -45, 8); }
  else if (k === 'fly') { const o = n ? 0.5 : 0.12; g.save(); g.translate(0, -36); for (const s of [-1, 1]) { g.save(); g.rotate(s * o); P(g, `M0 0 L52 ${s * 5} Q30 ${s * -9} -4 ${s * -7}Z`, L(g, 0, 0, 50, 0, '#8d9ab8', '#f3f7fd'), INK, 4.5); P(g, `M-6 0 q-22 ${s * 2} -34 ${s * 16} a13 13 0 1 0 14 ${s * -20}Z`, 'rgba(0,0,0,0)', INK, 14); P(g, `M-6 0 q-22 ${s * 2} -34 ${s * 16} a13 13 0 1 0 14 ${s * -20}Z`, 'rgba(0,0,0,0)', '#d8433f', 7); g.restore(); } angry(g, 6, -12, 7); g.restore(); }
  else { P(g, 'M-34 0 Q-44 -30 -22 -44 Q0 -54 22 -44 Q44 -30 34 0 Q0 8 -34 0Z', glow(g, -10, -30, 4, 60, '#ff8a70', '#d8332f', '#8c1626'), INK, 5); P(g, 'M0 -50 Q-20 -30 -14 2 M0 -50 Q20 -30 14 2', '', '#7a1222', 3.5); P(g, 'M-10 -50 Q0 -62 12 -50 L2 -44Z', '#3f9e5c', INK, 3.5); for (const [x, y, c] of [[-28, -68, '#ffd24f'], [-10, -82, '#7fd4ff'], [12, -80, '#ff9fd0'], [30, -66, '#ffffff']] as const) { P(g, `M${x * 0.6} -40 L${x} ${y}`, '', '#dfe6f2', 4); B(g, x, y, 6.5, 6.5, c); } angry(g, 0, -22, 6); }
}
/** the Baroness von Stole, in her flying mangle. Its middle is 0,0 */
export function baroness(g: G2, hurt: boolean) {
  const c = hurt ? '#ff9d8a' : '#c9793f'; P(g, 'M-14 -76 h28 v-20 h-28Z', '#7a4a2a', INK, 5); // the lady
  g.save(); g.translate(0, -56); P(g, 'M-44 14 Q-52 -28 0 -30 Q52 -28 44 14Z', '#f7f3ee', INK, 5); for (let k = 0; k < 9; k++) P(g, `M${-34 + k * 8.5} ${-8 + (k % 3) * 7} q4 -7 8 0`, '', '#b9a99a', 3); E(g, 0, -44, 25, 27, INK); E(g, 0, -44, 21, 23, '#ffdfc8'); P(g, 'M-24 -48 Q-34 -104 -4 -112 Q36 -116 26 -50 Q16 -68 0 -66 Q-16 -68 -24 -48Z', L(g, -30, 0, 30, 0, '#5a2d82', '#a45fd6', '#5a2d82'), INK, 5); P(g, 'M-14 -96 q14 8 30 0 M-20 -80 q18 8 40 0', '', '#3b1a5c', 3.5); P(g, 'M2 -112 q22 -26 36 -10 q-14 0 -22 14Z', '#ff5a8a', INK, 4);
  if (hurt) { P(g, 'M-14 -50 l8 5 l-8 5 M14 -50 l-8 5 l8 5', '', INK, 4); E(g, 0, -28, 6, 5, '#7a1626'); } else { angry(g, 0, -46, 5.5); P(g, 'M-8 -28 Q2 -22 10 -31', '', '#b0203a', 5); g.strokeStyle = '#d7b04a'; g.lineWidth = 3; g.beginPath(); g.arc(7, -46, 10, 0, 7); g.stroke(); } g.restore();
  P(g, 'M-96 -40 H96 L82 34 Q0 60 -82 34Z', L(g, 0, -40, 0, 50, shade(c, 0.35), c, shade(c, -0.4)), INK, 6); P(g, 'M-100 -48 h200 v16 h-200Z', '#e5b354', INK, 5); for (let k = 0; k < 7; k++) B(g, -78 + k * 26, -6, 5, 5, '#f7d98c'); for (const y of [10, 32]) { P(g, `M-62 ${y} h124`, '', INK, 24); P(g, `M-62 ${y} h124`, '', '#f3ead9', 16); P(g, `M-60 ${y - 4} h120`, '', '#fff', 4); } for (const s of [-1, 1]) { P(g, `M${s * 92} -14 h${s * 26}`, '', INK, 14); P(g, `M${s * 92} -14 h${s * 26}`, '', '#8d9ab8', 7); }
}

// ---------- things on the way. Their foot is at 0,0 ----------
export const GIFTS = ['🔔', '🛡️', '👟', '🧲', '💨'];
export function thing(g: G2, k: string, p = 0) {
  switch (k) {
    case 'bell': B(g, 0, 2, 21, 20, INK); B(g, 0, 2, 17, 16, '#ffc62e'); P(g, 'M-17 4 Q0 12 17 4', '', '#9c6408', 4); E(g, 0, 11, 4, 4, INK); P(g, 'M-6 -17 a6 6 0 1 1 12 0', '', INK, 7); P(g, 'M-6 -17 a6 6 0 1 1 12 0', '', '#ffd95e', 3); E(g, -7, -5, 5, 4, '#fff6c8', -0.6); break;
    case 'gold': E(g, 0, 0, 66, 66, glow(g, 0, 0, 10, 66, 'rgba(255,230,120,.75)', 'rgba(255,210,80,0)')); P(g, 'M-28 -6 Q-28 34 0 46 Q28 34 28 -6Z', L(g, -26, 0, 26, 0, '#fff0a0', '#ffc62e', '#b87808'), INK, 5); P(g, 'M-34 -4 Q-34 -32 0 -34 Q34 -32 34 -4 Q0 8 -34 -4Z', L(g, 0, -34, 0, 4, '#ffdf70', '#c98a12'), INK, 5); P(g, 'M0 -34 q2 -12 12 -14', '', INK, 9); P(g, 'M-14 6 q-2 16 8 26', '', '#fffbe0', 6); for (let i = 0; i < 4; i++) P(g, `M${-24 + i * 14} -20 l8 14 M${-14 + i * 14} -22 l-8 14`, '', 'rgba(120,70,0,.45)', 3); break;
    case 'spring': P(g, 'M-30 0 h60 v-9 h-60Z', '#7c89a6', INK, 4); P(g, 'M-20 -10 L20 -15 L-20 -21 L20 -26', '', INK, 10); P(g, 'M-20 -10 L20 -15 L-20 -21 L20 -26', '', '#cfd8ea', 5); P(g, 'M-44 -28 Q-46 -46 -30 -47 H30 Q46 -46 44 -28 Q0 -22 -44 -28Z', L(g, 0, -48, 0, -26, '#ff8f80', '#e5322f', '#9b1522'), INK, 5); P(g, 'M-28 -40 h40', '', 'rgba(255,255,255,.7)', 5); break;
    case 'pad': P(g, 'M-78 0 L-66 -14 H78 L66 0Z', L(g, -70, 0, 70, 0, '#1f6fd0', '#3fd0ff'), INK, 5); for (let i = 0; i < 3; i++) P(g, `M${-44 + i * 38} -12 l16 5 l-20 5`, '', '#fff', 5); break;
    case 'spike': { const n = Math.max(1, Math.round(p / 30)), w = p / n; for (let i = 0; i < n; i++) P(g, `M${-p / 2 + i * w} 2 L${-p / 2 + (i + 0.5) * w} -56 L${-p / 2 + (i + 1) * w} 2Z`, L(g, -p / 2 + i * w, 0, -p / 2 + (i + 1) * w, 0, '#fff', '#aab6ce', '#5f6d8c'), INK, 4); break; }
    case 'bump': E(g, 0, 0, p + 4, p + 4, INK); E(g, 0, 0, p, p, glow(g, -p * 0.3, -p * 0.4, 4, p * 1.3, '#ff9fd0', '#e5327f', '#7d1450')); E(g, 0, 0, p * 0.68, p * 0.68, '#fff'); P(g, Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - 1.57, q = p * (i % 2 ? 0.25 : 0.58); return `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join('') + 'Z', '#ffc62e', INK, 4); for (let i = 0; i < 10; i++) E(g, Math.cos(i * 0.628) * p * 0.84, Math.sin(i * 0.628) * p * 0.84, 5, 5, '#ffe9a0'); break;
    case 'crate': for (let i = 0; i < p; i++) { const y = -i * 92, c = ['#d8567f', '#4f8fd8', '#e8a93c'][i % 3], s = (i % 2 ? 1 : -1) * 3; P(g, `M${-44 + s} ${y} v-70 h88 v70Z`, L(g, -44, 0, 44, 0, shade(c, 0.25), c, shade(c, -0.3)), INK, 5); for (let q = 0; q < 4; q++) P(g, `M${-32 + q * 21 + s} ${y - 4} v-62`, '', 'rgba(255,255,255,.3)', 6); P(g, `M${-50 + s} ${y - 66} h100 v-22 h-100Z`, L(g, 0, y - 88, 0, y - 64, shade(c, 0.35), shade(c, -0.1)), INK, 5); P(g, `M${s} ${y - 88} v88 M${-12 + s} ${y - 90} q12 -12 24 0`, '', '#fff3d0', 6); } break;
    case 'gift': P(g, 'M-42 0 v-62 h84 v62Z', L(g, -42, 0, 42, 0, '#fff', '#dfe6f2', '#b7c2d8'), INK, 5); P(g, 'M-48 -58 h96 v-18 h-96Z', L(g, 0, -76, 0, -58, '#ffe27a', '#e8a81c'), INK, 5); E(g, 0, -30, 23, 23, ['#ffb52e', '#4aa8f0', '#5bd66b', '#e5484d', '#9ae0ff'][p]); g.font = '27px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(GIFTS[p], 0, -28); break;
    case 'gun': E(g, 0, -8, 46, 16, INK); P(g, 'M-40 -4 h80 l-10 -22 h-60Z', '#7a4a2a', INK, 5); break;
    case 'barrel': P(g, 'M-44 -34 Q-60 0 -44 34 L66 44 V-44Z', L(g, 0, -40, 0, 40, '#7f8fb8', '#3d4a72', '#1f2745'), INK, 6); P(g, 'M60 -50 h20 v100 h-20Z', '#e5b354', INK, 5); P(g, 'M-10 -39 v78', '', '#e5b354', 8); P(g, 'M-34 -18 h84', '', 'rgba(255,255,255,.35)', 7); break;
    case 'fan': P(g, `M${-p / 2} 4 h${p} l-12 -20 h${24 - p}Z`, L(g, 0, -16, 0, 4, '#cfd8ea', '#5f6d8c'), INK, 5); for (let x = -p / 2 + 30; x < p / 2 - 16; x += 22) P(g, `M${x} -12 l6 12`, '', INK, 4); break;
    case 'pin': P(g, 'M0 26 V-22', '', INK, 9); P(g, 'M0 26 V-22', '', '#e6ecf6', 4); B(g, 0, -26, 14, 14, INK); B(g, 0, -26, 10.5, 10.5, '#ff5a8a'); break;
    case 'finish': P(g, 'M-150 0 V-330 M150 0 V-330', '', INK, 24); P(g, 'M-150 0 V-330 M150 0 V-330', '', '#f7f3ee', 14); P(g, 'M-150 0 V-330 M150 0 V-330', '', '#e5484d', 0.1); for (const s of [-150, 150]) for (let y = 0; y < 330; y += 48) P(g, `M${s - 6} ${-y - 8} l12 -18`, '', '#e5484d', 10); P(g, 'M-172 -330 h344 v-92 h-344Z', '#1d1430', INK, 8); for (let y = 0; y < 2; y++) for (let x = 0; x < 16; x++) if ((x + y) % 2) { g.fillStyle = '#fff'; g.fillRect(-168 + x * 21, y ? -353 : -418, 21, 20); } g.font = "44px 'Lilita One', Impact, sans-serif"; g.textAlign = 'center'; g.fillStyle = '#ffc84a'; g.fillText('HOME', 0, -362); break;
  }
}
/** how much room a thing's picture needs: left, top, width, height */
export function box(k: string, p: number): [number, number, number, number] { switch (k) { case 'bell': return [-26, -34, 52, 62]; case 'gold': return [-68, -68, 136, 136]; case 'spike': return [-p / 2 - 5, -64, p + 10, 72]; case 'bump': return [-p - 6, -p - 6, p * 2 + 12, p * 2 + 12]; case 'crate': return [-60, -p * 92 - 14, 120, p * 92 + 20]; case 'fan': return [-p / 2 - 8, -24, p + 16, 34]; case 'finish': return [-182, -432, 364, 442]; case 'barrel': return [-64, -58, 152, 116]; case 'pad': return [-84, -22, 168, 28]; case 'pin': return [-18, -44, 36, 76]; default: return [-56, -92, 112, 100]; } }
