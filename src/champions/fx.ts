// The TV's Christmas trimmings: falling snow, fairy lights, bursts of presents, snowballs that splat, and Santa's sleigh.
// All drawn on the stage's canvas from pictures painted once (props.ts), so that an old TV can keep up. A screen that can't
// keep up anyway loses the spotlights first.
import { light } from '../party/light';
import { W, H, type G2 } from '../party/stage';
import { treat, TREAT_N, team, snowball, splatPic } from './props';
interface Bit { x: number; y: number; vx: number; vy: number; g: number; life: number; r: number; spin: number; s: number; pic: number; c: string }
export const BULBS = ['#ff5247', '#ffc95c', '#5fdc8a', '#5aa6ff', '#ff8ad0'];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const LAMPS: [number, string][] = [[130, '255,120,130'], [500, '120,170,255'], [800, '255,214,140'], [1120, '255,214,140'], [1420, '255,130,150'], [1790, '120,170,255']];
const cones = new Map<string, HTMLCanvasElement>();
/** one spotlight's cone, painted small because it is soft anyway */
function beam(c: string) {
  let b = cones.get(c); if (b) return b; b = document.createElement('canvas'); b.width = 105; b.height = 310; cones.set(c, b); const g = b.getContext('2d')!;
  for (let y = 0; y < 310; y++) { const w = 3 + (y / 310) * 46, f = Math.pow(1 - y / 310, 1.25), q = g.createLinearGradient(52 - w, 0, 52 + w, 0); q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(0.5, `rgba(${c},${0.62 * f})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(52 - w, y, w * 2, 1); }
  return b;
}

export class Fx {
  sheet: HTMLCanvasElement | null = null;
  bits: Bit[] = []; flakes = Array.from({ length: 70 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, r: 1.6 + (i % 5) * 0.9, w: Math.random() * 7 })); fired = new Set<string>(); round = 0; sleighAt = -1; loot = false; flash = 0; shake = 0; lite = false; slow = 0; aim: number[] = [];
  /** run something once for this moment of the game */
  once(key: string, f: () => void) { if (this.fired.has(key)) return; if (this.fired.size > 60) this.fired.clear(); this.fired.add(key); if (!calm) f(); }
  burst(x: number, y: number, n: number, power = 1) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (180 + Math.random() * 420) * power, gift = i % 3 === 0; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260 * power, g: 760, life: 1.5 + Math.random() * 0.7, r: Math.random() * 6, spin: (Math.random() - 0.5) * 9, s: gift ? 54 + Math.random() * 34 : 9 + Math.random() * 8, pic: gift ? Math.floor(Math.random() * TREAT_N) : -1, c: BULBS[i % BULBS.length] }); }
    if (this.bits.length > 170) this.bits.splice(0, this.bits.length - 170);
  }
  /** a rocket's worth of sparks */
  firework(x: number, y: number) { const c = BULBS[Math.floor(Math.random() * BULBS.length)]; for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2, v = 300 + (i % 2) * 130; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 190, life: 1.3, r: 0, spin: 0, s: 8, pic: -1, c: i % 3 ? c : '#fff8ec' }); } if (this.bits.length > 170) this.bits.splice(0, this.bits.length - 170); }
  fly(now: number, loot: boolean) { this.sleighAt = now; this.loot = loot; }
  snow(g: G2, t: number, dt: number) {
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath();
    for (const f of this.flakes) { if (!calm) { f.y += (26 + f.r * 16) * dt; f.x += Math.sin(t / 1500 + f.w) * 16 * dt; if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; } } g.moveTo(f.x + f.r, f.y); g.arc(f.x, f.y, f.r, 0, 7); } g.fill();
  }
  /** moving spotlights. at: where they should all point, or nothing to let them roam. power: 0 to 1 */
  beams(g: G2, now: number, dt: number, power: number, at?: [number, number][]) {
    this.slow = this.slow * 0.98 + dt * 0.02; if (this.slow > 0.044 && now > 0) this.lite = true; if (this.lite) return;
    // a TV gathers all six on one small sheet and puts that down once: they are soft, so nobody can tell
    const out = g, small = light.on; if (small) { const c = this.sheet = this.sheet || document.createElement('canvas'); if (c.width !== 480) { c.width = 480; c.height = 270; } g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 480, 270); g.setTransform(0.25, 0, 0, 0.25, 0, 0); }
    g.save(); g.globalCompositeOperation = 'lighter';
    LAMPS.forEach(([x, c], i) => {
      const to = at && at.length ? at[i % at.length] : null, want = to ? Math.atan2(x - to[0], to[1] + 60) : calm ? (x - W / 2) / 2600 : Math.sin(now / (2300 + i * 370) + i * 2.1) * 0.46 + (x - W / 2) / 3200;
      const a = this.aim[i] === undefined ? want : this.aim[i] + (want - this.aim[i]) * Math.min(1, dt * (to ? 5 : 1.6)); this.aim[i] = a;
      g.save(); g.translate(x, -60); g.rotate(a); g.globalAlpha = power * (0.75 + 0.25 * Math.sin(now / 700 + i * 1.9)); g.drawImage(beam(c), -210, 0, 420, 1240); g.restore();
    });
    g.restore(); if (small) { out.save(); out.globalCompositeOperation = 'lighter'; out.drawImage(this.sheet!, 0, 0, W, H); out.restore(); }
  }
  draw(g: G2, now: number, dt: number) {
    if (this.flash > 0) { g.fillStyle = `rgba(255,214,130,${this.flash * 0.3})`; g.fillRect(0, 0, W, H); this.flash = Math.max(0, this.flash - dt * 2.2); }
    if (this.sleighAt >= 0) {
      const t = (now - this.sleighAt) / 4600; if (t > 1) this.sleighAt = -1; else if (t >= 0) {
        const at = team(g, W + 60 - t * (W + 1400), 120 + Math.sin(t * 8) * 40 - t * 70, now); // they face left, so they fly right to left
        // stardust from the runners, or presents when somebody has just stolen the lot
        if (Math.random() < dt * 34) this.bits.push({ x: at.x + 380, y: at.y + 260 + Math.random() * 30, vx: 60 + Math.random() * 120, vy: Math.random() * 60, g: 120, life: 1.1, r: 0, spin: 4, s: 7 + Math.random() * 7, pic: -1, c: Math.random() < 0.5 ? '#ffe9a8' : '#ffffff' });
        if (this.loot && Math.random() < dt * 15) this.bits.push({ x: at.x + 300, y: at.y + 60, vx: 40 + Math.random() * 160, vy: -160, g: 620, life: 2, r: 0, spin: (Math.random() - 0.5) * 6, s: 74, pic: Math.floor(Math.random() * 5), c: '' });
      }
    }
    this.bits = this.bits.filter(b => (b.life -= dt) > 0 && b.y < H + 80);
    for (const b of this.bits) {
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.spin * dt; g.globalAlpha = Math.min(1, b.life * 2); g.save(); g.translate(b.x, b.y); g.rotate(b.r);
      if (b.pic >= 0) g.drawImage(treat(b.pic), -b.s / 2, -b.s / 2, b.s, b.s); else { g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s / 1.5); } g.restore();
    }
    g.globalAlpha = 1;
  }
}
/** a string of fairy lights along the bottom edge of something. cheer: all on at once */
export function lights(g: G2, x: number, y: number, w: number, now: number, cheer = false) {
  const n = Math.round(w / 58), gap = w / n; g.strokeStyle = '#1d5a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) g.quadraticCurveTo(x + (i + 0.5) * gap, y + 15, x + (i + 1) * gap, y); g.stroke();
  for (let i = 0; i < n; i++) { const on = cheer ? Math.floor(now / 110) % 2 === 0 : Math.floor(now / 620 + i) % 3 !== 0, cx = x + (i + 0.5) * gap, c = BULBS[i % BULBS.length]; g.fillStyle = c; if (on) { g.globalAlpha = 0.25; g.beginPath(); g.arc(cx, y + 17, 17, 0, 7); g.fill(); } g.globalAlpha = on ? 1 : 0.45; g.beginPath(); g.ellipse(cx, y + 17, 7, 10, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
}
/** a snowball on its way to the glass (t from -1 to 0) and the mess it makes (t from 0) */
export function snowballHit(g: G2, x: number, y: number, r: number, t: number, n: number) {
  if (t < 0) { const u = 1 + t, s = r * (0.16 + 1.25 * u * u), fx = x + (n % 2 ? -1 : 1) * 760 * (1 - u), fy = y + 420 * (1 - u) - Math.sin(u * Math.PI) * 190; g.save(); g.translate(fx, fy); g.rotate(u * 7); g.drawImage(snowball(), -s, -s, s * 2, s * 2); g.restore(); return; }
  const k = r * 1.35 * (1 + 0.28 * Math.max(0, 1 - t * 9)), slide = t * t * 46;
  g.drawImage(splatPic(n), x - k, y - k + slide * 0.5, k * 2, k * 2 + slide); // it sags as it slides
}
/** a strike, made of two candy canes */
export function candyCross(g: G2, x: number, y: number, r: number) {
  g.lineCap = 'butt'; for (const s of [1, -1]) { const go = () => { g.beginPath(); g.moveTo(x - r * s, y - r); g.lineTo(x + r * s, y + r); g.stroke(); }; g.lineWidth = r * 0.56; g.strokeStyle = '#8d1a0e'; go(); g.lineWidth = r * 0.46; g.strokeStyle = '#fff8ec'; go(); g.strokeStyle = '#e8321f'; g.setLineDash([r * 0.34, r * 0.26]); go(); g.setLineDash([]); }
}
