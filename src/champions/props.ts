// Champions' painted props: presents and treats for the bursts, snowballs, the trophy, and Santa's sleigh with its reindeer.
// Everything is painted once and kept. The sleigh team faces left, the way it flies.
import { path as P, oval as E, round as B, line as L, glow, shade, once, type G2 } from '../party/brush';
const store = new Map<string, HTMLCanvasElement>();
const make = (key: string, w: number, h: number, paint: (g: G2) => void, k = 1) => once(store, key, w * k, h * k, g => { g.scale(k, k); paint(g); });

const WRAPS: [string, string][] = [['#e8321f', '#ffd76a'], ['#2f6fe0', '#fff8ec'], ['#23965a', '#ff5a4a'], ['#8a4ad8', '#ffc95c'], ['#ffc95c', '#d3203a']];
function present(g: G2, n: number) {
  const [c, r] = WRAPS[n % WRAPS.length]; E(g, 60, 108, 44, 6, 'rgba(0,0,0,.25)');
  P(g, 'M16 50 H104 V104 Q104 109 99 109 H21 Q16 109 16 104Z', L(g, 16, 0, 104, 0, shade(c, 0.22), c, shade(c, -0.4))); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) E(g, 26 + x * 15 + (y % 2) * 6, 66 + y * 15, 2.6, 2.6, 'rgba(255,255,255,.45)');
  P(g, 'M50 50 H70 V109 H50Z', L(g, 50, 0, 70, 0, shade(r, 0.3), shade(r, -0.18))); P(g, 'M10 34 H110 V53 H10Z', L(g, 10, 0, 110, 0, shade(c, 0.36), c, shade(c, -0.3))); P(g, 'M49 34 H71 V53 H49Z', L(g, 50, 0, 70, 0, shade(r, 0.4), shade(r, -0.1))); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(16, 53, 88, 4);
  [-1, 1].forEach(s => { g.save(); g.translate(60, 32); g.scale(s, 1); P(g, 'M0 0 C6 -30 40 -34 42 -14 C42 2 18 4 0 0Z', L(g, 0, -28, 40, 4, shade(r, 0.35), shade(r, -0.3))); P(g, 'M8 -5 C16 -18 30 -20 32 -13 C32 -5 18 -3 8 -5Z', shade(r, -0.45)); P(g, 'M2 2 C14 4 20 10 24 20 L14 18 L10 24 C8 14 4 8 0 4Z', shade(r, -0.12)); g.restore(); }); B(g, 60, 30, 9, 8, r);
}
const TREATS: ((g: G2) => void)[] = [
  g => present(g, 0), g => present(g, 1), g => present(g, 2), g => present(g, 3), g => present(g, 4),
  g => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 24 : 52; d += `${i ? 'L' : 'M'}${60 + Math.cos(a) * r} ${62 + Math.sin(a) * r}`; } P(g, d + 'Z', L(g, 20, 14, 100, 108, '#fff6c8', '#ffc940', '#d98a14'), '#d98a14', 7); P(g, d + 'Z', L(g, 20, 14, 100, 108, '#fff6c8', '#ffd04f', '#f0a21c')); P(g, 'M60 62 L60 14 L74 43Z M60 62 L104 46 L83 70Z M60 62 L88 106 L60 88Z', 'rgba(150,80,0,.18)'); E(g, 48, 42, 8, 5, 'rgba(255,255,255,.7)', -0.6); },
  g => { const d = 'M44 108 L70 44 C80 18 50 8 40 32'; P(g, d, '', '#8d1a0e', 25); P(g, d, '', '#fff8ec', 19); g.save(); g.lineCap = 'butt'; g.setLineDash([12, 12]); g.lineWidth = 19; g.strokeStyle = '#e8321f'; g.stroke(new Path2D(d)); g.restore(); P(g, 'M42 104 L65 46 C72 26 56 18 48 28', '', 'rgba(255,255,255,.55)', 4); },
  g => { P(g, 'M60 12 C34 14 34 50 28 74 C26 84 18 88 18 94 H102 C102 88 94 84 92 74 C86 50 86 14 60 12Z', L(g, 18, 0, 102, 0, '#fff0a8', '#f7bd3a', '#9c5c0c')); P(g, 'M18 94 H102', '', '#c47c16', 9); B(g, 60, 102, 11, 11, '#c47c16'); E(g, 60, 11, 8, 8, '#d3203a'); P(g, 'M42 34 C38 50 36 62 34 76', '', 'rgba(255,255,255,.7)', 7); },
  g => { B(g, 60, 66, 42, 42, '#d3203a'); P(g, 'M20 58 Q60 78 100 58 M20 74 Q60 94 100 74', '', '#ffd76a', 5); [30, 45, 60, 75, 90].forEach((x, i) => E(g, x, 74 + Math.sin((i / 4) * Math.PI) * 9 - 2, 3.4, 3.4, '#fff')); P(g, 'M50 16 H70 V28 H50Z', L(g, 50, 0, 70, 0, '#fff0a8', '#c47c16')); E(g, 44, 46, 10, 6, 'rgba(255,255,255,.65)', -0.7); },
  g => { const b = '#b8702e'; g.save(); [[60, 30, 23], [60, 74, 25]].forEach(([x, y, r]) => B(g, x, y, r, r, b)); [['M44 60 L20 48', 19], ['M76 60 L100 48', 19], ['M50 88 L38 108', 20], ['M70 88 L82 108', 20]].forEach(([d, w]) => P(g, d as string, '', b, w as number)); [['M24 44 l-5 9', 4], ['M96 44 l5 9', 4], ['M32 100 l11 7', 4], ['M88 100 l-11 7', 4]].forEach(([d, w]) => P(g, d as string, '', '#fff8ec', w as number)); E(g, 52, 27, 3, 4, '#2a1408'); E(g, 68, 27, 3, 4, '#2a1408'); P(g, 'M51 37 Q60 45 69 37', '', '#fff8ec', 3.4); B(g, 60, 64, 4.5, 4.5, '#e8321f'); B(g, 60, 80, 4.5, 4.5, '#2f9e55'); g.restore(); },
  g => { g.translate(60, 60); for (let i = 0; i < 6; i++) { P(g, 'M0 0 V-50 M0 -24 L-13 -37 M0 -24 L13 -37 M0 -38 L-9 -47 M0 -38 L9 -47', '', '#7fb8ff', 10); g.rotate(Math.PI / 3); } for (let i = 0; i < 6; i++) { P(g, 'M0 0 V-50 M0 -24 L-13 -37 M0 -24 L13 -37 M0 -38 L-9 -47 M0 -38 L9 -47', '', '#ffffff', 5); g.rotate(Math.PI / 3); } },
];
export const TREAT_N = TREATS.length;
/** a present (0 to 4) or another treat, 120 square */
export const treat = (i: number) => make('t' + i, 120, 120, TREATS[i % TREATS.length]);

export const snowball = () => make('ball', 160, 160, g => { B(g, 80, 80, 68, 66, '#dfe9fb'); E(g, 80, 80, 68, 66, glow(g, 56, 48, 6, 120, 'rgba(255,255,255,1)', 'rgba(240,246,255,.7)', 'rgba(120,150,210,.5)')); [[50, 104, 9], [104, 60, 7], [92, 112, 10], [38, 70, 6], [76, 40, 6], [116, 92, 6]].forEach(([x, y, r]) => { E(g, x, y, r, r * 0.7, 'rgba(110,140,200,.35)'); E(g, x - 1, y - 3, r * 0.9, r * 0.5, 'rgba(255,255,255,.8)'); }); });
/** a snowball that has hit the glass. Three shapes, so three strikes are not three copies */
export const splatPic = (n: number) => make('splat' + (n % 3), 420, 420, g => {
  const s = (n % 3) * 2.1, N = 15, ring = (k: number) => { const pt = (i: number) => { const a = (i / N) * Math.PI * 2 + s, q = k * (118 + 26 * Math.sin(i * 2.7 + s) + (i % 2 ? -14 : 20)); return [210 + Math.cos(a) * q, 205 + Math.sin(a) * q]; }; let d = ''; for (let i = 0; i < N; i++) { const [ax, ay] = pt(i), [bx, by] = pt((i + 1) % N); d += i ? ` Q${ax} ${ay} ${(ax + bx) / 2} ${(ay + by) / 2}` : `M${(ax + bx) / 2} ${(ay + by) / 2}`; } const [ax, ay] = pt(0), [bx, by] = pt(1); return d + ` Q${ax} ${ay} ${(ax + bx) / 2} ${(ay + by) / 2}Z`; };
  g.save(); g.shadowColor = 'rgba(10,8,50,.55)'; g.shadowBlur = 16; g.shadowOffsetY = 9; P(g, ring(1), '#a9c0ea'); g.restore();
  for (let i = 0; i < 16; i++) { const a = i * 2.4 + s, q = 150 + ((i * 37) % 48), r = 5 + (i % 4) * 4; B(g, 210 + Math.cos(a) * q, 205 + Math.sin(a) * q, r, r, '#dce8fc'); }
  P(g, ring(0.96), glow(g, 180, 160, 10, 180, '#ffffff', '#f2f7ff', '#c6d7f5')); P(g, ring(0.7), 'rgba(255,255,255,.75)'); for (let i = 0; i < 26; i++) { const a = i * 1.9 + s, q = 26 + ((i * 53) % 92); E(g, 210 + Math.cos(a) * q, 205 + Math.sin(a) * q, 6 + (i % 3) * 3, 4 + (i % 3) * 2, i % 2 ? 'rgba(130,160,215,.28)' : 'rgba(255,255,255,.9)', a); }
});
export const trophy = () => make('cup', 200, 230, g => {
  E(g, 100, 216, 62, 9, 'rgba(0,0,0,.3)'); [-1, 1].forEach(s => { g.save(); g.translate(100, 0); g.scale(s, 1); P(g, 'M52 44 C98 34 98 100 40 112', '', '#8a4f0a', 17); P(g, 'M52 44 C98 34 98 100 40 112', '', s > 0 ? '#e0982a' : '#ffd968', 11); g.restore(); });
  P(g, 'M88 128 H112 L118 176 H82Z', L(g, 82, 0, 118, 0, '#ffe58a', '#e39a22', '#8a4f0a')); P(g, 'M42 24 H158 C158 96 138 138 100 138 C62 138 42 96 42 24Z', L(g, 42, 0, 158, 0, '#ffe88f', '#fff8d0', '#f7b92e', '#9a5a0c')); E(g, 100, 24, 58, 11, L(g, 42, 0, 158, 0, '#c47c16', '#7a430a')); P(g, 'M58 44 C60 82 68 104 82 118', '', 'rgba(255,255,255,.75)', 8);
  P(g, 'M100 48 l8 18 20 2 -15 13 5 20 -18 -11 -18 11 5 -20 -15 -13 20 -2Z', L(g, 80, 48, 120, 100, '#fff', '#ffd23f'), '#b46a10', 3); P(g, 'M62 176 H138 V212 H62Z', L(g, 62, 0, 138, 0, '#6b2a4a', '#3a1230')); P(g, 'M76 186 H124 V202 H76Z', '#ffd76a'); P(g, 'M56 170 H144 V180 H56Z', L(g, 56, 0, 144, 0, '#ffe58a', '#a8640e'));
}, 1.6);

function reindeer(g: G2, f: number, lead: boolean) {
  const a = (f / 6) * Math.PI * 2, c = '#a8693c', far = '#6d3f22';
  const leg = (x: number, y: number, r: number, col: string, back: boolean) => { const k = x + Math.sin(r) * 32, m = y + Math.cos(r) * 32, r2 = r + (back ? 0.7 : -0.75) * (0.55 + 0.45 * Math.sin(a + (back ? 2 : 0))), u = k + Math.sin(r2) * 32, v = m + Math.cos(r2) * 32; P(g, `M${x} ${y} L${k} ${m}`, '', col, 16); P(g, `M${k} ${m} L${u} ${v}`, '', col, 9); P(g, `M${u} ${v} l${Math.sin(r2) * 7} ${Math.cos(r2) * 7}`, '', '#2a1610', 11); };
  leg(96, 142, -0.55 + Math.sin(a + 0.6) * 0.8, far, false); leg(192, 140, 0.5 + Math.sin(a + 3.4) * 0.75, far, true);
  P(g, 'M208 104 q20 -14 22 2 q-6 14 -22 10Z', '#f6e6d0'); P(g, 'M74 118 C80 92 120 96 150 98 C186 92 220 98 216 128 C212 154 180 156 150 154 C112 160 78 152 74 118Z', L(g, 0, 92, 0, 158, shade(c, 0.24), c, shade(c, -0.42))); E(g, 146, 149, 48, 9, 'rgba(255,232,205,.4)');
  leg(90, 144, -0.45 + Math.sin(a) * 0.85, c, false); leg(198, 140, 0.45 + Math.sin(a + 2.8) * 0.8, c, true);
  P(g, 'M66 60 C56 34 76 20 70 4 M64 36 L46 26 M70 22 L88 12 M80 58 C82 36 104 32 104 12 M88 40 L108 40', '', '#5a3416', 7); P(g, 'M66 60 C56 34 76 20 70 4 M64 36 L46 26 M70 22 L88 12 M80 58 C82 36 104 32 104 12 M88 40 L108 40', '', '#e0b070', 4);
  P(g, 'M88 66 C104 78 116 98 118 118 L78 138 C68 116 66 94 62 82Z', L(g, 62, 0, 118, 0, shade(c, 0.12), shade(c, -0.25))); P(g, 'M88 62 q22 -12 26 0 q-8 12 -24 10Z', shade(c, -0.2)); P(g, 'M30 82 C32 66 52 52 76 54 C96 56 100 76 88 88 C74 98 50 100 40 98 C30 96 28 90 30 82Z', L(g, 30, 52, 90, 98, shade(c, 0.32), c, shade(c, -0.3))); E(g, 42, 88, 13, 9, 'rgba(255,236,214,.6)');
  if (lead) { g.fillStyle = glow(g, 28, 82, 2, 28, 'rgba(255,80,60,.85)', 'rgba(255,60,40,0)'); g.fillRect(0, 54, 58, 58); B(g, 28, 82, 10, 9, '#ff2a1a'); } else B(g, 29, 82, 7, 6, '#2a1610');
  E(g, 62, 70, 5, 6, '#fff'); E(g, 60.5, 70.5, 3.4, 4.4, '#1b0e08'); E(g, 59.6, 68.6, 1.2, 1.2, '#fff'); P(g, 'M34 93 q8 5 16 1', '', '#4a2412', 2.6);
  P(g, 'M76 92 C90 112 104 118 116 110', '', '#c4142c', 10); [[82, 100], [95, 111], [109, 113]].forEach(([x, y]) => B(g, x, y, 5.4, 5.4, '#ffd04f')); P(g, 'M132 97 C126 116 128 140 136 155', '', '#c4142c', 9); P(g, 'M112 112 H136', '', '#c4142c', 5); B(g, 130, 126, 5, 5, '#ffd04f');
}
export const deer = (f: number, lead: boolean) => make('deer' + (f % 6) + (lead ? 'r' : ''), 290, 225, g => reindeer(g, f % 6, lead), 1.1);

export const sleigh = (wave: number) => make('sleigh' + wave, 430, 330, g => {
  // the sack, bursting with presents
  g.save(); g.translate(292, 62); g.rotate(0.2); g.scale(0.62, 0.62); present(g, 1); g.restore(); g.save(); g.translate(238, 34); g.rotate(-0.22); g.scale(0.66, 0.66); present(g, 3); g.restore(); g.save(); g.translate(326, 104); g.rotate(0.42); g.scale(0.55, 0.55); present(g, 2); g.restore();
  P(g, 'M232 208 C214 150 240 118 290 116 C346 112 384 150 372 214Z', L(g, 226, 110, 380, 214, '#a87444', '#7a4c28', '#40240f')); P(g, 'M246 128 C270 118 320 112 352 134', '', '#5a3416', 13); P(g, 'M262 146 C254 166 256 184 260 198 M306 140 C308 160 308 180 304 200', '', 'rgba(40,20,5,.4)', 5);
  // Santa
  P(g, 'M118 214 C112 150 138 122 176 122 C218 122 236 156 232 214Z', L(g, 114, 0, 234, 0, '#ff5a45', '#d8261a', '#8a120c')); P(g, 'M116 192 Q174 206 233 190 V206 Q174 222 116 208Z', '#1c1420'); P(g, 'M160 194 H186 V214 H160Z', '#ffd04f'); P(g, 'M167 199 H179 V209 H167Z', '#1c1420');
  P(g, 'M206 146 C196 176 158 182 134 178', '', '#8a120c', 33); P(g, 'M206 146 C196 176 158 182 134 178', '', '#e03222', 27); P(g, 'M140 164 L138 192', '', '#fff', 13); B(g, 122, 178, 13, 13, '#23703f'); // reins
  const hx = wave ? 70 : 88, hy = wave ? 78 : 60; P(g, `M136 152 C108 146 ${hx + 8} 120 ${hx + 3} ${hy + 26}`, '', '#8a120c', 32); P(g, `M136 152 C108 146 ${hx + 8} 120 ${hx + 3} ${hy + 26}`, '', '#f0402e', 26); P(g, `M${hx - 12} ${hy + 22} L${hx + 17} ${hy + 18}`, '', '#fff', 14); B(g, hx + 1, hy, 15, 16, '#2a8048'); P(g, `M${hx + 12} ${hy + 6} l9 -7`, '', '#2a8048', 9);
  E(g, 170, 92, 33, 34, '#f3c09c'); P(g, 'M136 92 C126 136 150 158 170 158 C196 158 214 134 204 90 C198 106 186 108 170 104 C156 108 142 106 136 92Z', L(g, 130, 90, 208, 156, '#ffffff', '#eef2fa', '#b4bed6')); P(g, 'M150 120 q6 18 18 24 M176 118 q2 16 -4 28 M192 112 q0 16 -8 26', '', 'rgba(120,135,170,.4)', 3);
  B(g, 156, 96, 8, 7, '#e88a72'); P(g, 'M157 104 C146 98 134 104 130 112 C142 114 150 112 157 108 C166 114 176 114 186 108 C180 100 168 98 157 104Z', '#ffffff'); E(g, 148, 110, 0, 0, '#fff'); [[146, 84], [170, 83]].forEach(([x, y]) => { E(g, x, y, 4, 5, '#1b0e08'); E(g, x - 1.2, y - 1.8, 1.5, 1.5, '#fff'); P(g, `M${x - 7} ${y - 11} q7 -5 14 0`, '', '#fff', 5); }); E(g, 139, 95, 7, 5, 'rgba(230,60,60,.4)'); E(g, 180, 95, 8, 6, 'rgba(230,60,60,.4)');
  P(g, 'M136 70 C140 34 174 22 204 34 C232 44 244 66 246 88 C232 74 218 70 206 74Z', L(g, 136, 26, 240, 88, '#ff6a52', '#d8261a', '#86110b')); P(g, 'M136 72 Q168 58 206 74', '', '#d5dcec', 21); P(g, 'M136 70 Q168 56 206 72', '', '#fff', 16); B(g, 247, 92, 13, 13, '#f2f5fc');
  // the sleigh itself
  P(g, 'M34 184 C24 150 46 128 66 138 C82 146 76 166 62 164 C54 162 56 152 62 152', '', '#8a4f0a', 13); P(g, 'M34 184 C24 150 46 128 66 138 C82 146 76 166 62 164 C54 162 56 152 62 152', '', '#ffd04f', 8);
  P(g, 'M34 180 C60 214 100 206 134 200 L330 198 C360 196 372 170 372 132 C388 120 404 126 408 142 C412 206 380 262 312 266 L128 266 C76 264 36 232 34 180Z', L(g, 0, 130, 0, 268, '#f04a36', '#c81e1e', '#6a0a16')); P(g, 'M36 182 C62 214 100 206 134 200 L330 198 C360 196 372 170 372 132 C388 120 404 126 408 142', '', '#8a4f0a', 13); P(g, 'M36 182 C62 214 100 206 134 200 L330 198 C360 196 372 170 372 132 C388 120 404 126 408 142', '', '#ffd968', 8);
  P(g, 'M92 236 c18 -26 42 -18 36 0 c-4 12 -22 8 -18 -4 M318 236 c-18 -26 -42 -18 -36 0 c4 12 22 8 18 -4 M150 238 C186 216 222 216 262 238', '', '#ffd968', 5.5); B(g, 206, 236, 9, 9, '#ffd04f'); P(g, 'M52 206 C90 232 132 226 170 226', '', 'rgba(255,255,255,.3)', 6);
  P(g, 'M130 266 L122 294 M210 266 V296 M298 266 L306 294', '', '#8a4f0a', 10); P(g, 'M400 296 H92 C44 296 20 276 18 250 C18 234 38 232 40 246', '', '#8a4f0a', 14); P(g, 'M400 296 H92 C44 296 20 276 18 250 C18 234 38 232 40 246', '', '#ffd968', 8);
  for (let i = 0; i < 8; i++) B(g, 122 + i * 27, 203 - (i % 2) * 2, 7, 7, ['#ffdf6a', '#5fdc8a', '#5aa6ff', '#ff8ad0'][i % 4]);
}, 1.1);
/** the whole team in flight; x is the leader's nose. About 1240 wide */
export function team(g: G2, x: number, y: number, now: number) {
  const n = 4, at = (i: number) => ({ x: x + i * 200, y: y + Math.sin(now / 210 - i * 0.7) * 13 });
  const s = { x: x + n * 200 + 10, y: y - 78 + Math.sin(now / 210 - 3.4) * 9 };
  g.strokeStyle = '#7a0f1c'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < n; i++) { const a = at(i), b = i < n - 1 ? at(i + 1) : { x: s.x - 90, y: s.y + 80 }; g.moveTo(a.x + 130, a.y + 118); g.quadraticCurveTo(a.x + 190, a.y + 134, b.x + 130, b.y + 118); } g.stroke();
  g.strokeStyle = '#ffd76a'; g.lineWidth = 3; g.beginPath(); g.moveTo(at(n - 1).x + 128, at(n - 1).y + 98); g.quadraticCurveTo(s.x + 40, s.y + 200, s.x + 122, s.y + 180); g.stroke();
  for (let i = n - 1; i >= 0; i--) { const a = at(i); g.drawImage(deer(Math.floor(now / 85 + i * 2) % 6, i === 0), a.x, a.y, 290, 225); }
  g.save(); g.translate(s.x + 215, s.y + 200); g.rotate(Math.sin(now / 300) * 0.03); g.drawImage(sleigh(Math.floor(now / 260) % 2), -215, -200, 430, 330); g.restore(); return s;
}
const urls: string[] = [];
/** the same treats for a phone's page */
export const treatUrl = (i: number) => urls[i] || (urls[i] = treat(i).toDataURL());
