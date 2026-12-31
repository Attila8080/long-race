// Mice, cats, cheese and the kitchen floor, painted in code. Each picture is painted once and kept.
import type { G2 } from '../../party/stage';
import { dots, light, put } from '../../party/light';
import { path as P, oval as E, round as R, line as L, glow, shade, once } from '../../party/brush';
import { COLS, ROWS, isCheese, maze } from './rules';
import { HUES } from '../list';
export const CELL = 52, OX = 102, OY = 172, WIDE = COLS * CELL, TALL = ROWS * CELL;
export const px = (x: number) => OX + (x + 0.5) * CELL, py = (y: number) => OY + (y + 0.5) * CELL;
const INK = '#1c1030', store = new Map<string, HTMLCanvasElement>(), DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/** round the middle of a box 100 across; d: right, down, left, up, or -1 for standing still */
export function mouse(g: G2, hue: string, d: number, brave = false, step = 0) {
  const fx = d < 0 ? 0 : DX[d], fy = d < 0 ? 0.4 : DY[d], dk = shade(hue, -0.35), tx = -fx * 24, ty = fy > 0 ? -18 : fy < 0 ? 22 : 12;
  P(g, `M${tx * 0.6} ${ty * 0.7} q${-fx * 14 + (step ? 6 : -6)} ${10 - fy * 12} ${-fx * 20 + (fx ? 0 : 14)} ${-fy * 16 - (step ? 4 : -3)}`, '', INK, 9); P(g, `M${tx * 0.6} ${ty * 0.7} q${-fx * 14 + (step ? 6 : -6)} ${10 - fy * 12} ${-fx * 20 + (fx ? 0 : 14)} ${-fy * 16 - (step ? 4 : -3)}`, '', '#ffb3c0', 5);
  if (brave) { const s = step ? 5 : -3; P(g, `M-12 -4 L12 -4 L${26 - fx * 26} ${30 + s} Q${-fx * 30} ${22 - fy * 8} ${-26 - fx * 26} ${30 - s}Z`, L(g, 0, -4, 0, 32, '#ff4b4b', '#9c1430'), INK, 3.5); }
  for (const s of [-1, 1]) { const lift = (s > 0) === !!step ? -4 : 0; E(g, s * 11 + fx * 4, 24 + lift, 8, 5.5, INK); E(g, s * 11 + fx * 4, 23 + lift, 6, 4, '#ffb3c0'); }
  for (const s of [-1, 1]) { E(g, s * 17 - fx * 5, -17, 14.5, 14.5, INK); R(g, s * 17 - fx * 5, -17, 12, 12, hue); E(g, s * 17 - fx * 4, -16, 7, 7.5, '#ffc2cf'); }
  E(g, 0, 4, 25, 23.5, INK); R(g, 0, 4, 22.5, 21, hue); E(g, fx * 8, 13 + fy * 3, 14, 10, 'rgba(255,255,255,.32)');
  if (fy < 0) { E(g, 0, -4, 5, 4, dk); } // seen from behind
  else { for (const s of [-1, 1]) { const ex = s * (fx ? 7 : 9) + fx * 9, ey = 0 + fy * 3; E(g, ex, ey, 6, 7.2, '#fff'); E(g, ex + fx * 2.2, ey + fy * 2 + 0.5, 3.4, 4.4, INK); E(g, ex + fx * 2.2 + 1, ey - 1.5, 1.3, 1.5, '#fff'); if (brave) P(g, `M${ex - s * 6} ${ey - 7} L${ex + s * 6} ${ey - 12}`, '', INK, 3.4); }
    const nx = fx * 17, ny = 10 + fy * 3; for (const s of [-1, 1]) P(g, `M${nx + s * 5} ${ny} l${s * 13} -3 M${nx + s * 5} ${ny + 2} l${s * 13} 3`, '', 'rgba(28,16,48,.6)', 1.6); E(g, nx, ny, 4.6, 3.8, '#ff5f84'); }
}
const COATS = ['#ec8a35', '#8e97ad', '#4a4466', '#efe0c6'];
export function cat(g: G2, coat: string, d: number, o: { scared?: boolean; pale?: boolean; tag?: string; step?: number }) {
  const fx = d < 0 ? 0 : DX[d], fy = d < 0 ? 0.4 : DY[d], c = o.scared ? (o.pale ? '#f2f4ff' : '#5f86ff') : coat, dk = shade(c, -0.4), w = o.step ? 5 : -5;
  P(g, `M${-fx * 16} 16 C${-fx * 44 + (fx ? 0 : 30)} ${22 + w} ${-fx * 46 + (fx ? 0 : 42)} ${-6 + w} ${-fx * 36 + (fx ? 0 : 34)} ${-18 + w}`, '', INK, 14); P(g, `M${-fx * 16} 16 C${-fx * 44 + (fx ? 0 : 30)} ${22 + w} ${-fx * 46 + (fx ? 0 : 42)} ${-6 + w} ${-fx * 36 + (fx ? 0 : 34)} ${-18 + w}`, '', c, 9);
  for (const s of [-1, 1]) { const lift = (s > 0) === !!o.step ? -4 : 0; E(g, s * 14 + fx * 4, 30 + lift, 10, 6.5, INK); E(g, s * 14 + fx * 4, 29 + lift, 7.6, 4.6, shade(c, 0.25)); }
  for (const s of [-1, 1]) { const x = -fx * 3; P(g, `M${x + s * 8} -20 L${x + s * 27} -40 L${x + s * 30} -8Z`, c, INK, 4); P(g, `M${x + s * 15} -20 L${x + s * 25} -32 L${x + s * 26} -14Z`, '#ff9db0'); }
  E(g, 0, 4, 32, 28, INK); R(g, 0, 4, 29.5, 25.5, c); if (!o.scared) for (const k of [-1, 0, 1]) P(g, `M${k * 8 - fx * 6} -20 v${k ? 8 : 12}`, '', dk, 4);
  if (o.tag) { P(g, 'M-20 23 Q0 34 20 23', '', INK, 9); P(g, 'M-20 23 Q0 34 20 23', '', '#fff', 5); E(g, 0, 31, 6, 6, INK); E(g, 0, 31, 4.4, 4.4, C_BELL); }
  if (fy < 0) return; for (const s of [-1, 1]) { const ex = s * 11 + fx * 8, ey = 0 + fy * 3; if (o.scared) { E(g, ex, ey, 8, 9, '#fff', 0); E(g, ex, ey, 2.6, 3, INK); } else { E(g, ex, ey, 8.4, 7.6, INK); E(g, ex, ey, 7, 6.2, '#d9ff5a'); E(g, ex + fx * 2, ey + fy, 2.3, 5.4, INK); P(g, `M${ex - s * 8} ${ey - 5} L${ex + s * 9} ${ey - 9}`, '', INK, 3.6); } }
  const nx = fx * 11, ny = 11 + fy * 3; if (o.scared) P(g, `M${nx - 12} ${ny + 5} l4 -4 4 4 4 -4 4 4 4 -4 4 4`, '', INK, 2.8); else { E(g, nx, ny, 5, 3.6, '#ff7f96'); P(g, `M${nx} ${ny + 3} q-6 7 -11 2 M${nx} ${ny + 3} q6 7 11 2`, '', INK, 2.6); P(g, `M${nx - 6} ${ny + 6} l2 5 2 -4Z M${nx + 6} ${ny + 6} l-2 5 -2 -4Z`, '#fff'); }
  for (const s of [-1, 1]) P(g, `M${nx + s * 12} ${ny} l${s * 17} -4 M${nx + s * 12} ${ny + 3} l${s * 17} 3`, '', o.scared ? 'rgba(28,16,48,.5)' : 'rgba(255,255,255,.75)', 1.8);
}
const C_BELL = '#ffd23f', BOX = 100;
const sprite = (k: string, paint: (g: G2) => void) => { const z = light.on ? Math.max(1, light.scale * 1.3) : 2; return once(store, k, BOX * z, BOX * z, g => { g.scale(z, z); g.translate(BOX / 2, BOX / 2); paint(g); }); };
export const mousePic = (i: number, d: number, brave: boolean, step: number) => sprite(`m${i}${d}${brave}${step}`, g => mouse(g, HUES[i], d, brave, step));
export const catPic = (i: number, kind: number, d: number, scared: boolean, pale: boolean, step: number) => sprite(`c${i}${kind}${d}${scared}${pale}${step}`, g => cat(g, i < 0 ? COATS[kind % 4] : HUES[i], d, { scared, pale, tag: i >= 0 ? 'y' : '', step }));
export function cheesePic() { return sprite('cheese', g => { P(g, 'M-26 6 L18 -20 Q28 -10 27 6 V20 H-26Z', '#ffcf3a', INK, 4); P(g, 'M-26 6 L18 -20 Q28 -10 27 6Z', '#ffe680', INK, 3); for (const [x, y, r] of [[-12, 13, 5], [8, 12, 4], [18, 15, 3], [6, -5, 4]]) E(g, x, y, r, r * 0.8, '#e09a14'); }); }
const TREATS: ((g: G2) => void)[] = [
  g => { R(g, 0, 0, 24, 24, '#d89048'); for (const [x, y] of [[-8, -8], [8, -4], [-3, 9], [11, 10], [-13, 4]]) E(g, x, y, 4, 4, '#4a2412'); },
  g => { E(g, 0, 0, 25, 25, INK); E(g, 0, 0, 23, 23, '#ff7ac8'); E(g, 0, 0, 9, 9, INK); E(g, 0, 0, 7, 7, '#1d3a4a'); ['#fff', '#ffd23f', '#3fe6ff', '#58d66b', '#fff', '#ffd23f'].forEach((c, i) => P(g, `M${Math.cos(i * 1.05) * 13} ${Math.sin(i * 1.05) * 13} l${Math.cos(i * 2.3) * 5} ${Math.sin(i * 2.3) * 5}`, '', c, 3.4)); },
  g => { P(g, 'M0 26 C-30 8 -26 -18 -4 -14 Q0 -12 4 -14 C26 -18 30 8 0 26Z', glow(g, -6, -4, 2, 32, '#ff7a7a', '#d81f3c'), INK, 3.5); P(g, 'M-14 -14 L0 -8 14 -14 4 -20 2 -28 -4 -20Z', '#46b04e', INK, 2.5); for (let i = 0; i < 8; i++) E(g, -11 + (i % 4) * 7, -2 + (i >> 2) * 9, 1.5, 2.2, '#ffe28a'); },
  g => { P(g, 'M-22 2 H22 L15 26 H-15Z', '#7fd3ff', INK, 3.5); for (const x of [-10, 0, 10]) P(g, `M${x} 3 v22`, '', 'rgba(255,255,255,.6)', 3); P(g, 'M-24 4 C-30 -10 -14 -14 -12 -14 C-12 -28 12 -28 12 -14 C22 -14 30 -8 24 4Z', '#ffc7dd', INK, 3.5); E(g, 0, -26, 5.5, 5.5, '#e0233d'); },
];
export const treatPic = (k: number) => sprite('t' + k, g => TREATS[k % 4](g));

const LOOKS = [{ a: '#1c4256', b: '#235068', top: '#f2b45c', side: '#9c5526', dot: '#e4493f' }, { a: '#3a2560', b: '#462e72', top: '#7fdcc8', side: '#2c7d78', dot: '#ffd23f' }, { a: '#4a2436', b: '#592c41', top: '#ffe3b8', side: '#b07a52', dot: '#3f92ff' }, { a: '#3b2a24', b: '#48342c', top: '#8ecbff', side: '#2f5f9e', dot: '#ffd23f' }];
/** a floor and its worktops, with nothing on it */
function paintFloor(g: G2, seed: number) {
  const m = maze(seed), l = LOOKS[Math.floor(seed / 101) % 4], wall = (x: number, y: number) => x >= 0 && y >= 0 && x < COLS && y < ROWS && m[y * COLS + x] === '#', c = (v: number) => (v + 0.5) * CELL;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { g.fillStyle = (x + y) % 2 ? l.a : l.b; g.fillRect(x * CELL, y * CELL, CELL + 1, CELL + 1); }
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 2; for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) g.strokeRect(x * CELL + 3, y * CELL + 3, CELL - 6, CELL - 6);
  for (const x of [0, COLS - 1]) for (const y of [5, 11]) { g.fillStyle = L(g, x ? WIDE - CELL : CELL, 0, x ? WIDE : 0, 0, 'rgba(8,2,20,0)', 'rgba(8,2,20,.95)'); g.fillRect(x * CELL, y * CELL, CELL, CELL); }
  // the cats' basket
  g.save(); g.translate(c(16), c(8)); E(g, 0, 8, 72, 64, 'rgba(8,2,20,.45)'); E(g, 0, 0, 70, 62, '#6b3d1c'); g.strokeStyle = '#a86a34'; g.lineWidth = 5; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 54, Math.sin(a) * 47); g.lineTo(Math.cos(a + 0.16) * 68, Math.sin(a + 0.16) * 60); g.stroke(); } E(g, 0, 0, 53, 46, '#3a1c2c'); E(g, 0, 3, 49, 42, glow(g, -10, -10, 4, 60, '#c96a86', '#7a2f4c')); P(g, 'M-13 14 q13 10 26 0 M-22 -8 v0 M22 -8 v0', '', 'rgba(255,255,255,.14)', 6); g.restore();
  const path = () => { g.beginPath(); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { if (!wall(x, y)) continue; let any = false; if (wall(x + 1, y)) { g.moveTo(c(x), c(y)); g.lineTo(c(x + 1), c(y)); any = true; } if (wall(x, y + 1)) { g.moveTo(c(x), c(y)); g.lineTo(c(x), c(y + 1)); any = true; } if (!any) { g.moveTo(c(x), c(y)); g.lineTo(c(x) + 0.1, c(y)); } } };
  g.lineCap = g.lineJoin = 'round'; path(); const lay = (dy: number, w: number, col: string) => { g.save(); g.translate(0, dy); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.restore(); };
  lay(13, 34, 'rgba(6,2,20,.45)'); for (let k = 9; k >= 0; k -= 3) lay(k, 30, k > 6 ? INK : l.side); lay(-1, 32, shade(l.side, -0.25)); lay(-2, 28, l.top); lay(-3.5, 20, shade(l.top, 0.22)); lay(-2, 15, l.top);
  for (let y = 0; y < ROWS; y += 2) for (let x = 0; x < COLS; x += 2) { if (!wall(x, y)) continue; const n = +wall(x + 1, y) + +wall(x - 1, y) + +wall(x, y + 1) + +wall(x, y - 1); if (n === 0 || (n > 2 && (x * 7 + y * 3) % 4 === 0)) { E(g, c(x), c(y) + 1, 12, 12, INK); R(g, c(x), c(y) - 2, 10.5, 10.5, n ? l.dot : '#fff'); E(g, c(x) - 3, c(y) - 5, 3, 2.4, 'rgba(255,255,255,.7)'); } }
}
const crumb = (g: G2, x: number, y: number) => { const X = (x + 0.5) * CELL, Y = (y + 0.5) * CELL, a = (x * 5 + y * 3) % 6; E(g, X + 1, Y + 4, 7, 5, 'rgba(6,2,20,.5)'); P(g, `M${X - 6} ${Y - 1} l4 -5 6 1 3 5 -4 5 -6 0Z`, ['#ffe7ae', '#fff1c9', '#ffd98c'][a % 3], '#a86f2a', 1.6); };
/** the floor with what is left on it. Only the bits that have changed are painted */
export class Floor {
  private clean: HTMLCanvasElement | null = null; private laid = document.createElement('canvas'); private seed = -1; private food = ''; private w = 0;
  draw(g: G2, seed: number, food: string, left: (k: number) => boolean) {
    const w = light.on ? dots(WIDE) : WIDE, h = Math.round(w * TALL / WIDE), z = w / WIDE; const q = this.laid.getContext('2d')!;
    if (seed !== this.seed || w !== this.w) { const c = this.clean || (this.clean = document.createElement('canvas')); c.width = this.laid.width = w; c.height = this.laid.height = h; const k = c.getContext('2d')!; k.scale(z, z); paintFloor(k, seed); this.seed = seed; this.w = w; this.food = ''; q.drawImage(c, 0, 0); }
    if (food !== this.food) { for (let k = 0; k < COLS * ROWS; k++) { const i = Math.floor(k / 6); if (this.food && this.food[i] === food[i]) continue; const x = k % COLS, y = (k - x) / COLS, X = Math.floor(x * CELL * z), Y = Math.floor(y * CELL * z), s = Math.ceil(CELL * z) + 1; q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(this.clean!, X, Y, Math.min(s, w - X), Math.min(s, h - Y), X, Y, Math.min(s, w - X), Math.min(s, h - Y)); if (left(k) && !isCheese(k)) { q.setTransform(z, 0, 0, z, 0, 0); crumb(q, x, y); } } this.food = food; }
    g.drawImage(this.laid, OX, OY, WIDE, TALL);
  }
}
export function pic(g: G2, c: HTMLCanvasElement, x: number, y: number, size: number, still = false) { if (still) put(g, c, x - size / 2, y - size / 2, size, size); else g.drawImage(c, x - size / 2, y - size / 2, size, size); }
