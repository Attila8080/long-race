// Pearl Diver on the screen: the caves, everybody in them, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { SPEED, TALL, WIDE, type Snap } from './rules';
import { OX, OY, bossPic, bubPic, foePic, lurePic, pic, podPic, rock, shotPic, sub, subPic, water, wavePic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k;
class Deep implements Show<Snap> {
  tune = ['A9_pearl_play']; fx = new Sparks(); shake = 0; private pop = 0;
  reset() { this.fx.clear(); this.shake = 0; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.seed !== b.seed || a.s.length !== b.s.length) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, other = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t, to = (p: number, q: number, far: number) => (Math.abs(p - q) > far ? p : lin(p, q, z));
    return { ...near, t, far: lin(near.far, other.far, z), clock: a.stage === b.stage ? near.clock - past : near.clock, s: near.s.map((q, i) => { const o = other.s[i]; if (!o[3] !== !q[3] || Math.abs(o[0] - q[0]) > 200) return q; const r = q.slice(); r[0] = to(q[0], o[0], 200); r[1] = to(q[1], o[1], 200); if (o[6] && q[6]) { r[7] = to(q[7], o[7], 330); r[8] = to(q[8], o[8], 330); } r[5] = q[5] >= o[5] ? to(q[5], o[5], 0.5) : q[5]; return r; }),
      f: near.f.map(q => { const o = other.f.find(x => x[0] === q[0]); return o ? [q[0], q[1], to(q[2], o[2], 300), to(q[3], o[3], 200), q[4], q[5]] : q; }), shots: near.shots.map(q => [q[0] + SPEED[q[3]] * past, ...q.slice(1)]), bub: near.bub.map(q => [q[0] + q[2] * past, q[1] + q[3] * past, q[2], q[3]]), boss: near.boss && other.boss ? [to(near.boss[0], other.boss[0], 300), to(near.boss[1], other.boss[1], 300), ...near.boss.slice(2)] : near.boss };
  }
  hear(e: Ev, s: Snap) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': [220, 277, 330, 440, 330, 554].forEach((f, i) => tone(f, i * 0.14, 0.16, 'square', 0.045)); this.fx.clear(); break;
      case 'go': tone(1047, 0, 0.3, 'square', 0.06); break; case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'fire': tone(900 + e.who * 40, 0, 0.06, 'square', 0.007, 480); break;
      case 'full': tone(880, 0, 0.07, 'triangle', 0.04); tone(1320, 0.07, 0.1, 'triangle', 0.04); break;
      case 'wave': noise(0, 0.25, 0.1, 900, 0.8); tone(180, 0, 0.35, 'sawtooth', 0.045, 760); this.fx.ring(x + 50, y, 60, hue); break;
      case 'ping': if (s.t - this.pop > 0.07 || s.t < this.pop) { this.pop = s.t; tone(1400, 0, 0.04, 'triangle', 0.025, 1000); } this.fx.burst(3, x, y, 130, 6, ['#fff', hue]); break;
      case 'pop': noise(0, 0.1, 0.08, 800); tone(440, 0, 0.14, 'square', 0.032, 120); this.fx.burst(9, x, y, 220, 9, [hue, '#bfeaff', '#fff']); if (e.z >= 100) this.fx.cry('+' + e.z, x, y, hue); break;
      case 'pearl': case 'big': [659, 880, 1109, 1319].forEach((f, i) => tone(f, i * 0.06, 0.14, 'triangle', 0.09)); this.fx.ring(x, y, 90, hue); this.fx.cry(e.k === 'big' ? 'Bigger pearl!' : 'A pearl!', x, y - 20, hue); break;
      case 'send': tone(500, 0, 0.14, 'triangle', 0.05, 1100); break; case 'call': tone(1100, 0, 0.14, 'triangle', 0.05, 500); break;
      case 'spit': tone(280, 0, 0.09, 'sine', 0.035, 190); break; case 'dash': tone(240, 0, 0.3, 'sawtooth', 0.025, 720); break;
      case 'boss': [196, 185, 196, 185, 147].forEach((f, i) => tone(f, i * 0.22, 0.24, 'sawtooth', 0.05)); this.fx.cry('Here it comes...', 1500, 420, '#ff8fb8'); break;
      case 'roar': noise(0, 0.5, 0.12, 260, 0.6); tone(120, 0, 0.5, 'sawtooth', 0.05, 62); break;
      case 'hit': if (s.t - this.pop > 0.06 || s.t < this.pop) { this.pop = s.t; tone(700, 0, 0.05, 'square', 0.03, 350); } this.fx.burst(4, x, y, 190, 8, ['#ffe27a', hue, '#fff'], 'star', 0.4); break;
      case 'beat': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.09, 0.2, 'square', 0.055)); play('Z3_cheer', 0.45, 0.2); this.shake = 0.7; for (let i = 0; i < 4; i++) this.fx.burst(12, x - 120 + i * 80, y - 60 + (i % 2) * 120, 500, 14, ['#ffd23f', '#ff7a9a', hue, '#fff'], 'star', 1.2); this.fx.cry('+800', x - 100, y - 120, hue); break;
      case 'out': noise(0, 0.3, 0.14, 420); tone(330, 0, 0.4, 'square', 0.05, 60); this.shake = 0.2; this.fx.burst(16, x, y, 270, 10, ['#dff6ff', '#8fd8ff', hue]); break;
    }
  }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, f2 = Math.floor(t * 7); this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); if (this.shake > 0) g.translate(Math.sin(t * 90) * 18 * this.shake, Math.cos(t * 70) * 14 * this.shake); water(g, s.far); rock(g, s.seed, s.far); g.translate(OX, OY);
    g.strokeStyle = 'rgba(220,248,255,.4)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 9; i++) { const x = ((i * 211 - s.far * 0.7) % WIDE + WIDE) % WIDE, y = TALL - 120 - ((t * 60 + i * 97) % 640), r = 4 + (i % 3) * 3; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.stroke();
    if (s.boss) { const [x, y, left, open, gone] = s.boss; if (gone > 0) g.globalAlpha = Math.max(0, Math.min(1, gone / 1.6)); g.save(); g.translate(x, y); g.rotate(gone > 0 ? (2.2 - gone) * -0.3 : Math.sin(t * 1.4) * 0.025); g.drawImage(bossPic(!!open), -320, -280, 640, 560); g.restore(); if (gone <= 0) { const z = 150 + Math.sin(t * 6) * 14; pic(g, lurePic(), x - 190, y - 205, z); g.fillStyle = 'rgba(8,10,40,.8)'; rr(g, 560, 18, 600, 30, 12); g.fill(); g.fillStyle = left < 0.3 ? C.pink : '#a47be0'; rr(g, 565, 23, Math.max(8, 590 * left), 20, 9); g.fill(); } g.globalAlpha = 1; }
    for (const f of s.f) { const [n, k, x, y, mode, up] = f, p = foePic(k, (f2 + n) % 2), a = k === 3 && mode === 1 ? Math.sin(t * 40) * 3 : 0; if (up) { g.save(); g.translate(x, y); g.scale(1, -1); g.drawImage(p, -63, -50, 126, 99); g.restore(); } else pic(g, p, x + a, y, 126, 99); }
    for (const z of s.shots) if (z[0] < WIDE + 40) { if (z[3] === 1) { const h = 60 + z[4] * 9; pic(g, wavePic(z[2]), z[0] - 20, z[1], h * 1.05, h); } else pic(g, shotPic(z[2]), z[0], z[1], z[3] ? 34 : 44, z[3] ? 13 : 17); } for (const b of s.bub) pic(g, bubPic(), b[0], b[1], 44 + Math.sin(t * 12) * 2);
    const order = s.s.map((_, i) => i).sort((a, b) => +(a === c.me) - +(b === c.me)); for (const i of order) {
      const [x, y, dy, out, safe, ch, pod, qx, qy, big] = s.s[i]; if (pod) pic(g, podPic(i, !!big), qx, qy, 84 + Math.sin(t * 8 + i) * 3); if (out > 0) { const k = 1.8 - out; if (k < 1) { g.save(); g.globalAlpha = 1 - k; g.translate(x, y + k * 60); g.rotate(k * 2); pic(g, subPic(i), 0, 0, 122, 94); g.restore(); } continue; }
      if (i === c.me && s.stage < 2) { g.globalAlpha = 0.8; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 74 + Math.sin(t * 5) * 3, 46, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } if (safe && s.stage === 1 && Math.floor(t * 10) % 2) g.globalAlpha = 0.45;
      g.save(); g.translate(x, y + Math.sin(t * 3 + i) * 2); g.rotate(dy * 0.14); g.drawImage(subPic(i), -61, -47, 122, 94); g.restore(); g.globalAlpha = 1; if (ch > 0.12) { const r = 8 + ch * 20 + (ch >= 1 ? Math.sin(t * 30) * 4 : 0); g.fillStyle = ch >= 1 ? '#ffffff' : HUES[i]; g.globalAlpha = 0.75; g.beginPath(); g.arc(x + 62, y + 4, r, 0, 7); g.fill(); g.strokeStyle = HUES[i]; g.lineWidth = 5; g.stroke(); g.globalAlpha = 1; }
    }
    if (s.stage === 0 || (c.me < 0 && s.stage === 1 && s.clock > 102)) s.s.forEach((q, i) => { const X = q[0] + 76, y = q[1] + 10; g.font = '800 24px Nunito, sans-serif'; const w = Math.min(170, g.measureText(c.name(i)).width) + 20; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, X, y - 25, w, 32, 10); g.fill(); txt(g, c.name(i), X + w / 2, y - 1, 24, HUES[i], 'center', 170); });
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); if (c.me < 0) { if (s.stage === 0) pix(g, 'Dive, dive, dive!', 1060, 640, 66, C.gold); else if (s.stage === 1 && s.clock > 104.2) pix(g, 'Go!', 960, 640, 130, '#7dff6b'); else if (s.stage === 2) pix(g, 'Time!', 960, 640, 120, C.gold); }
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, () => '', (q, i) => { q.scale(0.55, 0.55); sub(q, HUES[i]); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : 105, s.boss ? 'The anglerfish!' : `${num(Math.round(s.far / 20))} metres`); }
  look(s: Snap, me: number) { const q = s.s[me]; return q ? { x: OX + q[0] + 260, y: OY + q[1], w: 1120 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return subPic(i); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Dive, dive, dive!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}`; }
}
export const pearlShow: Show<Snap> = new Deep();
