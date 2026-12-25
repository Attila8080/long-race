// The TV's Christmas trimmings: falling snow, fairy lights, bursts of presents, snowballs that splat, and Santa's sleigh.
// All drawn on the stage's canvas; emoji are drawn once to small pictures so that an old TV can keep up.
import { W, H, type G2 } from '../party/stage';
interface Bit { x: number; y: number; vx: number; vy: number; g: number; life: number; r: number; spin: number; s: number; pic: string; c: string }
const pics = new Map<string, HTMLCanvasElement>();
function pic(e: string) { let c = pics.get(e); if (!c) { c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d')!; g.font = '72px sans-serif'; g.textAlign = 'center'; g.fillText(e, 48, 74); pics.set(e, c); } return c; }
export const BULBS = ['#ff5247', '#ffc95c', '#5fdc8a', '#5aa6ff', '#ff8ad0'];
const TREATS = ['🎁', '⭐', '🍬', '🔔', '🎄', '❄️'];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

export class Fx {
  bits: Bit[] = []; flakes = Array.from({ length: 70 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, r: 1.6 + (i % 5) * 0.9, w: Math.random() * 7 })); fired = new Set<string>(); round = 0; sleighAt = -1; loot = false; flash = 0;
  /** run something once for this moment of the game */
  once(key: string, f: () => void) { if (this.fired.has(key)) return; if (this.fired.size > 60) this.fired.clear(); this.fired.add(key); if (!calm) f(); }
  burst(x: number, y: number, n: number, power = 1) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (180 + Math.random() * 420) * power, treat = i % 3 === 0; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260 * power, g: 760, life: 1.5 + Math.random() * 0.7, r: Math.random() * 6, spin: (Math.random() - 0.5) * 9, s: treat ? 44 + Math.random() * 26 : 9 + Math.random() * 8, pic: treat ? TREATS[Math.floor(Math.random() * TREATS.length)] : '', c: BULBS[i % BULBS.length] }); }
    if (this.bits.length > 170) this.bits.splice(0, this.bits.length - 170);
  }
  /** a rocket's worth of sparks */
  firework(x: number, y: number) { const c = BULBS[Math.floor(Math.random() * BULBS.length)]; for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2, v = 300 + (i % 2) * 130; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 190, life: 1.3, r: 0, spin: 0, s: 8, pic: '', c: i % 3 ? c : '#fff8ec' }); } if (this.bits.length > 170) this.bits.splice(0, this.bits.length - 170); }
  fly(now: number, loot: boolean) { this.sleighAt = now; this.loot = loot; }
  snow(g: G2, t: number, dt: number) {
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath();
    for (const f of this.flakes) { if (!calm) { f.y += (26 + f.r * 16) * dt; f.x += Math.sin(t / 1500 + f.w) * 16 * dt; if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; } } g.moveTo(f.x + f.r, f.y); g.arc(f.x, f.y, f.r, 0, 7); } g.fill();
  }
  draw(g: G2, now: number, dt: number) {
    if (this.flash > 0) { g.fillStyle = `rgba(255,214,130,${this.flash * 0.3})`; g.fillRect(0, 0, W, H); this.flash = Math.max(0, this.flash - dt * 2.2); }
    if (this.sleighAt >= 0) {
      const t = (now - this.sleighAt) / 3600; if (t > 1) this.sleighAt = -1; else if (t >= 0) {
        const x = W + 260 - t * (W + 1100), y = 190 + Math.sin(t * 9) * 46 - t * 60; // emoji reindeer face left, so they fly right to left
        g.strokeStyle = '#ffc95c'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 60, y + 6); g.quadraticCurveTo(x + 260, y + 50, x + 470, y + 16); g.stroke();
        [0, 1, 2].forEach(i => g.drawImage(pic('🦌'), x + i * 128, y - 62 + Math.sin(now / 90 + i * 2) * 9, 124, 124)); g.drawImage(pic('🛷'), x + 410, y - 58, 150, 150); g.drawImage(pic('🎅'), x + 440, y - 108, 108, 108);
        if (Math.random() < dt * (this.loot ? 26 : 9)) this.bits.push({ x: x + 500, y, vx: 90, vy: 20, g: 420, life: 1.8, r: 0, spin: 3, s: this.loot ? 58 : 34, pic: this.loot ? '🎁' : '⭐', c: '' });
      }
    }
    this.bits = this.bits.filter(b => (b.life -= dt) > 0 && b.y < H + 80);
    for (const b of this.bits) {
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.spin * dt; g.globalAlpha = Math.min(1, b.life * 2); g.save(); g.translate(b.x, b.y); g.rotate(b.r);
      if (b.pic) g.drawImage(pic(b.pic), -b.s / 2, -b.s / 2, b.s, b.s); else { g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s / 1.5); } g.restore();
    }
    g.globalAlpha = 1;
  }
}
/** a string of fairy lights along the bottom edge of something. cheer: all on at once */
export function lights(g: G2, x: number, y: number, w: number, now: number, cheer = false) {
  const n = Math.round(w / 58), gap = w / n; g.strokeStyle = '#1d5a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) g.quadraticCurveTo(x + (i + 0.5) * gap, y + 15, x + (i + 1) * gap, y); g.stroke();
  for (let i = 0; i < n; i++) { const on = cheer ? Math.floor(now / 110) % 2 === 0 : Math.floor(now / 620 + i) % 3 !== 0, cx = x + (i + 0.5) * gap, c = BULBS[i % BULBS.length]; g.fillStyle = c; if (on) { g.globalAlpha = 0.25; g.beginPath(); g.arc(cx, y + 17, 17, 0, 7); g.fill(); } g.globalAlpha = on ? 1 : 0.45; g.beginPath(); g.ellipse(cx, y + 17, 7, 10, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
}
/** a Santa hat, for someone whose badge is a circle of radius r */
export function hat(g: G2, x: number, y: number, r: number, wobble = 0) {
  g.save(); g.translate(x, y - r * 0.72); g.rotate(-0.12 + wobble); g.fillStyle = '#e8321f'; g.beginPath(); g.moveTo(-r * 0.72, 0); g.quadraticCurveTo(-r * 0.4, -r * 0.95, r * 0.25, -r * 0.92); g.quadraticCurveTo(r * 0.85, -r * 0.85, r * 0.98, -r * 0.2); g.quadraticCurveTo(r * 0.72, -r * 0.5, r * 0.6, -r * 0.42); g.lineTo(r * 0.72, 0); g.fill();
  g.fillStyle = '#fff8ec'; g.beginPath(); g.arc(r * 0.98, -r * 0.16, r * 0.17, 0, 7); g.fill(); g.beginPath(); const n = 9; for (let i = 0; i < n; i++) { const a = -r * 0.76 + (i * r * 1.52) / (n - 1); g.moveTo(a + r * 0.15, 0); g.arc(a, Math.sin(i * 1.9) * r * 0.02, r * 0.15, 0, 7); } g.fill(); g.restore();
}
/** a snowball that has just hit the screen; t from 0 to 1 */
export function splat(g: G2, x: number, y: number, r: number, t: number) {
  const k = 0.7 + 0.3 * Math.min(1, t * 5), n = 22, at = (i: number) => { const a = (i / n) * Math.PI * 2, q = r * k * (i % 2 ? 0.86 : 1.02 + 0.16 * Math.sin((i % n) * 2.7)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; };
  g.fillStyle = '#f4f8ff'; g.beginPath(); for (let i = 0; i <= n; i++) { const [ax, ay] = at(i), [bx, by] = at(i + 1); if (!i) g.moveTo((ax + bx) / 2, (ay + by) / 2); else g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); } g.fill();
  for (let i = 0; i < 9; i++) { const a = i * 0.72 + 0.3, q = r * k * (1.2 + (i % 3) * 0.13); g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q + t * t * 40, r * 0.07 * (1 + (i % 2)), 0, 7); g.fill(); }
}
/** a strike, made of two candy canes */
export function candyCross(g: G2, x: number, y: number, r: number) {
  g.lineCap = 'butt'; for (const s of [1, -1]) { const go = () => { g.beginPath(); g.moveTo(x - r * s, y - r); g.lineTo(x + r * s, y + r); g.stroke(); }; g.lineWidth = r * 0.56; g.strokeStyle = '#8d1a0e'; go(); g.lineWidth = r * 0.46; g.strokeStyle = '#fff8ec'; go(); g.strokeStyle = '#e8321f'; g.setLineDash([r * 0.34, r * 0.26]); go(); g.setLineDash([]); }
}
