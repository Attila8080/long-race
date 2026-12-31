// The players' characters: twelve animals in Christmas jumpers of their side's colour, in the order of every game's ICONS, painted in code.
// Each has four moods, blinks, and waves its arms when happy. Every picture is painted once and kept, so drawing one is cheap.
import { path as P, oval as E, round as B, line as L, glow, shade, once, type G2 } from './brush';
import { light, put } from './light';
export type Mood = 'idle' | 'happy' | 'sad' | 'think';
export const CAST = ['Fox', 'Bear', 'Penguin', 'Owl', 'Frog', 'Lion', 'Panda', 'Unicorn', 'Octopus', 'Tiger', 'Koala', 'Dinosaur'];
/** a figure is painted on a box this big; its feet are out of sight below */
export const CW = 260, CH = 360;
/** room above the ears for a hat */
const UP = 30;
const FUR = ['#f0762a', '#a5683a', '#2b3458', '#9a6a44', '#5fbf4a', '#f2ae45', '#f6f4f1', '#f4eefc', '#a064dc', '#f58a2c', '#9aa3b6', '#3fb58a'];
const INK = '#1b1226', X = 130, Y = 126;
/** how far each one's eyes sit from the middle, how high, and how big */
const EYES: [number, number, number][] = [[23, 118, 10], [21, 116, 9], [19, 118, 9], [25, 116, 13], [33, 76, 13], [21, 116, 10], [22, 120, 9], [27, 116, 12], [23, 122, 13], [23, 116, 10], [25, 116, 9], [26, 104, 11]];

function jumper(g: G2, c: string, i: number, mood: Mood, wave: boolean) {
  const dk = shade(c, -0.38), paw = i === 2 ? '#2b3458' : i === 6 ? '#26222e' : FUR[i], up = mood === 'happy', lift = wave ? 14 : 0;
  const arm = (d: string, hx: number, hy: number, n: number) => {
    P(g, d, '', shade(c, -0.55), 43); P(g, d, '', n ? shade(c, -0.16) : c, 37); P(g, d, '', n ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.2)', 9);
    B(g, hx, hy, 20, 19, paw); if (i !== 8) [-8, 0, 8].forEach(k => P(g, `M${hx + k} ${hy + (up ? -15 : 9)} v5`, '', shade(paw, -0.45), 2.4)); else [-7, 3, 11].forEach((k, z) => E(g, hx + k, hy + 3 - z * 5, 4, 4, '#f3cfff'));
  };
  const cuff = (x: number, y: number, r: number) => { g.save(); g.translate(x, y); g.rotate(r); P(g, 'M-21 -7 H21 V7 H-21Z', L(g, -20, 0, 20, 0, '#ffffff', '#cfc8dc')); g.restore(); };
  // arms in the air go behind the body
  if (up) { arm(`M66 226 C34 206 28 164 ${30 - lift / 2} ${112 - lift}`, 30 - lift / 2, 88 - lift, 0); arm(`M194 226 C226 206 232 164 ${230 + lift / 2} ${112 - lift}`, 230 + lift / 2, 88 - lift, 1); cuff(30 - lift / 3, 114 - lift, 0); cuff(230 + lift / 3, 114 - lift, 0); }
  P(g, 'M40 334 C38 262 50 206 96 192 L164 192 C210 206 222 262 220 334Z', L(g, 40, 0, 222, 0, shade(c, 0.16), c, dk));
  g.save(); g.clip(new Path2D('M40 334 C38 262 50 206 96 192 L164 192 C210 206 222 262 220 334Z'));
  // the knitting: a band of zigzags, trees and snowflakes
  g.fillStyle = 'rgba(255,255,255,.9)'; for (let x = 34; x < 230; x += 14) { P(g, `M${x} 238 l7 -9 7 9`, '', '#fff8ec', 3.6); P(g, `M${x} 292 l7 9 7 -9`, '', '#fff8ec', 3.6); }
  for (let n = 0; n < 6; n++) { const x = 52 + n * 32, y = 265; if (n % 2) { for (let a = 0; a < 3; a++) { const q = (a * Math.PI) / 3; P(g, `M${x - Math.cos(q) * 10} ${y - Math.sin(q) * 10} L${x + Math.cos(q) * 10} ${y + Math.sin(q) * 10}`, '', '#fff8ec', 3); } } else P(g, `M${x} ${y - 14} l11 17 h-7 l8 9 h-24 l8 -9 h-7Z`, '#fff8ec'); }
  g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 196; y < 334; y += 6) g.fillRect(30, y, 200, 2); g.fillStyle = L(g, 150, 0, 224, 0, 'rgba(20,0,40,0)', 'rgba(20,0,40,.38)'); g.fillRect(30, 180, 200, 160); E(g, X, 190, 66, 24, 'rgba(20,0,40,.35)'); g.restore();
  P(g, 'M88 196 C104 216 156 216 172 196', '', '#cfc8dc', 21); P(g, 'M88 194 C104 213 156 213 172 194', '', '#ffffff', 15); for (let n = 0; n < 8; n++) P(g, `M${93 + n * 10.6} ${196 + Math.sin((n / 7) * Math.PI) * 12} v9`, '', 'rgba(90,70,130,.35)', 2);
  if (mood === 'think') { arm('M194 230 C226 270 214 300 176 312', 172, 312, 1); return; }
  if (!up) { arm('M64 232 C34 266 44 302 78 312', 84, 312, 0); arm('M196 232 C226 266 216 302 182 312', 176, 312, 1); }
}
/** the thinker's other hand goes in front of the chin, so it is painted last */
function thinker(g: G2, c: string, i: number) { const paw = i === 2 ? '#2b3458' : i === 6 ? '#26222e' : FUR[i], d = 'M60 236 C44 290 74 292 96 206'; P(g, d, '', shade(c, -0.55), 41); P(g, d, '', c, 35); P(g, d, '', 'rgba(255,255,255,.18)', 8); g.save(); g.translate(97, 204); g.rotate(0.25); P(g, 'M-20 -7 H20 V7 H-20Z', L(g, -20, 0, 20, 0, '#fff', '#cfc8dc')); g.restore(); B(g, 103, 183, 20, 18, paw); P(g, 'M92 176 q-2 -14 8 -16', '', paw, 12); }

function ears(g: G2, i: number, sad: boolean) {
  const c = FUR[i], two = (f: (s: number) => void) => [-1, 1].forEach(s => { g.save(); g.translate(X, Y); g.scale(s, 1); if (sad) { g.translate(6, 14); g.rotate(0.24); } f(s); g.restore(); });
  const side = (s: number) => (s > 0 ? shade(c, -0.22) : c);
  switch (i) {
    case 0: two(s => { P(g, 'M20 -40 C28 -88 52 -112 66 -110 C76 -84 74 -44 58 -14Z', L(g, 20, -100, 60, -10, shade(c, 0.1), side(s))); P(g, 'M66 -110 C76 -94 76 -78 73 -64 C64 -78 54 -84 44 -84 C50 -98 58 -108 66 -110Z', '#3a1a1c'); P(g, 'M36 -44 C42 -68 52 -78 60 -80 C64 -58 60 -38 52 -26Z', '#ffd9b8'); }); break;
    case 1: case 6: case 5: two(s => { B(g, 48, -48, 25, 25, i === 6 ? '#26222e' : side(s)); if (i !== 6) E(g, 48, -45, 14, 14, i === 1 ? '#e3b48a' : '#ffdf9e'); }); break;
    case 3: two(s => P(g, 'M20 -50 C36 -62 58 -84 72 -92 C76 -66 70 -40 56 -22Z', L(g, 20, -90, 60, -20, shade(c, 0.12), shade(c, s > 0 ? -0.4 : -0.2)))); break;
    case 7: two(s => { P(g, 'M26 -48 C30 -84 44 -102 54 -106 C64 -84 62 -52 50 -30Z', side(s)); P(g, 'M36 -50 C40 -74 48 -86 53 -90 C58 -72 54 -52 47 -40Z', '#ffc4e2'); }); break;
    case 9: two(s => { B(g, 46, -50, 23, 23, side(s)); E(g, 46, -47, 13, 13, '#fff1de'); P(g, 'M30 -66 q14 -10 30 0', '', INK, 6); }); break;
    case 10: two(s => { for (let n = 0; n < 9; n++) { const a = -2.6 + n * 0.5; B(g, 64 + Math.cos(a) * 20, -28 + Math.sin(a) * 20, 14, 14, side(s)); } B(g, 64, -28, 28, 28, side(s)); E(g, 63, -24, 17, 17, '#ffd3df'); }); break;
  }
}
function head(g: G2, i: number, mood: Mood) {
  const c = FUR[i], face = (d: string, col = c) => { P(g, d, glow(g, X - 24, Y - 34, 6, 112, shade(col, 0.34), col, shade(col, -0.38))); };
  const RND = `M${X - 66} ${Y} C${X - 66} ${Y - 48} ${X - 38} ${Y - 66} ${X} ${Y - 66} C${X + 38} ${Y - 66} ${X + 66} ${Y - 48} ${X + 66} ${Y} C${X + 66} ${Y + 42} ${X + 38} ${Y + 62} ${X} ${Y + 62} C${X - 38} ${Y + 62} ${X - 66} ${Y + 42} ${X - 66} ${Y}Z`;
  if (i === 5) { for (let n = 0; n < 17; n++) { const a = (n / 17) * Math.PI * 2; B(g, X + Math.cos(a) * 66, Y - 2 + Math.sin(a) * 62, 25, 25, n % 2 ? '#b5561c' : '#d06f22'); } }
  if (i === 7) ['#ff8ac4', '#ffc95c', '#7fe0d4', '#8fa8ff', '#c08cff'].forEach((m, n) => P(g, `M${X - 10 + n * 4} ${Y - 74 + n * 5} C${X + 60 + n * 6} ${Y - 82 + n * 10} ${X + 84 - n * 2} ${Y - 10} ${X + 74 - n * 5} ${Y + 66 + n * 4}`, '', m, 19));
  ears(g, i, mood === 'sad');
  switch (i) {
    case 0: face(`M${X} ${Y - 62} C${X + 44} ${Y - 62} ${X + 68} ${Y - 34} ${X + 70} ${Y + 8} C${X + 52} ${Y + 34} ${X + 26} ${Y + 62} ${X} ${Y + 62} C${X - 26} ${Y + 62} ${X - 52} ${Y + 34} ${X - 70} ${Y + 8} C${X - 68} ${Y - 34} ${X - 44} ${Y - 62} ${X} ${Y - 62}Z`);
      P(g, `M${X - 70} ${Y + 8} C${X - 52} ${Y + 2} ${X - 28} ${Y + 6} ${X} ${Y + 18} C${X + 28} ${Y + 6} ${X + 52} ${Y + 2} ${X + 70} ${Y + 8} C${X + 52} ${Y + 34} ${X + 26} ${Y + 62} ${X} ${Y + 62} C${X - 26} ${Y + 62} ${X - 52} ${Y + 34} ${X - 70} ${Y + 8}Z`, L(g, 60, 0, 200, 0, '#fffaf2', '#dccfc8')); break;
    case 2: face(RND); P(g, `M${X} ${Y - 26} C${X + 14} ${Y - 52} ${X + 52} ${Y - 46} ${X + 50} ${Y - 6} C${X + 50} ${Y + 32} ${X + 28} ${Y + 54} ${X} ${Y + 54} C${X - 28} ${Y + 54} ${X - 50} ${Y + 32} ${X - 50} ${Y - 6} C${X - 52} ${Y - 46} ${X - 14} ${Y - 52} ${X} ${Y - 26}Z`, L(g, 80, 80, 180, 180, '#ffffff', '#cdd3e6')); break;
    case 3: face(RND); for (let r = 0; r < 3; r++) for (let n = -2 + r; n <= 2 - r; n++) P(g, `M${X + n * 14 - 5} ${Y - 52 + r * 10} q5 7 10 0`, '', shade(c, -0.4), 3); [-1, 1].forEach(s => { E(g, X + s * 26, Y - 8, 33, 33, shade(c, -0.35)); E(g, X + s * 26, Y - 8, 29, 29, glow(g, X + s * 26, Y - 8, 6, 31, '#fff6e2', '#e8c99a')); }); break;
    case 4: [-1, 1].forEach(s => B(g, X + s * 33, Y - 48, 25, 25, s > 0 ? shade(c, -0.16) : c)); face(`M${X - 72} ${Y + 6} C${X - 72} ${Y - 34} ${X - 40} ${Y - 46} ${X} ${Y - 46} C${X + 40} ${Y - 46} ${X + 72} ${Y - 34} ${X + 72} ${Y + 6} C${X + 72} ${Y + 44} ${X + 38} ${Y + 60} ${X} ${Y + 60} C${X - 38} ${Y + 60} ${X - 72} ${Y + 44} ${X - 72} ${Y + 6}Z`); E(g, X, Y + 40, 46, 20, 'rgba(225,255,170,.45)'); [[-50, -14], [-40, -26], [52, -12], [42, -28]].forEach(([a, b]) => E(g, X + a, Y + b, 5, 4, 'rgba(20,90,30,.35)')); break;
    case 7: face(`M${X - 56} ${Y - 14} C${X - 56} ${Y - 52} ${X - 32} ${Y - 66} ${X} ${Y - 66} C${X + 32} ${Y - 66} ${X + 56} ${Y - 52} ${X + 56} ${Y - 14} C${X + 54} ${Y + 14} ${X + 46} ${Y + 26} ${X + 42} ${Y + 40} C${X + 34} ${Y + 66} ${X - 34} ${Y + 66} ${X - 42} ${Y + 40} C${X - 46} ${Y + 26} ${X - 54} ${Y + 14} ${X - 56} ${Y - 14}Z`); E(g, X, Y + 38, 41, 25, L(g, 90, 0, 170, 0, '#ffe1f0', '#e9b4d6'));
      P(g, `M${X - 12} ${Y - 60} L${X + 2} ${Y - 122} L${X + 14} ${Y - 60}Z`, L(g, X - 12, 0, X + 14, 0, '#fff2b8', '#f0b63a', '#a86f14')); [0, 1, 2].forEach(n => P(g, `M${X - 10 + n * 3} ${Y - 70 - n * 15} l${18 - n * 5} -7`, '', '#b47a1c', 3)); ['#ff8ac4', '#ffc95c', '#8fa8ff'].forEach((m, n) => P(g, `M${X + 12 - n * 5} ${Y - 62} C${X - 14 - n * 9} ${Y - 66} ${X - 34 - n * 6} ${Y - 54} ${X - 38 - n * 6} ${Y - 30 + n * 3}`, '', m, 12)); break;
    case 8: face(`M${X - 64} ${Y + 14} C${X - 84} ${Y - 60} ${X - 40} ${Y - 92} ${X} ${Y - 92} C${X + 40} ${Y - 92} ${X + 84} ${Y - 60} ${X + 64} ${Y + 14} C${X + 60} ${Y + 48} ${X + 34} ${Y + 62} ${X} ${Y + 62} C${X - 34} ${Y + 62} ${X - 60} ${Y + 48} ${X - 64} ${Y + 14}Z`); [[-40, -46, 9], [-24, -66, 7], [38, -56, 10], [50, -32, 6], [12, -76, 5]].forEach(([a, b, r]) => E(g, X + a, Y + b, r, r * 0.8, 'rgba(255,220,255,.35)')); break;
    case 9: face(RND); [[-66, -4, 24, 2], [-64, 16, 22, -2], [66, -4, -24, 2], [64, 16, -22, -2]].forEach(([a, b, w, d]) => P(g, `M${X + a} ${Y + b - 5} L${X + a + w} ${Y + b + d} L${X + a} ${Y + b + 6}Z`, INK)); [[0, 26], [-17, 19], [17, 19]].forEach(([a, h]) => P(g, `M${X + a - 5} ${Y - 66 + Math.abs(a) * 0.25} L${X + a} ${Y - 66 + h} L${X + a + 5} ${Y - 66 + Math.abs(a) * 0.25}Z`, INK)); [-1, 1].forEach(s => E(g, X + s * 23, Y - 12, 18, 17, 'rgba(255,250,240,.85)')); break;
    case 11: [[-8, -70, 20], [18, -66, 18], [42, -50, 16], [60, -26, 14], [68, 2, 12]].forEach(([a, b, r], n) => P(g, `M${X + a - r} ${Y + b + 14} L${X + a + r * 0.5} ${Y + b - r} L${X + a + r} ${Y + b + 16}Z`, n % 2 ? '#ffb23c' : '#ff8a4c')); face(`M${X - 58} ${Y - 20} C${X - 56} ${Y - 54} ${X - 34} ${Y - 68} ${X} ${Y - 68} C${X + 38} ${Y - 68} ${X + 60} ${Y - 48} ${X + 62} ${Y - 12} C${X + 78} ${Y + 6} ${X + 74} ${Y + 58} ${X} ${Y + 60} C${X - 74} ${Y + 58} ${X - 78} ${Y + 6} ${X - 58} ${Y - 20}Z`); E(g, X, Y + 30, 58, 26, 'rgba(235,255,215,.35)'); [[-34, -46], [-24, -56], [36, -44]].forEach(([a, b]) => E(g, X + a, Y + b, 6, 5, 'rgba(10,80,70,.35)')); break;
    default: face(RND);
  }
  if (i === 6) [-1, 1].forEach(s => E(g, X + s * 24, Y - 5, 18, 23, '#26222e', s * 0.45));
  // cheeks, muzzle and nose
  if (i !== 6 && i !== 3) [-1, 1].forEach(s => E(g, X + s * 46, Y + 20, 13, 9, i === 2 || i === 7 ? 'rgba(255,120,150,.4)' : 'rgba(255,70,80,.3)'));
  if ([1, 5, 9].includes(i)) { E(g, X, Y + 26, 34, 27, L(g, 96, 0, 166, 0, i === 1 ? '#f0cda6' : '#fff6e6', i === 1 ? '#c99868' : '#e2c9a4')); }
  if (i === 6) E(g, X, Y + 27, 28, 21, '#ffffff');
  const nose = (w: number, h: number, y: number, col = INK) => { B(g, X, Y + y, w, h, col); E(g, X - w * 0.3, Y + y - h * 0.4, w * 0.28, h * 0.24, 'rgba(255,255,255,.75)'); };
  if (i === 0) nose(11, 9, 22); if (i === 1 || i === 6) nose(13, 9, 14); if (i === 5 || i === 9) nose(13, 9, 13, i === 9 ? '#e8677a' : '#6b2a20'); if (i === 10) nose(15, 23, 10, '#2c2a3a');
  if (i === 2 || i === 3) P(g, i === 2 ? `M${X - 18} ${Y + 8} Q${X} ${Y - 6} ${X + 18} ${Y + 8} Q${X} ${Y + 30} ${X - 18} ${Y + 8}Z` : `M${X - 12} ${Y + 4} Q${X} ${Y - 6} ${X + 12} ${Y + 4} L${X} ${Y + 32}Z`, L(g, X - 16, Y, X + 16, Y + 24, '#ffd060', '#f0891c', '#a8500c'));
  if (i === 7 || i === 11) [-1, 1].forEach(s => E(g, X + s * (i === 7 ? 15 : 19), Y + (i === 7 ? 30 : 12), 4.5, 6, i === 7 ? '#c06a98' : '#1b5a48', s * 0.4)); if (i === 4) [-1, 1].forEach(s => E(g, X + s * 9, Y - 4, 3, 3.4, '#255c1c'));
}
function features(g: G2, i: number, mood: Mood, blink: boolean) {
  const [ex, ey, r] = EYES[i], look = mood === 'think' ? [0.3, -0.35] : mood === 'sad' ? [0, 0.35] : [0.12, 0];
  [-1, 1].forEach(s => {
    const x = X + s * ex, y = ey;
    if (blink || (mood === 'happy' && i !== 3)) { const u = mood === 'happy' ? -1 : 1; P(g, `M${x - r} ${y - u * -2} Q${x} ${y + u * r * 1.1} ${x + r} ${y - u * -2}`, '', i === 6 ? '#fff' : INK, 5); }
    else {
      const big = r * 1.18; E(g, x, y, big, big * 1.1, i === 6 ? '#ffffff' : '#fffdf8'); E(g, x + look[0] * r, y + look[1] * r, r * 0.82, r * 0.92, [0, 3, 5, 9].includes(i) ? '#9a5a14' : i === 8 ? '#5a2fb0' : i === 7 ? '#5a4ad0' : INK); E(g, x + look[0] * r, y + look[1] * r, r * 0.56, r * 0.64, INK); E(g, x + look[0] * r - r * 0.3, y + look[1] * r - r * 0.36, r * 0.3, r * 0.3, '#fff'); E(g, x + look[0] * r + r * 0.28, y + look[1] * r + r * 0.34, r * 0.14, r * 0.14, '#fff');
      if (mood === 'sad') { g.save(); g.beginPath(); g.ellipse(x, y, big + 1, big * 1.1 + 1, 0, 0, 7); g.clip(); g.fillStyle = i === 6 ? '#26222e' : i === 2 ? '#dfe3f0' : i === 3 ? '#e8c99a' : shade(FUR[i], -0.1); g.translate(x, y - big * 0.55); g.rotate(s * 0.4); g.fillRect(-big * 1.6, -big * 1.4, big * 3.2, big * 1.4); g.restore(); }
      if (i === 7 || i === 3) P(g, `M${x + s * big * 0.7} ${y - big * 0.7} l${s * 8} -6 M${x + s * big * 0.95} ${y - big * 0.2} l${s * 9} -2`, '', INK, 3);
    }
    // eyebrows do most of the acting
    const by = y - r * (mood === 'happy' ? 2.2 : 1.85), inn = mood === 'sad' ? -7 : mood === 'think' ? (s > 0 ? -5 : 4) : 1, bc = i === 2 || i === 6 ? '#1b1226' : shade(FUR[i], -0.55);
    if (i !== 6 || mood !== 'idle') P(g, `M${x + s * r * 1.05} ${by + (mood === 'sad' ? 5 : 1)} Q${x + s * r * 0.1} ${by - 5 + inn * 0.4} ${x - s * r * 0.8} ${by + inn}`, '', i === 6 ? '#8d879c' : bc, 4.6);
  });
  if (mood === 'sad') P(g, `M${X + ex + 6} ${ey + r + 4} q8 12 0 17 q-8 -5 0 -17Z`, '#7fd0ff');
  // mouths sit under each one's own nose
  const my = Y + [40, 34, 32, 40, 20, 33, 32, 48, 34, 33, 42, 38][i], w = i === 4 ? 40 : i === 11 ? 34 : i === 2 || i === 3 ? 13 : 19;
  if (i === 2 || i === 3) { if (mood === 'happy') P(g, `M${X - 12} ${Y + 15} Q${X} ${Y + 44} ${X + 12} ${Y + 15}Z`, '#b8323c'); return; }
  if (mood === 'happy') { const h = i === 4 ? 30 : 24; P(g, `M${X - w} ${my - 4} Q${X} ${my + 2} ${X + w} ${my - 4} Q${X + w * 0.8} ${my + h} ${X} ${my + h} Q${X - w * 0.8} ${my + h} ${X - w} ${my - 4}Z`, '#5a1224'); g.save(); g.clip(new Path2D(`M${X - w} ${my - 4} Q${X} ${my + 2} ${X + w} ${my - 4} Q${X + w * 0.8} ${my + h} ${X} ${my + h} Q${X - w * 0.8} ${my + h} ${X - w} ${my - 4}Z`)); E(g, X, my + h, w * 0.62, 11, '#f0788a'); if (![4, 8].includes(i)) { g.fillStyle = '#fff'; g.fillRect(X - w * 0.7, my - 8, w * 1.4, 10); } g.restore(); }
  else if (mood === 'sad') P(g, `M${X - w * 0.7} ${my + 10} Q${X} ${my - 5} ${X + w * 0.7} ${my + 10}`, '', INK, 4.5);
  else if (mood === 'think') P(g, `M${X - 4} ${my + 4} Q${X + 6} ${my - 1} ${X + 15} ${my + 2}`, '', INK, 4.5);
  else { P(g, `M${X - w} ${my} Q${X - w * 0.4} ${my + 12} ${X} ${my + 2} Q${X + w * 0.4} ${my + 12} ${X + w} ${my}`, '', INK, 4.2); if ([0, 5, 9].includes(i)) P(g, `M${X + 9} ${my + 7} l4 8 4 -9Z`, '#fff'); if (i === 11) [-18, 14].forEach(a => P(g, `M${X + a} ${my + 6} l5 9 5 -8Z`, '#fff')); }
}
/** one small thing each that nobody else has */
function extras(g: G2, i: number) {
  const bow = (x: number, y: number, c: string, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); P(g, 'M0 0 C-12 -20 -36 -20 -36 -2 C-36 18 -12 18 0 0 C12 -20 36 -20 36 -2 C36 18 12 18 0 0Z', L(g, -36, -14, 36, 16, shade(c, 0.35), c, shade(c, -0.45))); B(g, 0, 0, 8, 9, c); g.restore(); };
  const holly = (x: number, y: number) => { [[-0.5, -14], [0.6, 14]].forEach(([r, d]) => { g.save(); g.translate(x + d, y); g.rotate(r); P(g, 'M-15 0 q4 -3 5 -8 q5 3 10 -1 q5 4 10 1 q0 5 5 8 q-5 3 -5 8 q-5 -3 -10 1 q-5 -4 -10 -1 q-1 -5 -5 -8Z', L(g, -14, -8, 14, 8, '#5fd07a', '#176b34')); g.restore(); }); [[-4, 0], [5, -3], [2, 6]].forEach(([a, b]) => B(g, x + a, y + b, 5.5, 5.5, '#e8202c')); };
  const bell = (x: number, y: number) => { B(g, x, y, 12, 12, '#f0b63a'); P(g, `M${x - 9} ${y + 3} h18 M${x} ${y + 3} v7`, '', '#7a4a0c', 2.6); };
  switch (i) {
    case 0: P(g, 'M80 196 C104 222 156 222 180 196', '', '#1d7a4a', 24); P(g, 'M80 193 C104 217 156 217 180 193', '', '#2fa866', 15); P(g, 'M160 208 L172 262', '', '#1d7a4a', 25); P(g, 'M161 208 L172 258', '', '#2fa866', 17); for (let n = -1; n < 2; n++) P(g, `M${174 + n * 7} 270 v11`, '', '#fff8ec', 4); break;
    case 1: bow(X, 210, '#2f9e55', 0.9); bell(X, 214); break;
    case 2: P(g, `M${X - 64} ${Y - 6} C${X - 62} ${Y - 88} ${X + 62} ${Y - 88} ${X + 64} ${Y - 6}`, '', '#ffc95c', 9); [-1, 1].forEach(s => { for (let n = 0; n < 8; n++) B(g, X + s * 66 + Math.cos(n * 0.785) * 11, Y + 2 + Math.sin(n * 0.785) * 13, 9, 9, '#ff8ad0'); B(g, X + s * 66, Y + 2, 13, 15, '#ff8ad0'); }); break;
    case 3: [-1, 1].forEach(s => { g.strokeStyle = '#f0c04a'; g.lineWidth = 5; g.beginPath(); g.arc(X + s * 26, Y - 8, 29, 0, 7); g.stroke(); P(g, `M${X + s * 26 - 17} ${Y - 22} l9 -8`, '', 'rgba(255,255,255,.8)', 4); }); bow(X, 212, '#e8a21c', 0.7); break;
    case 4: bow(X, 210, '#ffc95c', 0.95); break;
    case 5: holly(X + 34, Y - 66); bell(X, 214); break;
    case 6: P(g, 'M80 196 C104 222 156 222 180 196', '', '#5a2f9a', 24); for (let n = 0; n < 6; n++) P(g, `M${88 + n * 16} ${198 + Math.sin(((n + 0.5) / 6) * Math.PI) * 14} l4 13`, '', '#ffc95c', 6); break;
    case 7: holly(X - 40, Y - 44); break;
    case 8: P(g, `M${X} ${Y + 27} C${X - 14} ${Y + 14} ${X - 34} ${Y + 20} ${X - 42} ${Y + 32} C${X - 24} ${Y + 40} ${X - 10} ${Y + 38} ${X} ${Y + 31} C${X + 10} ${Y + 38} ${X + 24} ${Y + 40} ${X + 42} ${Y + 32} C${X + 34} ${Y + 20} ${X + 14} ${Y + 14} ${X} ${Y + 27}Z`, L(g, 90, 0, 172, 0, '#ffffff', '#cbc3de')); break;
    case 9: P(g, 'M80 196 C104 222 156 222 180 196', '', '#3a7ac8', 24); [92, 116, 140, 164].forEach((x, n) => E(g, x, 203 + (n % 3 ? 9 : 0), 5, 5, '#fff')); break;
    case 10: bow(X - 44, Y - 48, '#ff6fa8', 0.62); break;
    case 11: for (let n = 0; n < 15; n++) { const a = n / 14, x = 82 + a * 96, y = 196 + Math.sin(a * Math.PI) * 18; for (let k = 0; k < 5; k++) P(g, `M${x} ${y} l${Math.cos(k * 1.26 + n) * 12} ${Math.sin(k * 1.26 + n) * 12}`, '', n % 2 ? '#ffd76a' : '#fff3c4', 3); } break;
  }
}
function santaHat(g: G2, i: number) {
  const y = [Y - 50, Y - 52, Y - 52, Y - 52, Y - 68, Y - 58, Y - 54, Y - 54, Y - 76, Y - 54, Y - 54, Y - 56][i], w = i === 4 ? 40 : 52;
  g.save(); g.translate(X, y); g.rotate(-0.08); if (i === 4) g.scale(0.78, 0.78); P(g, `M${-w} 0 C${-w * 0.8} -52 -14 -76 26 -72 C64 -68 86 -44 88 -8 C74 -26 62 -30 52 -26 L${w} 0Z`, L(g, -50, -60, 80, 0, '#ff5a45', '#e02718', '#8d120a')); P(g, 'M30 -58 C46 -52 52 -40 52 -26', '', 'rgba(90,0,0,.45)', 5); P(g, 'M-34 -22 C-24 -44 -8 -56 8 -60', '', 'rgba(255,255,255,.3)', 7);
  for (let n = 0; n < 9; n++) B(g, -w - 2 + (n * (w * 2 + 4)) / 8, 2 + Math.cos(n * 1.7) * 2, 13, 13, '#f4f0fa'); B(g, 89, -2, 14, 14, '#f4f0fa'); g.restore();
}
const store = new Map<string, HTMLCanvasElement>();
/** one figure, painted at this scale and kept */
export function figure(icon: number, c: string, mood: Mood, o: { hat?: boolean; blink?: boolean; wave?: boolean; scale?: number } = {}) {
  const k = o.scale || 1; const id = [icon, c, mood, o.hat ? 1 : 0, o.blink ? 1 : 0, o.wave ? 1 : 0, k].join(), had = store.get(id);
  // the ones not seen for longest make room, so that they are never all painted again at once
  if (had) { store.delete(id); store.set(id, had); return had; } while (store.size > (light.on ? 90 : 160)) store.delete(store.keys().next().value!);
  return once(store, id, CW * k, CH * k, g => {
    g.scale(k, k); g.translate(0, UP); jumper(g, c, icon, mood, !!o.wave); g.save(); if (mood === 'sad') g.translate(0, 9); else if (mood === 'think') { g.translate(X, 190); g.rotate(0.06); g.translate(-X, -190); }
    head(g, icon, mood); features(g, icon, mood, !!o.blink); extras(g, icon); if (o.hat) santaHat(g, icon); g.restore(); if (mood === 'think') thinker(g, c, icon);
  });
}
/** a living figure on the TV, standing with the bottom of its picture at y. seed keeps two of them from moving in step */
export function act(g: G2, icon: number, c: string, mood: Mood, x: number, y: number, h: number, now: number, seed: number, hat = false) {
  const q = now / 1000 + seed * 1.7, happy = mood === 'happy', hop = happy ? Math.abs(Math.sin(q * 5.2)) * 0.07 : 0, blink = !happy && q % 3.7 < 0.13, w = (h * CW) / CH;
  const c0 = figure(icon, c, mood, { hat, blink, wave: happy && Math.floor(q * 5.2) % 2 === 0, scale: h > (light.on ? 440 : 360) ? 2 : h > 170 ? 1.2 : 0.7 });
  g.save(); g.translate(x, y - hop * h); g.rotate(happy ? Math.sin(q * 5.2) * 0.035 : Math.sin(q * 1.3) * 0.012); g.scale(1, 1 + (happy ? 0 : Math.sin(q * 2.1) * 0.008)); put(g, c0, -w / 2, -h, w, h); g.restore();
}
/** just the face, in a ring of the player's colour: 130 wide by 160 tall for a ring of 100, whose middle is 98 down to leave room for a hat */
export function face(icon: number, c: string, px: number, hat = false) {
  const s = Math.max(48, Math.ceil(px / 24) * 24);
  return once(store, ['face', icon, c, s, hat ? 1 : 0].join(), s * 1.3, s * 1.6, g => {
    g.scale(s / 100, s / 100); g.translate(65, 98); E(g, 0, 0, 50, 50, '#fff8ec'); E(g, 0, 0, 46, 46, glow(g, -12, -16, 4, 60, shade(c, 0.4), c, shade(c, -0.4)));
    g.save(); g.beginPath(); g.rect(-65, -98, 130, 98); g.arc(0, 0, 46, 0, Math.PI); g.clip(); const k = 0.6, y = icon === 8 ? 6 : icon === 7 || icon === 0 ? 5 : 2; g.translate(-X * k, -Y * k + y); g.scale(k, k); head(g, icon, 'idle'); features(g, icon, 'idle', false); if (icon !== 0 && icon !== 6 && icon !== 9 && icon !== 11) extras(g, icon); if (hat) santaHat(g, icon); g.restore();
  });
}
/** a player's badge on the TV: their face in a ring of radius r, middle at x, y */
export function badge(g: G2, icon: number, c: string, x: number, y: number, r: number, hat = false) { if (r < 3) return; const k = r * 1.3; put(g, face(icon, c, r * 2, hat), x - k, y - r * 1.96, k * 2, r * 3.2); }
/** a face without the empty space above it, square */
function trim(f: HTMLCanvasElement) { const c = document.createElement('canvas'); c.width = c.height = f.width; c.getContext('2d')!.drawImage(f, 0, f.width - f.height); return c; }
const urls = new Map<string, string>();
/** the same pictures for the phone, as addresses for an img */
export function faceUrl(icon: number, c: string, px = 96) { const k = icon + c + px; let u = urls.get(k); if (!u) { u = trim(face(icon, c, px)).toDataURL(); urls.set(k, u); } return u; }
/** a player's face for the phone, a little taller than the words beside it (.pface in start.css). big: for a button to change it */
export const faceImg = (icon: number, c: string, big = false) => `<img class="pface${big ? ' pbig' : ''}" alt="" src="${faceUrl(icon, c, big ? 216 : 96)}">`;
export function figureUrl(icon: number, c: string, mood: Mood, hat = false) { const k = [icon, c, mood, hat].join(); let u = urls.get(k); if (!u) { u = figure(icon, c, mood, { hat, wave: true, scale: 1.4 }).toDataURL(); urls.set(k, u); } return u; }
