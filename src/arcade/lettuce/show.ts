// Lettuce Alone on the screen: the garden, the caterpillar, the gardeners, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { TALL, UP, WIDE, mid, open, part, type Snap } from './rules';
import { OX, OY, bodyPic, bugPic, garden, gardener, handPic, headPic, leafPic, peaPic, pic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k;
class Garden implements Show<Snap> {
  tune = ['A11_lettuce_play']; fx = new Sparks(); shake = 0; private hum: Record<string, number> = {}; private foot = -1; private was = ''; private l: number[][] = [];
  reset() { this.fx.clear(); this.shake = 0; this.hum = {}; this.foot = -1; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.h.length !== b.h.length) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, far = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t, go = near.stage === 1 && a.stage === b.stage ? past : 0;
    return { ...near, t, clock: near.clock - (a.stage === b.stage ? past : 0), beat: Math.max(-1, Math.min(1, near.beat + go / near.every)), h: near.h.map((q, i) => { const o = far.h[i]; return !o[3] !== !q[3] || Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1]) > 300 ? q : [lin(q[0], o[0], z), lin(q[1], o[1], z), ...q.slice(2)]; }), shots: near.shots.map(q => [q[0] + q[2] * go, q[1] - UP * go, q[2], q[3]]), bugs: near.bugs.map(q => [q[0], q[1], q[2] + q[4] * go, q[3] + q[5] * go, q[4], q[5]]) };
  }
  private soon(k: string, t: number, gap: number) { const w = this.hum[k] || 0; if (t - w < gap && t >= w) return false; this.hum[k] = t; return true; }
  hear(e: Ev, s: Snap) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': [523, 659, 784, 659, 880, 784].forEach((f, i) => tone(f, i * 0.12, 0.11, 'square', 0.045)); this.fx.clear(); break;
      case 'go': tone(1047, 0, 0.3, 'square', 0.06); break; case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'fire': if (this.soon('f', s.t, 0.06)) tone(620 + e.who * 40, 0, 0.05, 'triangle', 0.035, 980); break;
      case 'part': if (this.soon('p', s.t, 0.04)) { tone(e.z > 50 ? 340 : 700, 0, 0.12, 'square', 0.035, e.z > 50 ? 900 : 210); noise(0, 0.07, 0.06, 1400); } this.fx.burst(8, x, y, 230, 9, ['#c8f56a', '#ffd53d', hue], 'star', 0.5); if (e.z > 50) this.fx.cry('+' + e.z, x, y, hue); break;
      case 'leaf': if (this.soon('l', s.t, 0.07)) noise(0, 0.04, 0.05, 2600); this.fx.burst(3, x, y, 130, 6, ['#9be04a', '#e2ff9c']); break; case 'gone': if (this.soon('l', s.t, 0.05)) { noise(0, 0.1, 0.07, 1700); tone(380, 0, 0.08, 'triangle', 0.05, 220); } this.fx.burst(7, x, y, 190, 9, ['#9be04a', '#e2ff9c', '#2a7a2c']); break;
      case 'ping': tone(1500, 0, 0.05, 'triangle', 0.045, 1100); break; case 'pop': [660, 880, 1175].forEach((f, i) => tone(f, i * 0.05, 0.09, 'square', 0.045)); this.fx.burst(12, x, y, 260, 10, [hue, '#ffe27a', '#fff'], 'star', 0.6); this.fx.cry('+' + e.z, x, y, hue); break;
      case 'gold': [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, i * 0.06, 0.15, 'square', 0.05)); this.fx.ring(x, y, 120, '#ffd23f'); this.fx.burst(18, x, y, 330, 11, ['#ffd23f', hue, '#fff'], 'star', 0.9); this.fx.cry('Three at once!', x, y - 30, C.gold); break;
      case 'hop': [300, 420, 300, 420].forEach((f, i) => tone(f, i * 0.09, 0.07, 'triangle', 0.07, f * 1.4)); break; case 'drop': tone(1300, 0, 0.5, 'triangle', 0.035, 420); break; case 'slug': [220, 196, 175].forEach((f, i) => tone(f, i * 0.16, 0.15, 'sawtooth', 0.02)); break;
      case 'out': noise(0, 0.22, 0.13, 600); tone(380, 0, 0.4, 'square', 0.05, 80); this.shake = 0.2; this.fx.burst(13, x, y, 260, 9, ['#ffe9a0', hue, '#fff']); break;
      case 'clear': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.16, 'square', 0.05)); play('Z3_cheer', 0.3); break; case 'wave': tone(330, 0, 0.1, 'square', 0.04); tone(440, 0.1, 0.18, 'square', 0.04); break; case 'more': tone(247, 0, 0.14, 'square', 0.04); tone(220, 0.15, 0.2, 'square', 0.04); break;
    }
  }
  tick(s: Snap) { const k = Math.floor(s.t / (s.every * 2)); if (s.stage === 1 && s.w.length && k !== this.foot) { this.foot = k; tone(k % 2 ? 98 : 82, 0, 0.05, 'square', 0.022); } }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, f2 = Math.floor(t * 8); this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); if (this.shake > 0) g.translate(Math.sin(t * 90) * 16 * this.shake, Math.cos(t * 70) * 12 * this.shake); garden(g); g.translate(OX, OY);
    if (this.was !== s.l) { this.was = s.l; this.l = open(s.l); } for (const [k, v] of this.l) { const p = mid(k); pic(g, leafPic(v), p.x, p.y, 64); }
    for (const q of s.w) { const cs = q.slice(3), n = cs.length - 2; for (let j = n - 1; j >= 0; j--) { const p = part(cs, j, s.beat), y = p.y + Math.sin(t * 16 + j * 1.3) * 2.4; if (p.x < 30 && p.y < 60 && cs[j] === cs[j + 1] && j) continue; if (j) pic(g, bodyPic(j % 2, (f2 + j) % 2), p.x, y, 72); else { const a = mid(cs[0]), b = mid(cs[1]), left = a.x === b.x ? q[1] < 0 : a.x < b.x; pic(g, headPic(f2 % 2, !!q[2]), p.x, y, 84, 84, left); } } }
    for (const b of s.bugs) { if (b[1] === 1) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; g.beginPath(); for (const x of [-16, 16]) { g.moveTo(b[2] + x, b[3] - 44); g.lineTo(b[2] + x, b[3] - 84); } g.stroke(); } pic(g, bugPic(b[1], (f2 + b[0]) % 2), b[2], b[3], 120, 100, b[4] < 0); } for (const q of s.shots) pic(g, peaPic(q[3]), q[0], q[1] + 10, 28, 46);
    const order = s.h.map((_, i) => i).sort((a, b) => +(a === c.me) - +(b === c.me)); for (const i of order) {
      const [x, y, dx, out, safe, three] = s.h[i]; if (out > 0) { const k = 1.8 - out; if (k < 1.1) { g.save(); g.globalAlpha = 1 - k / 1.1; g.translate(x, y - Math.sin(k * 2.8) * 90); g.rotate(k * 8); pic(g, handPic(i, 0, false), 0, 0, 104, 117); g.restore(); } continue; }
      if (i === c.me && s.stage < 2) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y + 50, 48 + Math.sin(t * 5) * 3, 12, 0, 0, 7); g.stroke(); } if (safe && s.stage === 1 && Math.floor(t * 10) % 2) g.globalAlpha = 0.45; pic(g, handPic(i, dx ? (Math.floor(t * 10) % 2 ? 1 : -1) : 0, three > 2 || (three > 0 && Math.floor(t * 8) % 2 === 0)), x, y + 3, 104, 117); g.globalAlpha = 1; }
    if (s.stage === 0 || (c.me < 0 && s.stage === 1 && s.clock > 92)) s.h.forEach((q, i) => { const x = Math.max(80, Math.min(WIDE - 80, q[0])), y = q[1] - 84 - (i % 2) * 34; g.font = '800 24px Nunito, sans-serif'; const w = Math.min(170, g.measureText(c.name(i)).width) + 20; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, x - w / 2, y - 25, w, 32, 10); g.fill(); txt(g, c.name(i), x, y - 1, 24, HUES[i], 'center', 170); });
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); if (c.me < 0) { if (s.stage === 0) pix(g, 'Save the salad!', 960, 600, 72, C.gold); else if (s.stage === 1 && s.clock > 94.2) pix(g, 'Go!', 960, 640, 130, '#7dff6b'); else if (s.stage === 2) pix(g, 'Time!', 960, 640, 120, C.gold); else if (s.rest > 0) pix(g, 'All gone! Catch the butterfly', 960, 660, 50, C.gold); }
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, () => '', (q, i) => { q.scale(0.5, 0.5); q.translate(0, 4); gardener(q, HUES[i]); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : 95, `Caterpillar ${s.wave + 1}`); }
  look(s: Snap, me: number) { const h = s.h[me]; return h ? { x: OX + h[0], y: OY + 440, w: 1060 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return handPic(i, 0, false); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Save the salad!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}`; }
}
export const lettuceShow: Show<Snap> = new Garden();
