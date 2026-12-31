// Froth and Bother on the screen: one pool at a time, everybody in it, and what it all sounds like.
import { noise, play, tone } from '../../party/audio';
import { rr, type G2 } from '../../party/stage';
import type { Ev, Shot, Show } from '../machine';
import { C, HUES, Sparks, clock, num, pix, scores, timer, txt } from '../ui';
import { SECS, TALL, WIDE, type Snap } from './rules';
import { OX, OY, bubblePic, pestPic, pic, poolPic, seal, sealPic, spikePic, treatPic } from './look';
const lin = (a: number, b: number, k: number) => a + (b - a) * k;
class Suds implements Show<Snap> {
  tune = ['A9_froth_play']; fx = new Sparks(); shake = 0; private hum: Record<string, number> = {}; private word = { t: '', c: '', at: 9 }; private puffed: number[] = []; private was: number[] = [];
  reset() { this.fx.clear(); this.shake = 0; this.hum = {}; this.word.at = 9; this.puffed = []; }
  mix(a: Snap, b: Snap, k: number): Snap {
    if (a.s.length !== b.s.length || a.lv !== b.lv) return k > 0.5 ? b : a; const near = k > 0.5 ? b : a, other = near === b ? a : b, z = Math.max(-0.7, near === b ? 1 - k : k), t = lin(a.t, b.t, Math.min(k, 1.7)), past = t - near.t, two = (q: number[], o: number[] | undefined, x: number): number[] => { if (!o || Math.abs(o[x] - q[x]) + Math.abs(o[x + 1] - q[x + 1]) > 240) return q; const c = q.slice(); c[x] = lin(q[x], o[x], z); c[x + 1] = lin(q[x + 1], o[x + 1], z); return c; };
    return { ...near, t, clock: a.stage === b.stage ? near.clock - past : near.clock, s: near.s.map((q, i) => (!q[3] === !other.s[i][3] ? two(q, other.s[i], 0) : q)), p: near.p.map(q => two(q, other.p.find(o => o[0] === q[0]), 2)), b: near.b.map(q => two(q, other.b.find(o => o[0] === q[0]), 1)), treats: near.treats.map((q, i) => (near.treats.length === other.treats.length ? two(q, other.treats[i], 0) : q)), spikes: near.spikes.map(q => [q[0] + q[2] * past, q[1], q[2]]) };
  }
  private soon(k: string, t: number, gap: number) { const w = this.hum[k] || 0; if (t - w < gap && t >= w) return false; this.hum[k] = t; return true; }
  hear(e: Ev, s: Snap) {
    const x = OX + e.x, y = OY + e.y, hue = HUES[e.who] || '#fff', say = (t: string, c: string) => { this.word = { t, c, at: 0 }; };
    switch (e.k) {
      case 'ready': [659, 784, 988, 784, 1175].forEach((f, i) => tone(f, i * 0.13, 0.12, 'triangle', 0.09)); this.fx.clear(); break; case 'go': tone(1319, 0, 0.3, 'triangle', 0.1); break; case 'stop': [1047, 880, 698, 523].forEach((f, i) => tone(f, i * 0.12, 0.15, 'triangle', 0.09)); break;
      case 'blow': this.puffed[e.who] = s.t; if (this.soon('b', s.t, 0.05)) tone(330 + e.who * 25, 0, 0.11, 'sine', 0.06, 720); break; case 'jump': if (this.soon('j' + e.who, s.t, 0.1)) tone(300, 0, 0.13, 'square', 0.02, 640); break; case 'boing': tone(240, 0, 0.2, 'triangle', 0.09, 760); break;
      case 'trap': tone(880, 0, 0.09, 'triangle', 0.09, 1400); tone(1175, 0.08, 0.1, 'triangle', 0.07); this.fx.ring(x, y, 60, hue); break; case 'pop': if (this.soon('p', s.t, 0.03)) tone(900 + Math.random() * 500, 0, 0.05, 'sine', 0.07, 1900); this.fx.burst(4, x, y, 140, 6, ['#dff8ff', '#fff'], 'dot', 0.35); break;
      case 'got': tone(784, 0, 0.07, 'square', 0.035, 1568); noise(0, 0.07, 0.05, 2400); this.fx.burst(9, x, y, 260, 9, [hue, '#dff8ff', '#ffd23f'], 'star', 0.5); this.fx.cry('+' + num(e.z), x, y, hue); break; case 'chain': [523, 659, 784, 1047, 1319, 1568].slice(0, 2 + e.z).forEach((f, i) => tone(f, i * 0.06, 0.12, 'square', 0.045)); this.fx.ring(x, y, 80 + e.z * 30, hue); if (e.z > 2) { say(e.z + ' at once!', hue); this.shake = 0.2; play('Z3_cheer', 0.3); } break;
      case 'eat': tone(988, 0, 0.06, 'square', 0.03); tone(1319, 0.06, 0.09, 'square', 0.03); this.fx.cry('+' + e.z, x, y, hue); break; case 'shell': [659, 880, 1109, 1319].forEach((f, i) => tone(f, i * 0.06, 0.12, 'triangle', 0.09)); this.fx.cry('Quick bubbles!', x, y - 20, hue); break;
      case 'free': tone(220, 0, 0.25, 'sawtooth', 0.045, 440); this.fx.burst(8, x, y, 220, 9, ['#ff4a5a', '#fff'], 'star', 0.5); break; case 'fling': if (this.soon('f', s.t, 0.1)) tone(520, 0, 0.1, 'square', 0.02, 260); break; case 'hop': if (this.soon('h', s.t, 0.2)) tone(190, 0, 0.1, 'triangle', 0.05, 330); break;
      case 'out': [494, 392, 294].forEach((f, i) => tone(f, i * 0.1, 0.13, 'triangle', 0.1)); this.shake = 0.14; this.fx.burst(12, x, y, 260, 9, ['#dff8ff', hue], 'dot', 0.6); break; case 'hurry': [880, 880, 880].forEach((f, i) => tone(f, i * 0.16, 0.1, 'square', 0.05)); say('Hurry up!', C.pink); break;
      case 'clear': [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.18, 'triangle', 0.1)); say('All clear! +200', '#7dff6b'); break; case 'level': tone(523, 0, 0.12, 'triangle', 0.08); tone(784, 0.12, 0.2, 'triangle', 0.08); say('Pool ' + e.z, C.gold); this.fx.clear(); break;
    }
  }
  draw(g: G2, s: Snap, c: Shot) {
    const t = s.t, f2 = Math.floor(t * 6); this.shake = Math.max(0, this.shake - c.dt); g.save(); g.beginPath(); g.rect(OX, OY, WIDE, TALL); g.clip(); g.translate(OX, OY); if (this.shake > 0) g.translate(Math.sin(t * 90) * 13 * this.shake, Math.cos(t * 70) * 10 * this.shake); g.drawImage(poolPic(s.seed, s.lv), 0, 0, WIDE, TALL);
    for (const q of s.treats) if (!q[3] || Math.floor(t * 8) % 2) pic(g, treatPic(q[2]), q[0], q[1] - 28 + (q[2] === 9 ? Math.sin(t * 5) * 3 : 0), 62);
    for (const q of s.p) { const y = q[1] === 1 ? q[3] + Math.sin(t * 4 + q[0]) * 4 : q[3] - 26; pic(g, pestPic(q[1], (f2 + q[0]) % 2, !!q[5]), q[2], y, 88, 77, q[4] < 0); } for (const q of s.spikes) pic(g, spikePic(), q[0], q[1], 40, 28, q[2] < 0);
    const order = s.s.map((_, i) => i).sort((a, b) => +(a === c.me) - +(b === c.me)); for (const i of order) { const [x, y, face, out, safe, quick, on] = s.s[i]; if (out > 0) { const k = 1.5 - out; if (k < 1) { g.globalAlpha = 1 - k; pic(g, sealPic(i, 4), x, y - 26 - k * 70, 82, 73, face < 0); g.globalAlpha = 1; } continue; }
      const walk = Math.abs(x - (this.was[i] ?? x)) > 0.3; this.was[i] = x; if (i === c.me && s.stage < 2) { g.globalAlpha = 0.75; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 26, 50 + Math.sin(t * 5) * 2, 42, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } if (quick) { g.fillStyle = 'rgba(255,224,138,.35)'; g.beginPath(); g.arc(x, y - 26, 42 + Math.sin(t * 12) * 4, 0, 7); g.fill(); } if (safe && s.stage === 1 && Math.floor(t * 10) % 2) g.globalAlpha = 0.5;
      const p = t - (this.puffed[i] ?? -9), pose = p >= 0 && p < 0.16 ? 3 : !on ? 2 : walk ? Math.floor(t * 9 + i) % 2 : 0; pic(g, sealPic(i, pose), x, y - 27, 82, 73, face < 0); g.globalAlpha = 1; }
    for (const q of s.b) { const w = Math.sin(t * 5 + q[0]) * 2; let x = q[1]; if (q[4]) x += Math.sin(t * 44) * 3; if (q[3] >= 0) { g.save(); g.translate(x, q[2]); g.rotate(Math.sin(t * 3 + q[0]) * 0.5); pic(g, pestPic(q[3], f2 % 2, !!q[4]), 0, 0, 56, 49); g.restore(); } pic(g, bubblePic(q[5]), x, q[2], 80 + w, 80 - w); if (q[3] >= 0) { g.globalAlpha = 0.6 + Math.sin(t * 9) * 0.3; g.strokeStyle = q[4] ? '#ff4a5a' : C.gold; g.lineWidth = 4; g.beginPath(); g.arc(x, q[2], 42, 0, 7); g.stroke(); g.globalAlpha = 1; } }
    if (c.me < 0 && (s.stage === 0 || s.clock > SECS - 4)) s.s.forEach((q, i) => { const up = i >> 1 & 1 ? 34 : 0; g.font = '800 22px Nunito, sans-serif'; const w = Math.min(150, g.measureText(c.name(i)).width) + 16, x = Math.max(w / 2 + 56, Math.min(WIDE - w / 2 - 56, q[0])), y = q[1] - 74 - up; g.fillStyle = 'rgba(12,5,36,.86)'; rr(g, x - w / 2, y - 21, w, 28, 8); g.fill(); txt(g, c.name(i), x, y, 22, HUES[i], 'center', 150); });
    g.translate(-OX, -OY); this.fx.draw(g, c.dt); g.restore(); this.word.at += c.dt; if (c.me < 0) { if (s.stage === 0) pix(g, 'Bubbles at the ready!', 960, 520, 60, C.gold); else if (s.stage === 2) pix(g, 'Time!', 960, 600, 120, C.gold); else if (s.clock > SECS - 1) pix(g, 'Go!', 960, 600, 130, '#7dff6b'); else if (this.word.at < 1.6) pix(g, this.word.t, 960, 560, 58, this.word.c); }
  }
  hud(g: G2, s: Snap, c: Shot) { scores(g, s.pts, c, i => String(s.s[i][5]), (q, i) => { q.save(); q.scale(0.76, 0.76); seal(q, HUES[i], 0); q.restore(); if (s.s[i][5]) { q.fillStyle = C.gold; q.beginPath(); q.arc(20, -22, 6, 0, 7); q.fill(); } }); timer(g, s.stage === 1 ? s.clock : s.stage ? 0 : SECS, s.late ? 'Hurry up!' : `Pool ${s.lv}`); }
  look(s: Snap, me: number) { const q = s.s[me]; return q ? { x: OX + q[0], y: OY + q[1] - 60, w: 1000 } : { x: 960, y: 610, w: 1720 }; }
  face(_: string, i: number) { return sealPic(i, 0); }
  line(s: Snap, me: number) { return s.stage === 0 ? 'Bubbles at the ready!' : s.stage === 2 ? 'Time!' : `${clock(s.clock)}  ${num(s.pts[me] || 0)}  Pool ${s.lv}`; }
}
export const frothShow: Show<Snap> = new Suds();
