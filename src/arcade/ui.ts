// Small things every machine uses: the lettering, the row of scores, sparks, and points that float up.
import { rr, type G2 } from '../party/stage';
import { light, low } from '../party/light';
import { shade } from '../party/brush';
import { HUES } from './list';
import type { Shot } from './machine';
/** Press Start 2P is wide and tall: sizes are what a capital really measures */
export const DISP = "'Press Start 2P', 'Courier New', monospace", TEXT = 'Nunito, sans-serif';
export const C = { ink: '#120a2a', panel: 'rgba(24,14,56,.92)', line: '#5a3fc0', pink: '#ff4f9a', cyan: '#3fe6ff', gold: '#ffd23f', snow: '#fdf6ff', dim: '#b9a9e6' };
export function pix(g: G2, t: string, x: number, y: number, size: number, c: string, align: CanvasTextAlign = 'center', w = 1800, edge = true) { g.textAlign = align; g.font = `${size}px ${DISP}`; if (edge) { g.fillStyle = 'rgba(8,2,24,.85)'; g.fillText(t, x + size * 0.09, y + size * 0.11, w); } g.fillStyle = c; g.fillText(t, x, y, w); }
export const txt = (g: G2, t: string, x: number, y: number, size: number, c: string, align: CanvasTextAlign = 'left', w = 1800) => { g.textAlign = align; g.font = `800 ${size}px ${TEXT}`; g.fillStyle = c; g.fillText(t, x, y, w); };
export const num = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
export const clock = (s: number) => `${Math.floor(Math.max(0, Math.ceil(s)) / 60)}:${String(Math.max(0, Math.ceil(s)) % 60).padStart(2, '0')}`;

const cards = new Map<number, { k: string; c: HTMLCanvasElement }>();
/** a card for everybody along the top, painted again only when something on it changes. icon: painted on a box 60 across, about its middle. tag: goes with the icon, so a new one is noticed */
export function scores(g: G2, pts: number[], c: Shot, tag: (i: number) => string, icon: (g: G2, i: number) => void, wide = 1500) {
  const n = pts.length, w = Math.min(300, Math.floor(wide / n) - 10), h = 116, z = light.on ? light.scale : 2;
  pts.forEach((p, i) => {
    const name = c.name(i), k = [p, name, tag(i), w, z].join('|'); let d = cards.get(i);
    if (!d || d.k !== k) { const cv = d ? d.c : document.createElement('canvas'); cv.width = Math.ceil(w * z); cv.height = Math.ceil(h * z); const q = cv.getContext('2d')!; q.scale(z, z); q.fillStyle = C.panel; rr(q, 2, 2, w - 4, h - 4, 14); q.fill(); q.strokeStyle = HUES[i]; q.lineWidth = 4; q.stroke(); q.save(); q.translate(40, 60); icon(q, i); q.restore(); txt(q, name, 76, 48, 27, HUES[i], 'left', w - 88); pix(q, num(p), 76, 92, Math.min(28, (w - 88) / Math.max(4, num(p).length) * 1.02), C.snow, 'left', w - 86); d = { k, c: cv }; cards.set(i, d); }
    g.drawImage(d.c, 30 + i * (w + 10), 20, w, h);
  });
}
/** the clock at the top right, with a line under it */
export function timer(g: G2, secs: number, under: string) { g.fillStyle = C.panel; rr(g, 1560, 22, 330, 112, 14); g.fill(); g.strokeStyle = secs < 10 ? C.pink : C.line; g.lineWidth = 4; g.stroke(); pix(g, clock(secs), 1725, under ? 84 : 98, 44, secs < 10 ? C.pink : C.gold); if (under) txt(g, under, 1725, 120, 25, C.dim, 'center', 310); }

interface Bit { x: number; y: number; vx: number; vy: number; r: number; t: number; far: number; c: string; k: 'dot' | 'star' | 'ring' }
/** sparks, and points that float up */
export class Sparks {
  bits: Bit[] = []; cries: { t: string; x: number; y: number; c: string; at: number }[] = [];
  clear() { this.bits = []; this.cries = []; }
  burst(n: number, x: number, y: number, v: number, r: number, c: string[], k: Bit['k'] = 'dot', far = 0.6) { if (low()) n = Math.ceil(n * 0.6); for (let i = 0; i < n && this.bits.length < 120; i++) { const a = Math.random() * 7, q = v * (0.4 + Math.random() * 0.6); this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: r * (0.6 + Math.random() * 0.6), t: 0, far: far * (0.7 + Math.random() * 0.5), c: c[i % c.length], k }); } }
  ring(x: number, y: number, r: number, c: string) { this.bits.push({ x, y, vx: 0, vy: 0, r, t: 0, far: 0.45, c, k: 'ring' }); }
  cry(t: string, x: number, y: number, c: string) { this.cries.push({ t, x, y, c, at: 0 }); if (this.cries.length > 8) this.cries.shift(); }
  draw(g: G2, dt: number) {
    this.bits = this.bits.filter(b => (b.t += dt) < b.far); for (const b of this.bits) { const k = b.t / b.far; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - dt * 3; b.vy *= 1 - dt * 3; g.globalAlpha = 1 - k; g.fillStyle = g.strokeStyle = b.c; g.beginPath(); if (b.k === 'ring') { g.lineWidth = 8 * (1 - k) + 1; g.arc(b.x, b.y, b.r * (0.3 + k), 0, 7); g.stroke(); } else if (b.k === 'star') { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + b.t * 4, q = b.r * (i % 2 ? 0.45 : 1); g.lineTo(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q); } g.fill(); } else { g.arc(b.x, b.y, b.r * (1 - k * 0.6), 0, 7); g.fill(); } } g.globalAlpha = 1;
    this.cries = this.cries.filter(c => (c.at += dt) < 1.1); for (const c of this.cries) { g.globalAlpha = Math.min(1, (1.1 - c.at) * 3); pix(g, c.t, c.x, c.y - 30 - c.at * 46, 24, c.c); } g.globalAlpha = 1;
  }
}
export { shade, HUES };
