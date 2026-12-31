// Lighthouse Lark on the screen: the tower, everybody in it, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { GULL, R, TALL, WIDE, floorY, type Snap } from './rules';
import { OX, OY, barrelPic, barrelUp, fishPic, gullPic, hookPic, lampAt, lampPic, pic, puffPic, puffin, tower, type Pose } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k;
class Light implements Show<Snap> {
  tune = ['A8_lark_play']; fx = new Sparks(); shake = 0; private glow = 0;
  reset() { this.fx.clear(); this.shake = 0; this.glow = 0; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.seed !== b.seed || a.p.length !== b.p.length) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, far = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7));
    return { ...near, t, clock: a.stage === b.stage ? near.clock - (t - near.t) : near.clock, p: near.p.map((q, i) => { const o = far.p[i]; return Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1]) > 130 || !o[4] !== !q[4] ? q : [lin(q[0], o[0], z), lin(q[1], o[1], z), ...q.slice(2)]; }), b: near.b.map(q => { const o = far.b.find(x => x[0] === q[0]); return !o || Math.abs(o[2] - q[2]) > 110 ? q : [q[0], lin(q[1], o[1], z), lin(q[2], o[2], z), q[3]]; }) };
  }
  hear(e: Ev) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': [262, 330, 392, 523, 392, 523].forEach((f, i) => tone(f, i * 0.13, 0.13, 'square', 0.045)); this.fx.clear(); break;
      case 'go': tone(1047, 0, 0.3, 'square', 0.06); break; case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'throw': tone(700, 0, 0.12, 'sawtooth', 0.028, 1050); tone(900, 0.13, 0.2, 'sawtooth', 0.028, 520); noise(0.2, 0.12, 0.05, 260); break;
      case 'jump': tone(300 + e.who * 22, 0, 0.17, 'square', 0.022, 640 + e.who * 22); break;
      case 'over': tone(784, 0, 0.07, 'square', 0.035); tone(1047, 0.07, 0.1, 'square', 0.035); this.fx.cry('+' + e.z, x, y, hue); break;
      case 'fish': tone(988, 0, 0.06, 'triangle', 0.08); tone(1319, 0.06, 0.1, 'triangle', 0.08); this.fx.burst(6, x, y + 20, 140, 7, ['#bfeaff', '#fff'], 'star'); break;
      case 'floor': tone(523, 0, 0.07, 'square', 0.03); tone(784, 0.07, 0.12, 'square', 0.03); break;
      case 'hook': tone(660, 0, 0.1, 'triangle', 0.06); tone(880, 0.1, 0.16, 'triangle', 0.06); break;
      case 'got': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.05, 0.12, 'square', 0.05)); this.fx.ring(x, y - 30, 90, hue); this.fx.cry('Boathook!', x, y - 70, hue); break;
      case 'smash': noise(0, 0.14, 0.13, 700); tone(180, 0, 0.12, 'square', 0.05, 80); this.fx.burst(12, x, y, 300, 10, ['#dc9a56', '#a8642c', '#ffe2b0']); this.fx.cry('+' + e.z, x, y, hue); break;
      case 'ouch': noise(0, 0.12, 0.13, 450); tone(420, 0, 0.45, 'square', 0.05, 90); this.shake = 0.18; this.fx.burst(9, x, y - 30, 220, 8, [hue, '#fff'], 'star'); break;
      case 'lamp': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.07, 0.18, 'square', 0.055)); play('Z3_cheer', 0.35, 0.2); this.glow = 1.6; this.fx.ring(x, y - 60, 200, '#ffe27a'); this.fx.burst(26, x, y - 60, 480, 12, ['#ffe27a', hue, '#fff'], 'star', 1.1); this.fx.cry('+' + e.z, x, y - 100, hue); break;
      case 'back': tone(500, 0, 0.12, 'triangle', 0.04, 800); break;
    }
  }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t; this.shake = Math.max(0, this.shake - c.dt); this.glow = Math.max(0, this.glow - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); if (this.shake > 0) g.translate(Math.sin(t * 90) * 20 * this.shake, Math.cos(t * 70) * 16 * this.shake); tower(g, s.seed); g.translate(OX, OY);
    const [lx, ly] = lampAt(); if (this.glow > 0) { const k = Math.min(1, this.glow); g.globalAlpha = k * 0.55; const a = t * 2.2; for (const s1 of [0, Math.PI]) { g.fillStyle = '#fff2a0'; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(a + s1 - 0.13) * 1700, ly + Math.sin(a + s1 - 0.13) * 1700); g.lineTo(lx + Math.cos(a + s1 + 0.13) * 1700, ly + Math.sin(a + s1 + 0.13) * 1700); g.fill(); } g.globalAlpha = 1; }
    pic(g, lampPic(this.glow > 0), lx, ly, 110, 127); if (this.glow <= 0 && s.stage < 2) { const y = ly - 74 - Math.abs(Math.sin(t * 4)) * 10; g.fillStyle = C.gold; g.beginPath(); g.moveTo(lx - 14, y - 16); g.lineTo(lx + 14, y - 16); g.lineTo(lx, y + 2); g.fill(); }
    pic(g, gullPic(s.thr > 0), GULL - 40, floorY(5, GULL) - 74 + (s.thr > 0 ? 0 : Math.sin(t * 3) * 2), 220, 183);
    for (const f of s.fish) pic(g, fishPic(), f[1], floorY(f[0], f[1]) - 26 + Math.sin(t * 4 + f[1]) * 3, 46, 33); if (s.hook) { const x = s.hook[1], y = floorY(s.hook[0], x) - 42 + Math.sin(t * 5) * 3; g.globalAlpha = 0.5; g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(x, y, 34 + Math.sin(t * 6) * 4, 0, 7); g.fill(); g.globalAlpha = 1; pic(g, hookPic(), x, y, 56, 72); }
    for (const b of s.b) { const y = b[2] - R; if (b[3]) pic(g, barrelUp(), b[1], y, 52, 48); else { g.save(); g.translate(b[1], y); g.rotate(b[1] / R); g.drawImage(barrelPic(), -25, -25, 50, 50); g.restore(); } }
    const tag = s.stage === 0 || (c.me < 0 && s.stage === 1 && s.clock > 97), order = s.p.map((_, i) => i).sort((a, b) => +(a === c.me) - +(b === c.me)); for (const i of order) {
      const [x, y, st, face, out, safe, hook] = s.p[i], step = Math.floor(t * 11 + i) % 2; if (out > 0) { const k = 1.5 - out; g.save(); g.translate(x, y - 34 + k * k * 110 - Math.sin(Math.min(1, k * 1.6) * Math.PI) * 60); g.rotate(k * 9 * face); pic(g, puffPic(i, 'ouch', face < 0), 0, 0, 76, 81); g.restore(); continue; }
      if (i === c.me && s.stage < 2) { g.globalAlpha = 0.8; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y - 2, 32 + Math.sin(t * 5) * 2, 9, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } if (safe && s.stage === 1 && Math.floor(t * 10) % 2) g.globalAlpha = 0.45;
      const pose: Pose = st === 3 ? (Math.floor(y / 16) % 2 ? 'climb0' : 'climb1') : st === 2 ? 'air' : st === 1 && s.stage === 1 ? (step ? 'run0' : 'run1') : 'stand'; pic(g, puffPic(i, pose, face < 0 && st !== 3), x, y - 31, 76, 81); g.globalAlpha = 1;
      if (hook > 0 && (hook > 2 || Math.floor(t * 9) % 2)) { g.save(); g.translate(x + face * 22, y - 38); g.scale(face, 1); g.rotate(0.35 + Math.sin(t * 17) * 0.75); g.drawImage(hookPic(), -28, -62, 56, 72); g.restore(); }
      if (tag) { const X = Math.max(80, Math.min(WIDE - 80, x)), Y = y - 84 - (i % 2) * 32; g.font = '800 24px Nunito, sans-serif'; const w = Math.min(160, g.measureText(c.name(i)).width) + 20; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, X - w / 2, Y - 25, w, 32, 10); g.fill(); txt(g, c.name(i), X, Y - 1, 24, HUES[i], 'center', 160); }
    }
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); if (c.me < 0 && s.stage === 0) pix(g, 'Light the lamp!', 960, 640, 76, C.gold); else if (c.me < 0 && s.stage === 1 && s.clock > 99.2) pix(g, 'Go!', 960, 640, 130, '#7dff6b'); else if (c.me < 0 && s.stage === 2) pix(g, 'Time!', 960, 640, 120, C.gold);
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, () => '', (q, i) => { q.scale(0.72, 0.72); puffin(q, HUES[i]); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : 100, s.lit ? `Lamp lit ${s.lit} time${s.lit > 1 ? 's' : ''}` : 'The lamp is out'); }
  look(s: Snap, me: number) { const p = s.p[me]; return p ? { x: OX + p[0], y: OY + p[1] - 90, w: 880 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return puffPic(i, 'stand', false); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Light the lamp!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}`; }
}
export const larkShow: Show<Snap> = new Light();
