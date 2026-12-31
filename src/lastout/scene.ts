// Last One Out's pictures, painted in code: the front of the house, the hall, five rooms and the vault, each lit as a torch would show it, and the
// things that live there. A picture in art/ takes a painted one's place by name: S1_lastout (the start screen), S1_lastout_hall, _cellar, _nursery,
// _pantry, _lift, _gallery and _vault. Everything is painted once and kept.
import { W, H, type G2 } from '../party/stage';
import { dots, light } from '../party/light';
import { ART, sceneUrl, type StartScene } from '../party/start';
import { path as P, oval as E, round as B, line as L, glow, once, shade } from '../party/brush';
import { TUNES } from './sound';
import type { Room } from './house';
/** a steady "random" number for drawing, 0 to 1 */
export const rnd = (i: number, k = 0) => Math.abs((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1);
const store = new Map<string, HTMLCanvasElement>(), INK = '#0b0910';
const make = (key: string, w: number, h: number, paint: (g: G2) => void) => once(store, key, w, h, paint);
const box = (g: G2, x: number, y: number, w: number, h: number, fill: string | CanvasGradient) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
const web = (g: G2, x: number, y: number, r: number, a0: number) => { g.strokeStyle = 'rgba(230,230,240,.35)'; g.lineWidth = 2; for (let i = 0; i <= 5; i++) { const a = a0 + (i / 5) * (Math.PI / 2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } for (let k = 1; k < 6; k++) { g.beginPath(); for (let i = 0; i <= 5; i++) { const a = a0 + (i / 5) * (Math.PI / 2), q = (r * k) / 6 * (i % 1 ? 1 : 0.96); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); } };
const boards = (g: G2, y: number, c: string, n = 14) => { box(g, 0, y, W, H - y, L(g, 0, y, 0, H, c, shade(c, -0.55))); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4; for (let i = 0; i <= n; i++) { const u = i / n; g.beginPath(); g.moveTo(W * (0.2 + u * 0.6), y); g.lineTo(W * (-0.5 + u * 2), H); g.stroke(); } };
const eyes = (g: G2, x: number, y: number, s: number, c = '#ffd76a') => { for (const d of [-1, 1]) { E(g, x + d * s, y, s * 0.62, s * 0.5, c); E(g, x + d * s, y, s * 0.16, s * 0.44, INK); } };

// ---------- things that turn up in more than one place ----------
export const DOLL_W = 170, DOLL_H = 250;
/** a china doll on her shelf. turn: 0 facing away, 1 half round, 2 looking at you */
export const doll = (i: number, turn: 0 | 1 | 2) => make(`doll${i}/${turn}`, DOLL_W, DOLL_H, g => {
  const dress = ['#8a3a4a', '#3a5a7a', '#7a6a3a', '#5a3a6a', '#3a6a5a'][i % 5], hair = ['#2a1a14', '#8a5a2a', '#1a1a1e', '#6a2a1a', '#c0a060'][i % 5];
  P(g, 'M85 118 C40 130 24 210 18 246 H152 C146 210 130 130 85 118Z', L(g, 0, 118, 170, 246, shade(dress, 0.2), dress, shade(dress, -0.5))); for (let k = 0; k < 9; k++) E(g, 24 + k * 15, 244, 9, 7, '#e8dfd0'); P(g, 'M50 140 C30 160 26 190 34 204 M120 140 C140 160 144 190 136 204', '', '#e8dccb', 13);
  E(g, 85, 74, 58, 60, hair); for (const d of [-1, 1]) for (let k = 0; k < 4; k++) B(g, 85 + d * (52 + (k % 2) * 6), 78 + k * 20, 13, 13, hair); if (!turn) { P(g, 'M52 22 Q85 50 118 22 L108 50 Q85 34 62 50Z', dress); return; }
  const o = turn === 1 ? 20 : 0; B(g, 85 + o * 0.5, 82, 44, 47, '#f0e4d6'); P(g, `M${43 + o * 0.4} 66 Q${85 + o} 22 127 66 Q${85 + o} 50 ${43 + o * 0.4} 66Z`, hair); E(g, 62 + o, 100, 9, 6, 'rgba(210,90,90,.55)'); E(g, 108 + o, 100, 9, 6, 'rgba(210,90,90,.55)');
  for (const x of [68 + o, 102 + o]) { E(g, x, 82, 11, 12, '#141018'); if (turn === 2) { E(g, x, 82, 9, 10, '#f8f4ea'); E(g, x, 82, 4, 5, '#a01820'); } P(g, `M${x - 11} 70 q11 -8 22 0`, '', hair, 3); } P(g, `M${79 + o} 112 q6 -7 12 0 q-6 7 -12 0Z`, '#a01820'); if (i % 2) P(g, `M${96 + o} 60 l8 12 -7 9 9 14`, '', '#5a4a44', 2.4);
});
/** where the dolls sit in the nursery, in the stage's coordinates: the middle of each, where its feet are, and its size. Four are in the part a phone shows */
export const DOLLS: [number, number, number][] = [[194, 386, 0.5], [194, 652, 0.52], [632, 728, 0.66], [934, 616, 0.56], [1086, 722, 0.62], [1712, 636, 0.72], [880, 936, 1.15]];
export const dolls = (g: G2, turn: 0 | 1 | 2) => DOLLS.forEach(([x, y, s], i) => g.drawImage(doll(i, turn), x - (DOLL_W * s) / 2, y - DOLL_H * s, DOLL_W * s, DOLL_H * s));
/** their eyes, once they can see you */
export const glare = (g: G2, now: number) => { g.fillStyle = '#ff2a2a'; DOLLS.forEach(([x, y, s]) => { for (const d of [-17, 17]) { g.beginPath(); g.arc(x + d * s, y - (DOLL_H - 82) * s, (5 + Math.sin(now / 90) * 1.5) * Math.max(0.8, s), 0, 7); g.fill(); } }); };
export const FIG_W = 260, FIG_H = 720;
/** whoever it is that lives here: tall, thin, pale and very polite */
export const figure = () => make('figure', FIG_W, FIG_H, g => {
  P(g, 'M130 150 C80 156 58 190 54 260 C50 380 66 560 60 716 H200 C194 560 210 380 206 260 C202 190 180 156 130 150Z', L(g, 40, 0, 220, 0, '#1c1a24', '#0c0b12', '#050508')); P(g, 'M58 230 C30 330 26 430 40 520 M202 230 C230 330 234 430 220 520', '', '#0f0e16', 34);
  for (const [x, d] of [[40, -1], [220, 1]] as number[][]) for (let k = 0; k < 4; k++) P(g, `M${x + (k - 1.5) * 7} 520 q${d * 3} 40 ${(k - 1.5) * 5} ${72 + (k % 2) * 12}`, '', '#d8d4c4', 6); P(g, 'M104 158 L130 240 156 158Z', '#e4dfd0'); P(g, 'M130 170 l-14 -9 v18Z M130 170 l14 -9 v18Z', '#4a0c12');
  g.save(); g.translate(130, 86); g.rotate(0.12); E(g, 0, 0, 50, 72, glow(g, -10, -14, 6, 80, '#f4f1e4', '#c8c4b4', '#6a685e')); for (const d of [-1, 1]) { E(g, d * 20, -6, 15, 19, glow(g, d * 20, -6, 3, 20, '#000', '#1a1418', 'rgba(60,50,50,0)')); E(g, d * 20, -4, 2.6, 2.6, '#fff'); } P(g, 'M-26 30 Q0 58 26 30 Q0 44 -26 30Z', '#120608'); for (let k = -3; k < 4; k++) P(g, `M${k * 6} ${36 + (3 - Math.abs(k)) * 1.6} v7`, '', '#d8d0b8', 2.4); P(g, 'M-50 -30 C-44 -84 44 -84 50 -30 C30 -58 -30 -58 -50 -30Z', '#0a090e'); g.restore();
});
/** the same face, much too close */
export const fright = () => make('fright', 700, 700, g => {
  g.fillStyle = glow(g, 350, 350, 60, 350, '#dcd8c6', '#a8a494', 'rgba(20,16,20,0)'); g.fillRect(0, 0, 700, 700); E(g, 350, 340, 210, 292, glow(g, 310, 250, 20, 330, '#f6f3e8', '#cfcaba', '#6d695c')); for (const d of [-1, 1]) { E(g, 350 + d * 86, 290, 72, 86, glow(g, 350 + d * 86, 290, 14, 88, '#000', '#0a0406', 'rgba(70,50,50,0)')); E(g, 350 + d * 80, 298, 9, 9, '#fff'); for (let k = 0; k < 4; k++) P(g, `M${350 + d * (60 + k * 18)} 372 q${d * 8} 40 ${d * -4} ${70 + k * 14}`, '', 'rgba(60,40,44,.5)', 3); }
  P(g, 'M210 440 Q350 400 490 440 Q470 620 350 628 Q230 620 210 440Z', '#0c0406'); for (let k = 0; k < 9; k++) { P(g, `M${232 + k * 27} ${437 - Math.sin((k / 8) * Math.PI) * 14} l10 ${44 + (k % 3) * 10} 10 -${44 + (k % 3) * 10}Z`, '#e8e0c8'); P(g, `M${252 + k * 22} ${610 - Math.abs(k - 4) * 9} l9 -40 9 40Z`, '#d8d0b4'); }
});
/** a haul: coins, notes, rings, watches, candlesticks, pearls */
export const thing = (k: number) => make('thing' + k, 90, 90, g => {
  if (k === 0) for (const [x, y] of [[34, 58], [56, 62], [45, 46]] as number[][]) { E(g, x, y + 4, 19, 12, '#7a4a10'); E(g, x, y, 19, 12, '#f0b83c'); E(g, x, y, 12, 7, '#ffe08a'); }
  else if (k === 1) { g.save(); g.translate(45, 48); g.rotate(-0.25); box(g, -32, -18, 64, 36, '#2f6a4a'); box(g, -28, -14, 56, 28, '#8fd0a4'); E(g, 0, 0, 11, 11, '#2f6a4a'); g.restore(); }
  else if (k === 2) { P(g, 'M45 80 A21 21 0 1 1 45.1 80', '', '#e8b03a', 8); P(g, 'M45 40 L30 24 38 12 H52 L60 24Z', '#7ae0f0', '#dff9ff', 2); }
  else if (k === 3) { P(g, 'M45 24 V8', '', '#d0a040', 5); E(g, 45, 52, 29, 29, '#c8902c'); E(g, 45, 52, 22, 22, '#f8f2dc'); P(g, 'M45 52 V36 M45 52 L56 58', '', INK, 3.4); }
  else if (k === 4) { P(g, 'M22 80 H68 L56 70 H50 V38 H62 V30 H28 V38 H40 V70 H34Z', L(g, 20, 0, 70, 0, '#fff', '#b8bcc8', '#6a6e7c')); box(g, 38, 10, 14, 21, '#f2ead4'); }
  else for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283; B(g, 45 + Math.cos(a) * 27, 48 + Math.sin(a) * 23, 7.5, 7.5, '#e8e2ee'); }
});
/** the three treasures: a goblet, a crown, a skull made of diamonds */
export const treasure = (k: number) => make('treasure' + k, 180, 180, g => {
  if (k === 0) { P(g, 'M44 26 H136 C136 82 118 104 98 108 V138 H124 V154 H56 V138 H82 V108 C62 104 44 82 44 26Z', L(g, 40, 0, 140, 0, '#ffe9a0', '#e0a02c', '#7a4a0c')); for (let i = 0; i < 3; i++) B(g, 66 + i * 24, 62, 8, 8, ['#c8202c', '#2c7ad0', '#2ca05a'][i]); }
  else if (k === 1) { P(g, 'M22 134 L14 54 L52 92 L90 30 L128 92 L166 54 L158 134Z', L(g, 0, 30, 0, 140, '#fff0a8', '#e8aa34', '#8a560e')); box(g, 22, 130, 136, 22, '#a86a14'); for (let i = 0; i < 5; i++) B(g, 40 + i * 25, 141, 8, 8, i % 2 ? '#2c7ad0' : '#d0202c'); for (const [x, y] of [[14, 52], [90, 26], [166, 52]] as number[][]) B(g, x, y, 11, 11, '#f0e8f4'); }
  else { P(g, 'M90 14 C34 14 14 58 22 98 C26 116 44 120 46 134 V162 H134 V134 C136 120 154 116 158 98 C166 58 146 14 90 14Z', L(g, 20, 0, 160, 160, '#ffffff', '#a8e4f8', '#4a8ab8')); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(24 + i * 17, 90); g.lineTo(90, 14 + (i % 3) * 10); g.stroke(); } E(g, 62, 84, 20, 23, '#0c1420'); E(g, 118, 84, 20, 23, '#0c1420'); P(g, 'M90 100 l-9 20 h18Z', '#0c1420'); for (let i = 0; i < 6; i++) box(g, 52 + i * 14, 138, 3, 24, '#1c3448'); E(g, 62, 84, 6, 6, '#e02030'); E(g, 118, 84, 6, 6, '#e02030'); }
});
export const jarPic = (k: number) => make('jar' + k, 120, 150, g => {
  const c = ['#7a9a3a', '#a86a2a', '#5a8a8a', '#8a4a6a', '#9a8a3a', '#4a6a9a'][k % 6]; box(g, 26, 8, 68, 22, '#7a6a5a'); P(g, 'M24 32 H96 C110 44 110 60 108 142 H12 C10 60 10 44 24 32Z', L(g, 10, 0, 110, 0, shade(c, 0.35), c, shade(c, -0.6)));
  if (k % 3 === 0) for (const [x, y] of [[42, 84], [74, 100], [52, 120]] as number[][]) { E(g, x, y, 13, 13, '#f2eee2'); E(g, x + 2, y, 6, 6, '#4a7a3a'); E(g, x + 2, y, 3, 3, INK); } else if (k % 3 === 1) for (let i = 0; i < 4; i++) P(g, `M${28 + i * 18} 134 q-6 -30 4 -56`, '', '#d8b494', 11); else for (let i = 0; i < 5; i++) { E(g, 30 + (i % 3) * 28, 78 + i * 13, 10, 7, '#1a1210'); P(g, `M${20 + (i % 3) * 28} ${70 + i * 13} l20 16 M${40 + (i % 3) * 28} ${70 + i * 13} l-20 16`, '', '#1a1210', 2); }
  P(g, 'M24 44 q-4 40 0 88', '', 'rgba(255,255,255,.5)', 6); box(g, 34, 52, 52, 18, 'rgba(240,230,200,.8)');
});
export const spider = () => make('spider', 120, 100, g => { for (const d of [-1, 1]) for (let i = 0; i < 4; i++) P(g, `M60 52 Q${60 + d * 30} ${14 + i * 12} ${60 + d * (50 + (i % 2) * 6)} ${36 + i * 18}`, '', '#0c080a', 4.5); B(g, 60, 62, 21, 24, '#2a1c1e'); B(g, 60, 38, 13, 12, '#2a1c1e'); for (const x of [54, 66]) E(g, x, 34, 3, 3, '#e02a2a'); });

// ---------- the rooms, 1920 x 1080, as they would look with the lights on ----------
function stones(g: G2, y1: number, c: string) { box(g, 0, 0, W, y1, c); for (let r = 0; r * 74 < y1; r++) for (let k = -1; k < 14; k++) { const x = k * 150 + (r % 2) * 75, q = rnd(k + 20, r); g.fillStyle = shade(c, (q - 0.5) * 0.4); g.fillRect(x + 4, r * 74 + 4, 142, 66); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x + 4, r * 74 + 4, 142, 6); } }
const PAINT: Record<Room | 'hall' | 'vault', (g: G2) => void> = {
  cellar(g) {
    stones(g, 800, '#5e5a5c'); boards(g, 790, '#4a4442', 9); for (const x of [180, 760, 1340]) { P(g, `M${x} 800 V330 Q${x + 200} 60 ${x + 400} 330 V800Z`, L(g, 0, 100, 0, 800, '#141216', '#2c282c')); P(g, `M${x} 800 V330 Q${x + 200} 60 ${x + 400} 330 V800`, '', '#8a8284', 26); }
    // wine racks, a stair going up into nothing, barrels, and a long box with its lid not quite on
    for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) { const x = 236 + k * 58, y = 420 + r * 74; box(g, x - 26, y - 30, 54, 66, '#3a2418'); E(g, x, y, 21, 21, ['#2c4a34', '#4a1c24', '#33404a'][(k + r) % 3]); E(g, x, y, 8, 8, '#b8a878'); } for (let i = 0; i < 8; i++) box(g, 830 + i * 14, 760 - i * 52, 290 - i * 14, 52, i % 2 ? '#7a7070' : '#8a8080');
    for (const [x, y, s] of [[1420, 760, 1], [1600, 770, 1.05], [1510, 600, 0.95]] as number[][]) { g.save(); g.translate(x, y); g.scale(s, s); B(g, 0, 0, 98, 104, '#8a5630'); for (const q of [-60, -20, 20, 60]) P(g, `M${q} -84 Q${q * 1.25} 0 ${q} 84`, '', '#4a2a14', 5); P(g, 'M-90 -44 Q0 -66 90 -44 M-90 44 Q0 66 90 44', '', '#3c3c44', 12); E(g, 0, 10, 12, 12, '#2a180c'); g.restore(); }
    P(g, 'M560 1010 L640 900 H1180 L1260 1010Z', '#5a3822'); P(g, 'M560 1010 H1260 V1064 H560Z', '#3a2212'); P(g, 'M600 984 L690 880 H1222 L1290 960Z', '#7a4c2c', '#2a160a', 6); for (let k = 0; k < 4; k++) P(g, `M${760 + k * 14} 1012 q-4 22 ${k * 3 - 4} 34`, '', '#c8c4a8', 9);
    for (const x of [640, 1240]) for (let k = 0; k < 9; k++) P(g, `M${x} ${k * 34} m-9 0 a9 15 0 1 0 18 0 a9 15 0 1 0 -18 0`, '', '#6a6468', 6); web(g, 0, 0, 330, 0); web(g, W, 0, 280, Math.PI / 2);
  },
  nursery(g) {
    box(g, 0, 0, W, 800, '#7a8a88'); for (let i = 0; i < 24; i++) box(g, i * 80, 0, 40, 800, '#6a7a7a'); for (let i = 0; i < 90; i++) { const x = 20 + (i % 15) * 130 + (Math.floor(i / 15) % 2) * 64, y = 50 + Math.floor(i / 15) * 130; E(g, x, y, 12, 12, 'rgba(190,120,120,.55)'); P(g, `M${x} ${y + 12} q8 18 0 34`, '', 'rgba(70,100,70,.6)', 4); } P(g, 'M1010 0 Q980 180 1060 300 T1040 560', '', 'rgba(40,40,36,.4)', 26); boards(g, 800, '#6a4a34');
    // the window, the cot, the dolls' house and a rocking horse. The dolls themselves are drawn on top, because they move
    box(g, 830, 120, 280, 400, '#d8d0c0'); box(g, 850, 140, 240, 360, L(g, 0, 140, 0, 500, '#1a2a4a', '#4a5a78')); E(g, 1010, 230, 42, 42, '#f0ecd8'); P(g, 'M970 140 V500 M850 320 H1090', '', '#d8d0c0', 14); P(g, 'M800 90 Q850 330 810 560 L890 540 Q900 300 880 90Z M1140 90 Q1090 330 1130 560 L1050 540 Q1040 300 1060 90Z', '#8a3a44');
    box(g, 90, 430, 640, 26, '#8a6a4a'); box(g, 90, 700, 640, 26, '#8a6a4a'); for (let i = 0; i < 13; i++) box(g, 1240 + i * 40, 520, 13, 300, '#e0d8c4'); box(g, 1220, 505, 520, 26, '#f0e8d4'); box(g, 1220, 800, 520, 30, '#c8c0ac'); P(g, 'M1250 740 Q1480 660 1730 740 V800 H1250Z', '#a8b8c8'); P(g, 'M1240 500 Q1480 330 1730 500', '', '#c8b8a8', 9); E(g, 1480, 700, 60, 46, '#3a3038');
    P(g, 'M330 1010 Q560 1090 790 1010', '', '#7a3a2a', 24); P(g, 'M440 900 Q560 850 680 900 L720 1020 M460 900 L410 1024 M640 910 L650 1020 M500 910 L490 1020', '', '#d8c8b0', 34); P(g, 'M660 890 Q720 800 700 760 L770 790 L740 840 Q740 890 700 930Z', '#d8c8b0'); E(g, 718, 792, 6, 7, INK); P(g, 'M690 756 Q650 800 660 880', '', '#5a2a1a', 20); box(g, 500, 868, 120, 30, '#a03038');
    P(g, 'M1080 640 L1160 560 1240 640Z', '#8a3a34'); box(g, 1090, 640, 140, 180, '#c8a878'); for (const [x, y] of [[1104, 660], [1172, 660], [1104, 740], [1172, 740]] as number[][]) { box(g, x, y, 44, 56, '#141018'); if (x > 1150 && y < 700) eyes(g, x + 22, y + 30, 8, '#e8d060'); }
  },
  pantry(g) {
    box(g, 0, 0, W, 810, '#6a7058'); for (let y = 0; y < 810; y += 90) for (let x = -1; x < 22; x++) { g.fillStyle = shade('#8a9078', (rnd(x + 4, y) - 0.6) * 0.35); g.fillRect(x * 90 + 3, y + 3, 84, 84); } boards(g, 800, '#4c4038'); for (const x of [90, 1330]) { box(g, x - 20, 90, 540, 730, '#4a3020'); for (let r = 0; r < 4; r++) { box(g, x, 110 + r * 175, 500, 160, '#1c120c'); for (let k = 0; k < 4; k++) g.drawImage(jarPic((k * 5 + r * 7 + (x > 900 ? 3 : 0)) % 6), x + 6 + k * 124, 118 + r * 175, 118, 148); } }
    // a butcher's table, hooks, and something in the sink
    P(g, 'M690 60 H1240', '', '#6a6a70', 14); for (let i = 0; i < 5; i++) { const x = 740 + i * 115; P(g, `M${x} 60 V150 q0 34 26 34 q24 0 22 -28`, '', '#a8a8b0', 8); if (i === 1) for (let k = 0; k < 7; k++) E(g, x + 26 + (k % 2) * 20 - 10, 200 + k * 26, 20, 19, '#e4dcc8'); if (i === 3) P(g, `M${x + 24} 180 q-50 90 -26 190 q26 40 52 0 q24 -100 -26 -190Z`, '#a85a4a'); }
    box(g, 680, 600, 560, 50, '#a87a4a'); box(g, 700, 650, 520, 180, '#5a3a22'); P(g, 'M800 592 L960 560 M960 560 l90 -24 10 30 -92 22Z', '', '#c8ccd4', 12); P(g, 'M960 562 l100 -30 14 34 -104 24Z', '#c8ccd4'); P(g, 'M1080 600 q40 -10 80 0 q-10 -60 -40 -60 q-30 0 -40 60', '#6a1a20'); E(g, 860, 610, 80, 9, 'rgba(110,16,20,.7)'); for (let k = 0; k < 6; k++) g.drawImage(spider(), 640 + rnd(k, 3) * 640, 690 + rnd(k, 4) * 300, 70, 58); web(g, W, 0, 300, Math.PI / 2);
  },
  lift(g) {
    box(g, 0, 0, W, H, L(g, 0, 0, W, 0, '#4a3c2c', '#8a7048', '#4a3c2c')); for (let i = 0; i < 5; i++) { const x = 60 + i * 368; box(g, x, 90, 330, 740, '#3a2a1c'); box(g, x + 14, 104, 302, 712, L(g, x, 100, x + 300, 800, '#7a5432', '#4e3420')); P(g, `M${x + 40} 780 V260 Q${x + 165} 110 ${x + 290} 260 V780Z`, '', '#c89c4c', 8); }
    // the mirror, the dial that has stopped between floors, and what the last guest wrote with their nails
    P(g, 'M790 720 V330 Q960 190 1130 330 V720Z', L(g, 790, 200, 1130, 720, '#2c3a44', '#8a9ca4', '#2a343c'), '#d8a84c', 18); P(g, 'M880 720 Q880 470 960 470 Q1040 470 1040 720Z', 'rgba(8,8,12,.75)'); E(g, 960, 440, 44, 54, 'rgba(8,8,12,.75)'); eyes(g, 960, 436, 13, '#e8e0c0'); P(g, 'M960 90 m-150 60 a150 130 0 0 1 300 0Z', '#e4d4a4', '#a87a2c', 10); P(g, 'M960 146 L880 78', '', '#a01820', 9); g.fillStyle = INK; g.font = '700 34px Georgia,serif'; g.textAlign = 'center'; ['1', '2', '3', '4', '?'].forEach((t, i) => { const a = Math.PI * (1 - (i + 0.5) / 5); g.fillText(t, 960 + Math.cos(a) * 116, 146 - Math.sin(a) * 90); });
    for (const x of [250, 1500]) for (let k = 0; k < 9; k++) P(g, `M${x + k * 15 + (k % 2) * 7} ${430 + rnd(k, x) * 60} q-14 90 ${rnd(k) * 20 - 20} ${170 + rnd(k, 2) * 120}`, '', '#d8c0a0', 4); g.save(); g.translate(1640, 330); g.rotate(-0.08); g.fillStyle = '#e8d8b8'; g.font = '700 74px Georgia,serif'; g.fillText('GO BACK', 0, 0); g.restore(); box(g, 0, 830, W, 250, '#5a1c22'); for (let i = 0; i < 40; i++) { P(g, `M${i * 50} 956 l25 -26 25 26 -25 26Z`, '#8a3a30'); } box(g, 0, 822, W, 16, '#c89c4c');
    for (let i = 0; i < 6; i++) { box(g, 420 + i * 0, 500 + i * 46, 60, 38, '#c89c4c'); E(g, 450, 519 + i * 46, 13, 13, i === 5 ? '#e03030' : '#f8f0d8'); }
  },
  gallery(g) {
    box(g, 0, 0, W, 800, '#5c1f2c'); for (let i = 0; i < 160; i++) { const x = (i % 20) * 100 + (Math.floor(i / 20) % 2) * 50, y = Math.floor(i / 20) * 100; P(g, `M${x} ${y + 20} q26 26 0 60 q-26 -34 0 -60Z`, 'rgba(255,190,150,.1)'); } box(g, 0, 690, W, 110, '#3a2218'); box(g, 0, 684, W, 12, '#a87a3c'); boards(g, 800, '#4c3020'); P(g, 'M560 800 H1360 L1640 1080 H280Z', '#7a2430'); P(g, 'M600 800 L340 1080 M1320 800 L1580 1080', '', '#d8a84c', 10);
    const sits = [['#c8a890', '#1a1418'], ['#a8b098', '#d8d4c8'], ['#d8c4b0', '#6a2a1a'], ['#b8b4c4', '#2a2430'], ['#c8b490', '#8a8078']]; [[80, 150, 280, 380], [430, 90, 330, 450], [830, 130, 280, 380], [1190, 80, 330, 450], [1590, 150, 270, 370]].forEach(([x, y, w, h], i) => {
      box(g, x - 26, y - 26, w + 52, h + 52, L(g, x, y, x + w, y + h, '#f0cc70', '#a8742c', '#6a4414')); box(g, x, y, w, h, L(g, 0, y, 0, y + h, '#2a2a24', '#0e0d0e')); const cx = x + w / 2, cy = y + h * 0.42, s = w / 300; P(g, `M${x} ${y + h} Q${x + 10} ${cy + 100 * s} ${cx} ${cy + 90 * s} Q${x + w - 10} ${cy + 100 * s} ${x + w} ${y + h}Z`, ['#2a2430', '#3a1c20', '#20342c', '#1c1c24', '#3a3020'][i]); E(g, cx, cy - 14 * s, 76 * s, 90 * s, sits[i][1]); B(g, cx, cy + 6 * s, 60 * s, 80 * s, sits[i][0]);
      eyes(g, cx, cy, 24 * s, '#f4f0e0'); P(g, `M${cx - 24 * s} ${cy + 52 * s} q${24 * s} ${(i % 2 ? 14 : -10) * s} ${48 * s} 0`, '', '#5a2424', 5 * s); P(g, `M${cx} ${cy + 8 * s} l${-8 * s} ${26 * s} h${14 * s}`, '', 'rgba(70,40,30,.7)', 4 * s); if (i === 2) P(g, `M${x + 20} ${y + 40} L${x + w - 30} ${y + h - 20} M${x + 60} ${y + 20} L${x + w - 10} ${y + h - 80} M${x + 6} ${y + 100} L${x + w - 90} ${y + h - 6}`, '', 'rgba(230,220,200,.8)', 6); });
    // a suit of armour that may have moved
    for (const x of [390, 1552]) { P(g, `M${x - 50} 560 H${x + 50} L${x + 40} 720 H${x + 30} V900 H${x + 6} V730 H${x - 6} V900 H${x - 30} V720 H${x - 40}Z`, L(g, x - 50, 0, x + 50, 0, '#c8ccd4', '#7a808c', '#3a3e48')); B(g, x - 58, 590, 24, 30, '#9aa0ac'); B(g, x + 58, 590, 24, 30, '#9aa0ac'); P(g, `M${x - 34} 552 V490 Q${x} 446 ${x + 34} 490 V552Z`, '#a8aeb8'); box(g, x - 26, 506, 52, 9, INK); P(g, `M${x + 74} 420 V900`, '', '#5a4030', 9); P(g, `M${x + 74} 390 l26 60 -26 24 -20 -24Z`, '#d0d4dc'); }
  },
  hall(g) {
    box(g, 0, 0, W, 820, L(g, 0, 0, 0, 820, '#17131c', '#3a2a34')); for (let i = 0; i < 13; i++) { box(g, i * 160 + 6, 470, 146, 330, '#2a1a18'); box(g, i * 160 + 24, 490, 110, 290, '#3c2620'); } boards(g, 810, '#3c2a26'); P(g, 'M500 1080 L760 810 H1160 L1420 1080Z', '#6a1c28');
    for (let i = 0; i < 11; i++) box(g, 1180 + i * 62, 790 - i * 62, 740, 62, i % 2 ? '#5a4038' : '#6a4a40'); P(g, 'M1170 700 L1860 10', '', '#a87a4a', 22); for (let i = 0; i < 11; i++) P(g, `M${1190 + i * 62} ${790 - i * 62} v-104`, '', '#7a5638', 11);
    // the way out
    P(g, 'M740 810 V330 Q960 130 1180 330 V810Z', '#7a5a44'); P(g, 'M776 810 V350 Q960 180 1144 350 V810Z', '#2c1812'); for (const x of [792, 968]) { P(g, `M${x} 804 V${x < 900 ? 360 : 270} Q${x < 900 ? 860 : 1060} ${x < 900 ? 262 : 282} ${x + 160} ${x < 900 ? 262 : 360} V804Z`, L(g, x, 0, x + 160, 0, '#7a3c2a', '#4a2018')); box(g, x + 24, 420, 112, 150, '#38160f'); box(g, x + 24, 610, 112, 160, '#38160f'); } E(g, 944, 600, 11, 11, '#e8b84c'); E(g, 978, 600, 11, 11, '#e8b84c');
    for (const x of [420, 640]) { P(g, `M${x} 430 V360`, '', '#a87a3c', 9); box(g, x - 9, 316, 18, 46, '#f0e8d0'); g.fillStyle = glow(g, x, 296, 6, 220, 'rgba(255,190,90,.75)', 'rgba(255,140,40,0)'); g.fillRect(x - 220, 76, 440, 440); P(g, `M${x} 316 q-15 -20 0 -44 q15 24 0 44`, '#ffe29a'); } box(g, 90, 170, 210, 290, '#a8782c'); box(g, 108, 188, 174, 254, '#141014'); E(g, 195, 290, 40, 52, '#c0b8a4'); eyes(g, 195, 284, 14, '#e8e0c8'); web(g, 0, 0, 280, 0);
  },
  vault(g) {
    box(g, 0, 0, W, H, L(g, 0, 0, 0, H, '#20262e', '#3c4650', '#14181e')); for (let y = 0; y < H; y += 120) for (let x = 0; x < W; x += 160) { g.fillStyle = shade('#3c4650', (rnd(x, y) - 0.5) * 0.25); g.fillRect(x + 4, y + 4, 152, 112); for (const [a, b] of [[16, 16], [136, 16], [16, 96], [136, 96]]) E(g, x + a, y + b, 5, 5, '#6a7682'); } box(g, 0, 920, W, 160, '#101318'); g.fillStyle = glow(g, 960, 0, 40, 1000, 'rgba(230,240,255,.35)', 'rgba(230,240,255,0)'); g.fillRect(0, 0, W, H);
  },
};
function front(g: G2) {
  box(g, 0, 0, W, H, L(g, 0, 0, 0, H, '#0d0b1c', '#2a2140', '#5a3a4c')); g.fillStyle = glow(g, 1330, 330, 80, 620, 'rgba(240,220,190,.55)', 'rgba(200,160,160,0)'); g.fillRect(600, 0, 1320, 1000); E(g, 1330, 330, 190, 190, '#efe2c4'); for (const [x, y, r] of [[1270, 280, 36], [1390, 380, 50], [1350, 230, 22]] as number[][]) E(g, x, y, r, r * 0.8, 'rgba(170,140,120,.35)'); g.fillStyle = 'rgba(20,14,34,.55)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(700 + i * 210, 250 + rnd(i) * 330, 260, 26 + rnd(i, 2) * 22, 0, 0, 7); g.fill(); }
  const d = '#0b0812'; P(g, 'M0 1080 V930 Q500 900 800 830 Q1300 720 1920 860 V1080Z', d); P(g, 'M930 850 V470 L900 470 L1010 330 L1120 470 H1140 V400 L1230 400 V250 L1210 250 L1300 90 L1390 250 H1370 V400 H1500 V350 L1480 350 L1590 210 L1700 350 H1680 V850Z', d); for (const [x, y, h] of [[1050, 330, 70], [1450, 330, 90]] as number[][]) box(g, x, y, 34, h, d);
  const lit = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = glow(g, x + w / 2, y + h / 2, 8, w * 2.4, c + 'aa', c + '00'); g.fillRect(x - w * 2, y - w * 2, w * 5, h + w * 4); P(g, `M${x} ${y + h} V${y + w / 2} Q${x + w / 2} ${y - w / 4} ${x + w} ${y + w / 2} V${y + h}Z`, c); box(g, x + w / 2 - 2, y, 4, h, d); box(g, x, y + h / 2, w, 4, d); }; lit(1276, 280, 48, 84, '#f0a83c'); lit(990, 520, 44, 74, '#f0a83c'); lit(1570, 400, 44, 74, '#c8443a'); lit(1420, 520, 44, 74, '#f0a83c');
  // the front door, open, and somebody waiting in it
  g.fillStyle = glow(g, 1300, 760, 20, 330, 'rgba(255,120,60,.8)', 'rgba(255,60,30,0)'); g.fillRect(960, 480, 680, 440); P(g, 'M1240 850 V670 Q1300 610 1360 670 V850Z', L(g, 0, 640, 0, 850, '#ffd08a', '#e0502c')); g.drawImage(figure(), 1272, 666, 66, 184); P(g, 'M1240 850 L1130 1080 H1520 L1360 850Z', L(g, 0, 850, 0, 1080, 'rgba(240,110,50,.55)', 'rgba(240,90,40,0)'));
  for (const [x, s, f] of [[820, 1, 1], [1800, 1.15, -1]] as number[][]) { g.save(); g.translate(x, 1000); g.scale(s * f, s); P(g, 'M0 80 C10 -120 -20 -260 10 -420 M4 -180 Q90 -260 110 -380 M0 -260 Q-90 -320 -100 -430 M60 -262 Q120 -270 160 -310 M-50 -308 Q-110 -310 -150 -350', '', d, 24); g.restore(); } for (let i = 0; i < 26; i++) { const x = 700 + i * 50; if (Math.abs(x - 1320) > 170) P(g, `M${x} 1080 V${950 - (i % 2) * 8} l7 -22 7 22 V1080Z`, d); } box(g, 700, 990, 450, 9, d); box(g, 1490, 990, 430, 9, d); for (let i = 0; i < 9; i++) { const x = 900 + rnd(i, 5) * 900, y = 100 + rnd(i, 6) * 200, s = 14 + rnd(i, 7) * 20; P(g, `M${x} ${y} q${-s} ${-s * 0.9} ${-s * 2} 0 q${s * 0.6} ${-s * 0.2} ${s} ${s * 0.5} q${s * 0.5} ${-s * 0.5} ${s} ${-s * 0.1} q${s * 0.5} ${-s * 0.4} ${s} ${s * 0.1} q${s * 0.4} ${-s * 0.7} ${s} ${-s * 0.5} q${-s} ${-s * 0.9} ${-s * 2} 0Z`, d); }
}
export const SCENE: StartScene = {
  art: 'S1_lastout', paint: front, music: TUNES.theme, snow: true, storm: 'X1_thunder',
  how: [['Search in the dark', 'Your phone is your torch. Rest the light on something and keep still, and it is yours.'], ['Get out in time', 'Leave whenever you like. The door slams without warning, and anyone still inside loses what they found.'], ["Don't be the poorest", 'Whoever gets out with the least loses half. Running at once is not safe either.'], ['Then frighten the rest', 'Once you are out, make noises. You are paid when somebody runs.'], ['The vault', 'At the end, bet what you have, or keep it.']],
};
export type Place = Room | 'hall' | 'vault';
const kept = new Map<string, HTMLCanvasElement>(), photos = new Map<Place, HTMLImageElement>();
/** a room, 1280 x 720 on a phone and as big as the picture on a TV. dark: how much of the light is gone, from 0 to 1. red: how strongly its edges glow. Only the few in use are kept */
export function place(k: Place, dark = 0, red = 0): HTMLCanvasElement {
  const w = light.on ? dots(W) : 1280, h = Math.round(w * 0.5625), key = [k, dark, red, w].join('/'); let c = kept.get(key); if (c) return c; if (kept.size > 1) { const k0 = kept.keys().next().value!; kept.get(k0)!.width = 0; kept.delete(k0); }; c = document.createElement('canvas'); c.width = w; c.height = h; kept.set(key, c); const g = c.getContext('2d')!, art = 'S1_lastout_' + k, dim = () => { if (dark) { g.fillStyle = `rgba(6,5,14,${dark})`; g.fillRect(0, 0, w, h); } if (red) { g.globalAlpha = red; g.drawImage(edge('#a00818'), 0, 0, w, h); g.globalAlpha = 1; } };
  let im = photos.get(k); if (!im && ART.some(a => a.split('.')[0] === art)) { im = new Image(); im.src = sceneUrl({ ...SCENE, art }); photos.set(k, im); } const put = () => { im!.removeEventListener('load', put); g.drawImage(im!, 0, 0, w, h); dim(); }; if (im && im.complete && im.naturalWidth) { put(); return c; }
  g.save(); g.scale(w / W, h / H); PAINT[k](g); g.restore(); dim(); if (im) im.addEventListener('load', put); return c;
}
/** the longest a torch's light reaches */
const REACH = 176, MASK = REACH * 2; let work: HTMLCanvasElement | null = null;
/** what a torch lights, going dark towards the edge */
const mask = (r: number) => make('mask' + r, MASK, MASK, g => { const q = g.createRadialGradient(REACH, REACH, r * 0.07, REACH, REACH, r); q.addColorStop(0, '#000'); q.addColorStop(0.55, 'rgba(0,0,0,.92)'); q.addColorStop(0.8, 'rgba(0,0,0,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, MASK, MASK); });
const warm = (r: number) => make('warm' + r, MASK, MASK, g => { const q = g.createRadialGradient(REACH, REACH, r * 0.03, REACH, REACH, r); q.addColorStop(0, 'rgba(255,236,180,.34)'); q.addColorStop(0.5, 'rgba(255,210,130,.13)'); q.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = q; g.fillRect(0, 0, MASK, MASK); });
/** a pool of torchlight, r wide each way (REACH at most), showing the room and whatever inside() draws in it, in the stage's own coordinates. It is put together
 *  on one small canvas, dot for dot, and put down once */
export function torch(g: G2, room: HTMLCanvasElement, x: number, y: number, r: number, inside: (g: G2) => void, a = 1) {
  if (r < 2) return; if (!work) { work = document.createElement('canvas'); work.width = work.height = MASK; } const w = work.getContext('2d')!, l = Math.round(x) - REACH, t = Math.round(y) - REACH, k = room.width / W; w.setTransform(1, 0, 0, 1, 0, 0); w.globalCompositeOperation = 'source-over'; w.globalAlpha = 1; w.clearRect(0, 0, MASK, MASK);
  // only the piece of the room that is lit, and none of what is off the edge of it
  const x0 = Math.max(0, l), y0 = Math.max(0, t), x1 = Math.min(W, l + MASK), y1 = Math.min(H, t + MASK); if (x1 <= x0 || y1 <= y0) return; w.drawImage(room, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, x0 - l, y0 - t, x1 - x0, y1 - y0);
  w.setTransform(1, 0, 0, 1, -l, -t); inside(w); w.setTransform(1, 0, 0, 1, 0, 0); w.globalAlpha = 1; w.globalCompositeOperation = 'destination-in'; const s = Math.min(REACH, Math.round(r / 2) * 2); w.drawImage(mask(s), 0, 0); w.globalCompositeOperation = 'source-over'; w.drawImage(warm(s), 0, 0);
  const was = g.globalAlpha; g.globalAlpha = was * a; g.drawImage(work, l, t); g.globalAlpha = was;
}
/** fog, for breath and for the floor */
export const fog = () => make('fog', 512, 256, g => { for (let i = 0; i < 26; i++) { const x = 60 + rnd(i, 1) * 392, y = 70 + rnd(i, 2) * 116, r = 40 + rnd(i, 3) * 50; g.fillStyle = glow(g, x, y, 2, r, 'rgba(200,210,226,.16)', 'rgba(200,210,226,0)'); g.fillRect(0, 0, 512, 256); } });
/** the fog that drifts along the floor, already as big as it is drawn */
export const mist = () => make('mist', 1300, 420, g => g.drawImage(fog(), 0, 0, 1300, 420));
export const edge = (c: string) => make('edge' + c, 480, 270, g => { g.fillStyle = glow(g, 240, 135, 90, 290, c + '00', c); g.fillRect(0, 0, 480, 270); });
/** the same at the size it is drawn, for an edge that stays up a while */
export const edgeAt = (c: string, w: number, h: number) => make(['edge', c, w, h].join(), w, h, g => g.drawImage(edge(c), 0, 0, w, h));
export { eyes };
