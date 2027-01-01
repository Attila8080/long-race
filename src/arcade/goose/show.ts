// Wild Goose Joust on the screen: one sky that goes round, everybody in it, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { SECS, TALL, WATER, WIDE, way, type Snap } from './rules';
import { OX, OY, crowPic, eggPic, goose, goosePic, pic, pikePic, skyPic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k;
class Sky implements Show<Snap> {
  tune = ['A9_goose_play']; fx = new Sparks(); shake = 0; private hum: Record<string, number> = {}; private word = { t: '', c: '', at: 9 };
  reset() { this.fx.clear(); this.shake = 0; this.hum = {}; this.word.at = 9; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.r.length !== b.r.length || a.lv !== b.lv) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, other = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t, two = (q: number[], o: number[] | undefined, x: number): number[] => { if (!o) return q; const d = way(q[x], o[x]); if (Math.abs(d) + Math.abs(o[x + 1] - q[x + 1]) > 260) return q; const c = q.slice(); c[x] = (q[x] + d * z + WIDE) % WIDE; c[x + 1] = lin(q[x + 1], o[x + 1], z); return c; };
    return { ...near, t, clock: a.stage === b.stage ? near.clock - past : near.clock, r: near.r.map((q, i) => (!q[4] === !other.r[i][4] ? two(q, other.r[i], 0) : q)), f: near.f.map(q => two(q, other.f.find(o => o[0] === q[0]), 2)), eggs: near.eggs.map(q => two(q, other.eggs.find(o => o[0] === q[0]), 1)), pike: near.pike ? [near.pike[0], near.pike[1] + past] : null };
  }
  private soon(k: string, t: number, gap: number) { const w = this.hum[k] || 0; if (t - w < gap && t >= w) return false; this.hum[k] = t; return true; }
  hear(e: Ev, s: Snap) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff', say = (t: string, c: string) => { this.word = { t, c, at: 0 }; };
    switch (e.k) {
      case 'ready': [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.14, 0.18, 'sawtooth', 0.04)); this.fx.clear(); break; case 'go': tone(1047, 0, 0.35, 'sawtooth', 0.05); break; case 'stop': [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.12, 0.16, 'triangle', 0.09)); break;
      case 'flap': if (this.soon('f', s.t, 0.045)) noise(0, 0.07, 0.045, 700); break; case 'bump': if (this.soon('b' + e.who, s.t, 0.35)) tone(150, 0, 0.08, 'triangle', 0.06, 90); break; case 'clash': if (this.soon('c', s.t, 0.12)) { tone(1400, 0, 0.09, 'square', 0.03, 900); noise(0, 0.05, 0.06, 4200); this.fx.burst(5, x, y, 200, 8, ['#fff', C.gold], 'star', 0.35); } break;
      case 'win': tone(660, 0, 0.08, 'square', 0.05, 1320); noise(0, 0.12, 0.09, 1800); this.fx.burst(12, x, y, 300, 10, [hue, '#5a5a8a', C.gold], 'star', 0.6); this.fx.cry('+' + num(e.z), x, y, hue); break; case 'duel': tone(520, 0, 0.1, 'square', 0.05, 1040); this.fx.burst(12, x, y, 300, 9, ['#fff', hue], 'dot', 0.6); this.fx.cry('Unseated! +' + e.z, x, y, hue); this.shake = 0.14; break;
      case 'egg': [784, 1047].forEach((f, i) => tone(f, i * 0.06, 0.09, 'triangle', 0.09)); this.fx.cry('+' + num(e.z), x, y, hue); break; case 'catch': [784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.05, 0.1, 'triangle', 0.09)); this.fx.cry('Caught! +' + num(e.z), x, y, hue); this.fx.ring(x, y, 70, hue); break;
      case 'plop': tone(300, 0, 0.14, 'sine', 0.09, 120); this.fx.burst(6, x, y, 160, 7, ['#8ad8f0', '#fff'], 'dot', 0.5); break; case 'hatch': [300, 420, 360, 520].forEach((f, i) => tone(f, i * 0.06, 0.07, 'sawtooth', 0.04)); this.fx.burst(7, x, y, 180, 8, ['#ffe9b0', '#fff'], 'dot', 0.5); break;
      case 'out': [440, 330, 247].forEach((f, i) => tone(f, i * 0.09, 0.12, 'triangle', 0.1)); this.fx.burst(12, x, y, 260, 9, ['#fff', hue], 'dot', 0.7); break; case 'gulp': case 'splash': tone(220, 0, 0.3, 'sine', 0.12, 70); noise(0, 0.3, 0.12, 900); this.fx.burst(14, x, OY + WATER, 320, 9, ['#8ad8f0', '#fff'], 'dot', 0.7); if (e.k === 'gulp') this.fx.cry('Gulp!', x, y, '#8ae0a0'); break;
      case 'pike': tone(90, 0, 0.6, 'sawtooth', 0.05, 160); break; case 'hurry': [660, 660, 660].forEach((f, i) => tone(f, i * 0.16, 0.1, 'square', 0.05)); say('They are cross now!', C.pink); break; case 'clear': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.18, 'sawtooth', 0.045)); play('Z3_cheer', 0.25); say('All clear! +250', '#7dff6b'); break;
      case 'wave': tone(523, 0, 0.12, 'triangle', 0.08); tone(784, 0.12, 0.2, 'triangle', 0.08); say('Wave ' + e.z, C.gold); break; case 'fall': noise(0, 0.6, 0.14, 500); this.shake = 0.5; say('The bridges are down!', C.gold); for (const q of [200, 1516]) this.fx.burst(12, OX + q, OY + 790, 340, 12, ['#b8804a', '#a06a38', '#8ad8f0'], 'dot', 0.9); break;
    }
  }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, f2 = Math.floor(t * 9); this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); g.translate(OX, OY); if (this.shake > 0) g.translate(Math.sin(t * 90) * 13 * this.shake, Math.cos(t * 70) * 10 * this.shake); g.drawImage(skyPic(s.lv < 3, s.late), 0, 0, WIDE, TALL);
    const put = (x: number, f: (x: number) => void) => { f(x); if (x < 80) f(x + WIDE); else if (x > WIDE - 80) f(x - WIDE); };
    if (s.pike) { const [x, k] = s.pike; if (k < 0.7) { g.strokeStyle = '#fff'; g.lineWidth = 3; for (const r of [0, 0.35]) { const q = (k * 1.6 + r) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(x, WATER + 8, 14 + q * 60, 4 + q * 12, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; E(g, x, WATER + 16, 30); } else { const h = Math.sin(Math.min(1, (k - 0.7) / 0.8) * Math.PI) * 150; g.save(); g.beginPath(); g.rect(0, 0, WIDE, WATER + 14); g.clip(); pic(g, pikePic(), x, WATER + 95 - h, 90, 190); g.restore(); } }
    for (const q of s.eggs) put(q[1], x => pic(g, eggPic(), x + (q[3] ? Math.sin(t * 40) * 3 : 0), q[2] - 17, 40, 44)); for (const q of s.f) { const k = q[6]; if (k > 1.1) continue; g.globalAlpha = k > 0 ? 0.35 + Math.abs(Math.sin(t * 14)) * 0.5 : 1; put(q[2], x => pic(g, crowPic(q[1], q[5], (f2 + q[0]) % 2), x, q[3] - 43, 112, 102, q[4] < 0)); g.globalAlpha = 1; }
    const order = s.r.map((_, i) => i).sort((a, b) => +(a === c.me) - +(b === c.me)); for (const i of order) { const [x, y, face, w, out, safe] = s.r[i]; if (out > 0) { const k = 1.6 - out; if (k < 0.9) put(x, X => { g.save(); g.globalAlpha = 1 - k / 0.9; g.translate(X, y - 40 + k * k * 160); g.rotate(k * 6 * face); pic(g, goosePic(i, 0, 0), 0, 0, 112, 102, face < 0); g.restore(); }); continue; }
      put(x, X => { if (i === c.me && s.stage < 2) { g.globalAlpha = 0.75; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(X, y - 38, 62 + Math.sin(t * 5) * 3, 54, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } if (safe && s.stage === 1 && Math.floor(t * 10) % 2) g.globalAlpha = 0.5; pic(g, goosePic(i, w, f2 % 2), X, y - 43, 112, 102, face < 0); g.globalAlpha = 1;
        if (c.me < 0 && (s.stage === 0 || s.clock > SECS - 4)) { const up = i % 2 ? 32 : 0; g.font = '800 22px Nunito, sans-serif'; const n = Math.min(150, g.measureText(c.name(i)).width) + 16; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, X - n / 2, y - 134 - up, n, 28, 8); g.fill(); txt(g, c.name(i), X, y - 113 - up, 22, HUES[i], 'center', 150); } }); }
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); this.word.at += c.dt; if (c.me < 0) { if (s.stage === 0) pix(g, 'Lances up!', 960, 520, 70, C.gold); else if (s.stage === 2) pix(g, 'Time!', 960, 600, 120, C.gold); else if (s.clock > SECS - 1) pix(g, 'Go!', 960, 600, 130, '#7dff6b'); else if (this.word.at < 1.6) pix(g, this.word.t, 960, 400, 54, this.word.c); }
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, () => '', (q, i) => { q.save(); q.scale(0.58, 0.58); goose(q, HUES[i], 2); q.restore(); }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : SECS, `Wave ${s.lv}`); }
  look(s: Snap, me: number) { const q = s.r[me]; return q ? { x: OX + q[0], y: OY + q[1] - 40, w: 1040 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return goosePic(i, 0, 0); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Lances up!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}  Wave ${s.lv}`; }
}
const E = (g: G2, x: number, y: number, r: number) => { g.fillStyle = 'rgba(10,40,60,.5)'; g.beginPath(); g.ellipse(x, y, r, r * 0.28, 0, 0, 7); g.fill(); };
export const gooseShow: Show<Snap> = new Sky();
