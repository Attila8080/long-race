// Night Swarm on the screen: the lake, the moths, the boats, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { BOAT, DOWN, TALL, UP, WIDE, place, type Snap } from './rules';
import { OX, OY, boat, boatPic, dustPic, haloPic, lake, lampPic, mothPic, pic, sparkPic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k, sat = (c: string) => (c === 'a' ? 0 : c === 'b' ? 1 : 2);
class Night implements Show<Snap> {
  tune = ['A7_swarm_play']; fx = new Sparks(); shake = 0;
  reset() { this.fx.clear(); this.shake = 0; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.wave !== b.wave || a.cols !== b.cols || a.b.length !== b.b.length) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, far = near === b ? a : b, z = near === b ? 1 - k : k, t = lin(a.t, b.t, Math.min(k, 1.8)), past = t - near.t;
    return { ...near, t, clock: a.stage === b.stage ? near.clock - past : near.clock,
      fl: near.fl.map(f => { const o = far.fl.find(q => q[0] === f[0]), p = o ? [o[2], o[3]] : far.rows[f[0]] !== '.' ? (q => [q.x, q.y])(place(f[0], far.cols, far.t)) : null; if (!p || Math.abs(p[0] - f[2]) + Math.abs(p[1] - f[3]) > 240) return f; const q = Math.max(-0.7, z); return [f[0], f[1], lin(f[2], p[0], q), lin(f[3], p[1], q), f[4], f[5], f[6]]; }),
      b: near.b.map((q, i) => { const p = far.b[i]; return Math.abs(p[0] - q[0]) > 260 ? q : [lin(q[0], p[0], Math.max(-0.7, z)), ...q.slice(1)]; }),
      shots: near.shots.map(s => [s[0], s[1] - UP * past, s[2]]), dust: near.dust.map(d => [d[0] + d[2] * past, d[1] + DOWN * past, d[2]]) };
  }
  hear(e: Ev) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff';
    switch (e.k) {
      case 'ready': [440, 523, 659, 880, 659, 880].forEach((f, i) => tone(f, i * 0.13, 0.14, 'square', 0.04)); this.fx.clear(); break;
      case 'go': tone(1047, 0, 0.3, 'square', 0.06); break; case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.14, 'square', 0.05)); break;
      case 'fire': tone(1250 + e.who * 45, 0, 0.09, 'square', 0.013, 420); break;
      case 'ping': tone(1500, 0, 0.06, 'triangle', 0.05, 1100); this.fx.burst(4, x, y, 120, 6, ['#fff', hue]); break;
      case 'pop': noise(0, 0.09, 0.07, 1300); tone(520, 0, 0.13, 'square', 0.03, 160); this.fx.burst(9, x, y, 210, 8, [hue, '#ffe9a8', '#fff'], 'star', 0.5); if (e.z > 100) this.fx.cry('+' + e.z, x, y + 20, hue); break;
      case 'dive': tone(980, 0, 0.5, 'triangle', 0.022, 330); break; case 'spit': tone(300, 0, 0.09, 'sine', 0.035, 200); break;
      case 'beam': for (let i = 0; i < 9; i++) tone(i % 2 ? 622 : 494, i * 0.16, 0.15, 'triangle', 0.045); break;
      case 'taken': [660, 520, 400, 300].forEach((f, i) => tone(f, i * 0.1, 0.14, 'square', 0.05)); play('Z6_gasp', 0.3); this.fx.cry('Lantern gone!', x, y - 40, hue); break;
      case 'free': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.06, 0.13, 'square', 0.05)); this.fx.ring(x, y, 130, hue); this.fx.burst(18, x, y, 300, 10, [hue, '#ffd23f'], 'star', 0.9); this.fx.cry('Lantern free!', x, y - 30, hue); break;
      case 'crack': noise(0, 0.14, 0.12, 900); this.fx.ring(x, y, 80, hue); break;
      case 'out': noise(0, 0.25, 0.14, 500); tone(300, 0, 0.35, 'square', 0.05, 70); this.shake = 0.25; this.fx.burst(14, x, y, 250, 9, [hue, '#bfd8ff', '#fff']); break;
      case 'back': tone(500, 0, 0.12, 'triangle', 0.05, 800); break;
      case 'show': [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.16, 'square', 0.045)); break;
      case 'wave': tone(330, 0, 0.1, 'square', 0.04); tone(494, 0.1, 0.18, 'square', 0.04); break;
      case 'clear': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.16, 'square', 0.045)); break;
    }
  }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, flap = Math.floor(t * 7); this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); if (this.shake > 0) g.translate(Math.sin(t * 90) * 18 * this.shake, Math.cos(t * 70) * 14 * this.shake); lake(g); g.translate(OX, OY);
    g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const k = Math.sin(t * 2 + i * 1.7); if (k > 0.3) { g.globalAlpha = (k - 0.3) * 1.2; g.fillRect((i * 397) % WIDE, (i * 173) % 460, 4, 4); } } g.globalAlpha = 1; g.strokeStyle = 'rgba(200,195,255,.25)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 12; i++) { const x = (i * 151 + t * 14) % WIDE, y = 790 + (i * 29) % 84; g.moveTo(x, y); g.lineTo(x + 30 + Math.sin(t + i) * 14, y); } g.stroke();
    // the queen's beam
    for (const f of s.fl) if (f[6] > 0) { const h = Math.min(1, f[6] / 0.5) * (BOAT + 20 - f[3]), x = f[2], y = f[3] + 34, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(255,240,150,.85)'); q.addColorStop(1, 'rgba(255,150,220,.25)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 10, y); g.lineTo(x + 76, y + h); g.lineTo(x - 76, y + h); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { const k = 1 - ((t * 1.3 + i / 4) % 1), w = 10 + 66 * k; g.beginPath(); g.moveTo(x - w, y + h * k); g.quadraticCurveTo(x, y + h * k + 16, x + w, y + h * k); g.stroke(); } }
    const one = (k: number, x: number, y: number, slot: number, got: number, a = 0) => { const p = mothPic(k, (flap + slot) % 2 === 0, s.hurt.includes(slot)); if (a) { g.save(); g.translate(x, y); g.rotate(a * Math.PI / 8); g.drawImage(p, -47, -40, 94, 80); g.restore(); } else g.drawImage(p, x - 47, y - 40, 94, 80); if (got >= 0) pic(g, lampPic(got), x, y + 48 + Math.sin(t * 4) * 3, 40); };
    for (let i = 0; i < s.rows.length; i++) { const r = s.rows[i]; if (r === '.') continue; const p = place(i, s.cols, t), got = r >= '0' && r <= '7' ? +r : -1; one(got >= 0 ? 2 : sat(r), p.x, p.y, i, got); } for (const f of s.fl) one(f[1], f[2], f[3], f[0], f[5], f[4]);
    for (const q of s.shots) if (q[1] < BOAT - 40) pic(g, sparkPic(q[2]), q[0], q[1], 24, 48); for (const d of s.dust) if (d[1] < BOAT + 30) pic(g, dustPic(), d[0], d[1], 46 + Math.sin(t * 14) * 4);
    const order = s.b.map((_, i) => i).sort((a, b) => +(a === c.me) - +(b === c.me));
    for (const i of order) { const [x, dir, out, safe, twin] = s.b[i], y = BOAT + Math.sin(t * 2.4 + i) * 3; if (out > 0) { g.globalAlpha = 0.5 + Math.sin(t * 8) * 0.2; pic(g, boatPic(i, false, false), x, y + 14, 132, 97); g.globalAlpha = 1; continue; } if (safe && Math.floor(t * 10) % 2 && s.stage === 1) g.globalAlpha = 0.45; pic(g, haloPic(i), x - 4, y - 18, twin > 0 ? 300 : 220); if (i === c.me && s.stage < 2) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y + 42, 72 + Math.sin(t * 5) * 3, 12, 0, 0, 7); g.stroke(); }
      g.save(); g.translate(x, y); g.rotate(dir * 0.07); const b = boatPic(i, twin > 0 && (twin > 3 || Math.floor(t * 8) % 2 === 0), true); g.drawImage(b, -66, -48, 132, 97); g.restore(); g.globalAlpha = 1; }
    if (s.stage === 0 || (c.me < 0 && s.stage === 1 && s.clock > 92)) s.b.forEach((b, i) => { const x = Math.max(80, Math.min(WIDE - 80, b[0])), y = BOAT - 66 - (i % 2) * 34; g.font = '800 24px Nunito, sans-serif'; const w = Math.min(170, g.measureText(c.name(i)).width) + 20; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, x - w / 2, y - 25, w, 32, 10); g.fill(); txt(g, c.name(i), x, y - 1, 24, HUES[i], 'center', 170); });
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore();
    const big = (a: string, size: number, col: string) => pix(g, a, 960, 640, c.me < 0 ? size : size * 0.6, col); if (s.stage === 0) { if (c.me < 0) big('Keep the lights on!', 66, C.gold); } else if (s.stage === 2) big('Time!', 120, C.gold); else if (s.clock > 94.2) big('Go!', 130, '#7dff6b'); else if (s.stage === 1 && !s.fl.length && !/[^.]/.test(s.rows) && s.clock < 90) big(s.wave % 3 === 1 ? 'Moth parade next!' : 'All quiet...', 60, C.gold);
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, i => (s.b[i][4] > 0 ? 'two' : s.b[i][5] ? 'none' : 'one'), (q, i) => { q.scale(0.5, 0.5); q.translate(0, -4); boat(q, HUES[i], s.b[i][4] > 0, !s.b[i][5]); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : 95, s.show ? 'Moth parade!' : `Swarm ${s.wave + 1}`); }
  look(s: Snap, me: number) { const b = s.b[me]; return b ? { x: OX + b[0], y: OY + 470, w: 1060 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return boatPic(i, false); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Keep the lights on!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}`; }
}
export const swarmShow: Show<Snap> = new Night();
